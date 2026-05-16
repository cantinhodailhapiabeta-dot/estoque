import { Router, Request, Response } from "express"
import { prisma } from "../lib/prisma"
import { authenticate } from "../middleware/auth"

const router = Router()
router.use(authenticate)

router.get("/cmv", async (req: Request, res: Response) => {
  const startDate = req.query.startDate as string
  const endDate = req.query.endDate as string
  const where: any = {}
  if (startDate && endDate) where.date = { gte: new Date(startDate), lte: new Date(endDate + "T23:59:59") }

  const productions = await prisma.production.findMany({
    where, include: { items: { include: { dish: { include: { ingredients: { include: { product: { select: { averageCost: true } } } } } } } } },
  })
  let totalRevenue = 0, totalCost = 0
  for (const p of productions) {
    for (const item of p.items) {
      totalRevenue += Number(item.quantity) * Number(item.dish.salePrice)
      totalCost += item.dish.ingredients.reduce((s, i) => s + Number(i.quantity) * Number(i.product.averageCost), 0) * Number(item.quantity)
    }
  }
  const cmvPercent = totalRevenue > 0 ? (totalCost / totalRevenue) * 100 : 0
  res.json({ cmvPercent: Math.round(cmvPercent * 100) / 100, totalRevenue: Math.round(totalRevenue * 100) / 100, totalCost: Math.round(totalCost * 100) / 100 })
})

router.get("/waste", async (req: Request, res: Response) => {
  const startDate = req.query.startDate as string
  const endDate = req.query.endDate as string
  const where: any = {}
  if (startDate && endDate) where.createdAt = { gte: new Date(startDate), lte: new Date(endDate + "T23:59:59") }

  const losses = await prisma.stockLoss.findMany({ where, include: { product: { select: { name: true } } } })
  const totalLosses = losses.reduce((s, l) => s + Number(l.quantity), 0)
  const byReason = Object.entries(losses.reduce((acc: any, l) => { acc[l.reason] = (acc[l.reason] || 0) + Number(l.quantity); return acc }, {}))
    .map(([reason, totalQuantity]) => ({ reason, totalQuantity }))
  const byProduct = Object.entries(losses.reduce((acc: any, l) => {
    const key = l.product.name || l.productId
    if (!acc[key]) acc[key] = { product: l.product, totalQuantity: 0 }
    acc[key].totalQuantity += Number(l.quantity)
    return acc
  }, {})).map(([_, v]) => v).sort((a: any, b: any) => b.totalQuantity - a.totalQuantity)

  res.json({ totalLosses, byReason, byProduct })
})

router.get("/stock", async (req: Request, res: Response) => {
  const products = await prisma.product.findMany({ where: { active: true }, orderBy: { name: "asc" } })
  const totalValue = products.reduce((s, p) => s + Number(p.currentStock) * Number(p.averageCost), 0)
  const lowCount = products.filter(p => Number(p.currentStock) <= Number(p.minimumStock) && Number(p.currentStock) > 0).length
  const criticalCount = products.filter(p => Number(p.currentStock) <= 0).length
  const data = products.map(p => ({
    name: p.name, currentStock: Number(p.currentStock), minimumStock: Number(p.minimumStock),
    status: Number(p.currentStock) <= 0 ? "CRITICAL" : Number(p.currentStock) <= Number(p.minimumStock) ? "LOW" : "OK",
  }))
  res.json({ totalValue: Math.round(totalValue * 100) / 100, totalProducts: products.length, lowStock: lowCount, criticalStock: criticalCount, products: data })
})

router.get("/movements", async (req: Request, res: Response) => {
  const startDate = req.query.startDate as string
  const endDate = req.query.endDate as string
  const page = parseInt(req.query.page as string) || 1
  const limit = 20
  const where: any = {}
  if (startDate && endDate) where.createdAt = { gte: new Date(startDate), lte: new Date(endDate + "T23:59:59") }

  const entries = await prisma.stockEntry.findMany({ where, take: limit, skip: (page - 1) * limit, orderBy: { createdAt: "desc" }, include: { user: { select: { name: true } }, items: { include: { product: { select: { name: true } } } } } })
  const losses = await prisma.stockLoss.findMany({ where, take: limit, skip: (page - 1) * limit, orderBy: { createdAt: "desc" }, include: { user: { select: { name: true } }, product: { select: { name: true } } } })

  const movements = [
    ...entries.flatMap(e => e.items.map(i => ({ date: e.createdAt, type: "ENTRY", description: e.notes || "Entrada de estoque", productName: i.product.name, quantity: Number(i.quantity), userName: e.user.name }))),
    ...losses.map(l => ({ date: l.createdAt, type: "LOSS", description: l.notes || "Perda de estoque", productName: l.product.name, quantity: Number(l.quantity), userName: l.user.name })),
  ].sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime())

  res.json({ data: movements.slice(0, limit), total: movements.length })
})

router.get("/profit", async (req: Request, res: Response) => {
  const startDate = req.query.startDate as string
  const endDate = req.query.endDate as string
  const where: any = {}
  if (startDate && endDate) where.date = { gte: new Date(startDate), lte: new Date(endDate + "T23:59:59") }

  const productions = await prisma.production.findMany({
    where: { status: "COMPLETED", ...where },
    include: { items: { include: { dish: { include: { ingredients: { include: { product: { select: { averageCost: true } } } } } } } } },
  })
  let revenue = 0, cost = 0
  for (const p of productions) {
    for (const item of p.items) {
      revenue += Number(item.quantity) * Number(item.dish.salePrice)
      cost += item.dish.ingredients.reduce((s, i) => s + Number(i.quantity) * Number(i.product.averageCost), 0) * Number(item.quantity)
    }
  }
  const profit = revenue - cost
  const marginPercent = revenue > 0 ? (profit / revenue) * 100 : 0
  res.json({ revenue: Math.round(revenue * 100) / 100, cost: Math.round(cost * 100) / 100, profit: Math.round(profit * 100) / 100, marginPercent: Math.round(marginPercent * 100) / 100 })
})

export default router
