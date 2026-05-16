import { Router, Request, Response } from "express"
import { prisma } from "../lib/prisma"
import { authenticate, AuthRequest } from "../middleware/auth"
import { v4 as uuidv4 } from "uuid"

const router = Router()
router.use(authenticate)

router.get("/", async (req: Request, res: Response) => {
  const page = parseInt(req.query.page as string) || 1
  const limit = 20
  const [productions, total] = await Promise.all([
    prisma.production.findMany({
      skip: (page - 1) * limit, take: limit, orderBy: { date: "desc" },
      include: { user: { select: { name: true } }, items: { include: { dish: { select: { name: true } } } } },
    }),
    prisma.production.count(),
  ])
  res.json({ data: productions, pagination: { page, limit, total, pages: Math.ceil(total / limit) } })
})

router.get("/:id", async (req: Request, res: Response) => {
  const production = await prisma.production.findUnique({
    where: { id: req.params.id },
    include: { user: { select: { name: true } }, items: { include: { dish: { select: { name: true, ingredients: { include: { product: { select: { name: true, averageCost: true, currentStock: true, unit: true } } } } } } } } },
  })
  if (!production) return res.status(404).json({ error: "Producao nao encontrada" })
  res.json(production)
})

router.get("/calculate/needs", async (req: Request, res: Response) => {
  const { items } = req.query
  const parsed = JSON.parse(items as string) as Array<{ dishId: string; quantity: number }>
  const needs: Record<string, { name: string; totalAmount: number; unit: string }> = {}
  for (const item of parsed) {
    const dish = await prisma.dish.findUnique({ where: { id: item.dishId }, include: { ingredients: { include: { product: { select: { name: true, unit: true } } } } } })
    if (dish) {
      for (const ing of dish.ingredients) {
        const key = ing.productId
        if (!needs[key]) needs[key] = { name: ing.product.name, totalAmount: 0, unit: ing.product.unit }
        needs[key].totalAmount += Number(ing.quantity) * item.quantity
      }
    }
  }
  res.json(Object.entries(needs).map(([productId, data]) => ({ productId, ...data })))
})

router.post("/:id/start", async (req: AuthRequest, res: Response) => {
  const production = await prisma.production.findUnique({ where: { id: req.params.id }, include: { items: { include: { dish: { include: { ingredients: true } } } } } })
  if (!production) return res.status(404).json({ error: "Producao nao encontrada" })
  if (production.status !== "PLANNED") return res.status(400).json({ error: "Producao ja foi iniciada" })

  await prisma.$transaction(async (tx) => {
    for (const pi of production.items) {
      const dish = await tx.dish.findUnique({ where: { id: pi.dishId }, include: { ingredients: true } })
      if (dish) {
        for (const ing of dish.ingredients) {
          const needed = Number(ing.quantity) * Number(pi.quantity)
          await tx.product.update({ where: { id: ing.productId }, data: { currentStock: { decrement: needed } } })
        }
      }
    }
    await tx.production.update({ where: { id: req.params.id }, data: { status: "IN_PROGRESS", userId: req.user!.id } })
  })
  await prisma.auditLog.create({ data: { id: uuidv4(), userId: req.user!.id, action: "START", entityType: "production", entityId: req.params.id } })
  res.json({ message: "Producao iniciada" })
})

router.post("/:id/complete", async (req: AuthRequest, res: Response) => {
  await prisma.production.update({ where: { id: req.params.id }, data: { status: "COMPLETED" } })
  await prisma.auditLog.create({ data: { id: uuidv4(), userId: req.user!.id, action: "COMPLETE", entityType: "production", entityId: req.params.id } })
  res.json({ message: "Producao concluida" })
})

router.post("/:id/cancel", async (req: AuthRequest, res: Response) => {
  const production = await prisma.production.findUnique({ where: { id: req.params.id }, include: { items: { include: { dish: { include: { ingredients: true } } } } } })
  if (!production) return res.status(404).json({ error: "Producao nao encontrada" })

  if (production.status === "IN_PROGRESS") {
    await prisma.$transaction(async (tx) => {
      for (const pi of production.items) {
        const dish = await tx.dish.findUnique({ where: { id: pi.dishId }, include: { ingredients: true } })
        if (dish) {
          for (const ing of dish.ingredients) {
            const revertQty = Number(ing.quantity) * Number(pi.quantity)
            await tx.product.update({ where: { id: ing.productId }, data: { currentStock: { increment: revertQty } } })
          }
        }
      }
      await tx.production.update({ where: { id: req.params.id }, data: { status: "CANCELLED" } })
    })
  } else {
    await prisma.production.update({ where: { id: req.params.id }, data: { status: "CANCELLED" } })
  }
  await prisma.auditLog.create({ data: { id: uuidv4(), userId: req.user!.id, action: "CANCEL", entityType: "production", entityId: req.params.id } })
  res.json({ message: "Producao cancelada" })
})

router.post("/", async (req: AuthRequest, res: Response) => {
  const { date, items, notes } = req.body
  const production = await prisma.production.create({
    data: { id: uuidv4(), date: new Date(date), notes, userId: req.user!.id, items: { create: items.map((i: any) => ({ id: uuidv4(), dishId: i.dishId, quantity: i.quantity })) } },
  })
  await prisma.auditLog.create({ data: { id: uuidv4(), userId: req.user!.id, action: "CREATE", entityType: "production", entityId: production.id } })
  res.status(201).json(production)
})

export default router
