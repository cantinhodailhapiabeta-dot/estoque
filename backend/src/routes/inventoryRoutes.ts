import { Router, Request, Response } from "express"
import { prisma } from "../lib/prisma"
import { authenticate, AuthRequest } from "../middleware/auth"
import { v4 as uuidv4 } from "uuid"

const router = Router()
router.use(authenticate)

router.get("/", async (req: Request, res: Response) => {
  const page = parseInt(req.query.page as string) || 1
  const limit = 20
  const [inventories, total] = await Promise.all([
    prisma.inventory.findMany({
      skip: (page - 1) * limit, take: limit, orderBy: { date: "desc" },
      include: { user: { select: { name: true } }, _count: { select: { items: true } } },
    }),
    prisma.inventory.count(),
  ])
  res.json({ data: inventories, pagination: { page, limit, total, pages: Math.ceil(total / limit) } })
})

router.get("/:id", async (req: Request, res: Response) => {
  const inventory = await prisma.inventory.findUnique({
    where: { id: req.params.id },
    include: { user: { select: { name: true } }, items: { include: { product: { select: { name: true, unit: true } } } } },
  })
  if (!inventory) return res.status(404).json({ error: "Inventario nao encontrado" })
  res.json(inventory)
})

router.post("/", async (req: AuthRequest, res: Response) => {
  const products = await prisma.product.findMany({ where: { active: true }, select: { id: true, currentStock: true, name: true } })
  const inventory = await prisma.inventory.create({
    data: {
      id: uuidv4(), userId: req.user!.id, status: "OPEN",
      items: { create: products.map((p) => ({ id: uuidv4(), productId: p.id, systemStock: p.currentStock, countedStock: p.currentStock, difference: 0 })) },
    },
  })
  await prisma.auditLog.create({ data: { id: uuidv4(), userId: req.user!.id, action: "CREATE", entityType: "inventory", entityId: inventory.id } })
  res.status(201).json(inventory)
})

router.put("/:id/items", async (req: AuthRequest, res: Response) => {
  const { items } = req.body
  for (const item of items) {
    const diff = Number(item.countedStock) - Number(item.systemStock)
    await prisma.inventoryItem.updateMany({
      where: { inventoryId: req.params.id, productId: item.productId },
      data: { countedStock: item.countedStock, difference: diff },
    })
  }
  await prisma.auditLog.create({ data: { id: uuidv4(), userId: req.user!.id, action: "UPDATE_ITEMS", entityType: "inventory", entityId: req.params.id } })
  res.json({ message: "Contagem salva" })
})

router.post("/:id/complete", async (req: AuthRequest, res: Response) => {
  const inventory = await prisma.inventory.findUnique({ where: { id: req.params.id }, include: { items: true } })
  if (!inventory) return res.status(404).json({ error: "Inventario nao encontrado" })

  await prisma.$transaction(async (tx) => {
    for (const item of inventory.items) {
      await tx.product.update({ where: { id: item.productId }, data: { currentStock: item.countedStock } })
    }
    await tx.inventory.update({ where: { id: req.params.id }, data: { status: "COMPLETED" } })
  })
  await prisma.auditLog.create({ data: { id: uuidv4(), userId: req.user!.id, action: "COMPLETE", entityType: "inventory", entityId: req.params.id } })
  res.json({ message: "Inventario finalizado" })
})

router.post("/:id/cancel", async (req: AuthRequest, res: Response) => {
  await prisma.inventory.update({ where: { id: req.params.id }, data: { status: "CANCELLED" } })
  await prisma.auditLog.create({ data: { id: uuidv4(), userId: req.user!.id, action: "CANCEL", entityType: "inventory", entityId: req.params.id } })
  res.json({ message: "Inventario cancelado" })
})

export default router
