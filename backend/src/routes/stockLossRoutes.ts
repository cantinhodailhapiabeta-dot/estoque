import { Router, Request, Response } from "express"
import { prisma } from "../lib/prisma"
import { authenticate, AuthRequest } from "../middleware/auth"
import { v4 as uuidv4 } from "uuid"

const router = Router()
router.use(authenticate)

router.get("/", async (req: Request, res: Response) => {
  const page = parseInt(req.query.page as string) || 1
  const limit = 20
  const startDate = req.query.startDate as string
  const endDate = req.query.endDate as string
  const where: any = {}
  if (startDate && endDate) where.createdAt = { gte: new Date(startDate), lte: new Date(endDate + "T23:59:59") }
  const [losses, total] = await Promise.all([
    prisma.stockLoss.findMany({
      where, skip: (page - 1) * limit, take: limit,
      orderBy: { createdAt: "desc" },
      include: { product: { select: { name: true } }, user: { select: { name: true } } },
    }),
    prisma.stockLoss.count({ where }),
  ])
  res.json({ data: losses, pagination: { page, limit, total, pages: Math.ceil(total / limit) } })
})

router.get("/summary", async (req: Request, res: Response) => {
  const now = new Date()
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
  const losses = await prisma.stockLoss.findMany({
    where: { createdAt: { gte: startOfMonth } },
    include: { product: { select: { name: true } } },
  })
  const total = losses.reduce((sum, l) => sum + Number(l.quantity), 0)
  const byReason = losses.reduce((acc: any, l) => { acc[l.reason] = (acc[l.reason] || 0) + Number(l.quantity); return acc }, {})
  res.json({ total, byReason, count: losses.length })
})

router.post("/", async (req: AuthRequest, res: Response) => {
  const { productId, quantity, reason, notes } = req.body
  const loss = await prisma.$transaction(async (tx) => {
    const l = await tx.stockLoss.create({ data: { id: uuidv4(), productId, quantity, reason, notes, userId: req.user!.id } })
    await tx.product.update({ where: { id: productId }, data: { currentStock: { decrement: quantity } } })
    return l
  })
  await prisma.auditLog.create({ data: { id: uuidv4(), userId: req.user!.id, action: "CREATE", entityType: "stock_loss", entityId: loss.id } })
  res.status(201).json(loss)
})

export default router
