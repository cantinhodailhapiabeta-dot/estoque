import { Router, Request, Response } from "express"
import { prisma } from "../lib/prisma"
import { authenticate, AuthRequest } from "../middleware/auth"
import { v4 as uuidv4 } from "uuid"

const router = Router()
router.use(authenticate)

router.get("/", async (req: Request, res: Response) => {
  const page = parseInt(req.query.page as string) || 1
  const limit = 20
  const [entries, total] = await Promise.all([
    prisma.stockEntry.findMany({
      skip: (page - 1) * limit, take: limit,
      orderBy: { date: "desc" },
      include: { supplier: true, user: { select: { name: true } }, items: { include: { product: { select: { name: true } } } } },
    }),
    prisma.stockEntry.count(),
  ])
  res.json({ data: entries, pagination: { page, limit, total, pages: Math.ceil(total / limit) } })
})

router.get("/:id", async (req: Request, res: Response) => {
  const entry = await prisma.stockEntry.findUnique({ where: { id: req.params.id }, include: { supplier: true, user: { select: { name: true } }, items: { include: { product: { select: { name: true, unit: true } } } } } })
  if (!entry) return res.status(404).json({ error: "Entrada nao encontrada" })
  res.json(entry)
})

router.post("/", async (req: AuthRequest, res: Response) => {
  const { date, supplierId, notes, items, totalValue } = req.body
  const entry = await prisma.$transaction(async (tx) => {
    const e = await tx.stockEntry.create({
      data: { id: uuidv4(), date: new Date(date), supplierId, notes, totalValue, userId: req.user!.id, items: { create: items.map((i: any) => ({ id: uuidv4(), productId: i.productId, quantity: i.quantity, unitCost: i.unitCost, totalCost: i.quantity * i.unitCost })) } },
    })
    for (const item of items) {
      const product = await tx.product.findUnique({ where: { id: item.productId } })
      if (product) {
        const newStock = Number(product.currentStock) + Number(item.quantity)
        const newAvgCost = ((Number(product.averageCost) * Number(product.currentStock)) + (Number(item.unitCost) * Number(item.quantity))) / newStock
        await tx.product.update({ where: { id: item.productId }, data: { currentStock: newStock, averageCost: Math.round(newAvgCost * 100) / 100 } })
      }
    }
    return e
  })
  await prisma.auditLog.create({ data: { id: uuidv4(), userId: req.user!.id, action: "CREATE", entityType: "stock_entry", entityId: entry.id } })
  res.status(201).json(entry)
})

router.delete("/:id", async (req: AuthRequest, res: Response) => {
  const entry = await prisma.stockEntry.findUnique({ where: { id: req.params.id }, include: { items: true } })
  if (!entry) return res.status(404).json({ error: "Entrada nao encontrada" })
  await prisma.$transaction(async (tx) => {
    for (const item of entry.items) {
      await tx.product.update({ where: { id: item.productId }, data: { currentStock: { decrement: item.quantity } } })
    }
    await tx.stockEntry.delete({ where: { id: req.params.id } })
  })
  await prisma.auditLog.create({ data: { id: uuidv4(), userId: req.user!.id, action: "DELETE", entityType: "stock_entry", entityId: req.params.id } })
  res.json({ message: "Entrada removida" })
})

export default router
