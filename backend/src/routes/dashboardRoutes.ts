import { Router, Request, Response } from "express"
import { prisma } from "../lib/prisma"
import { authenticate } from "../middleware/auth"

const router = Router()
router.use(authenticate)

router.get("/", async (req: Request, res: Response) => {
  const now = new Date()
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)

  const faturamentoResult = await prisma.dish.aggregate({ _sum: { salePrice: true }, where: { active: true } })
  const faturamentoEstimado = Number(faturamentoResult._sum.salePrice || 0)

  const lowStock = await prisma.product.count({ where: { active: true, currentStock: { lte: prisma.product.fields.minimumStock as any } } })

  const monthLosses = await prisma.stockLoss.findMany({ where: { createdAt: { gte: startOfMonth } } })
  const desperdicioMes = monthLosses.reduce((sum, l) => sum + Number(l.quantity), 0)

  const lastMovements = await prisma.stockLoss.findMany({
    take: 5, orderBy: { createdAt: "desc" },
    include: { product: { select: { name: true } }, user: { select: { name: true } } },
  })

  const totalProducts = await prisma.product.count({ where: { active: true } })
  const totalValue = await prisma.product.aggregate({ _sum: { currentStock: true, averageCost: true }, where: { active: true } })
  const valorEstoque = Number(totalValue._sum.currentStock || 0) * Number(totalValue._sum.averageCost || 0)

  const productions = await prisma.production.findMany({ where: { date: { gte: startOfMonth } }, include: { items: { include: { dish: { select: { salePrice: true } } } } } })
  const totalVendas = productions.reduce((sum, p) => sum + p.items.reduce((s, i) => s + Number(i.quantity) * Number(i.dish?.salePrice || 0), 0), 0)

  const allDishes = await prisma.dish.findMany({ where: { active: true }, include: { ingredients: { include: { product: { select: { averageCost: true } } } } } })
  let custoTotal = 0
  let receitaTotal = 0
  for (const d of allDishes) {
    const custo = d.ingredients.reduce((sum, i) => sum + Number(i.quantity) * Number(i.product.averageCost), 0)
    custoTotal += custo
    receitaTotal += Number(d.salePrice)
  }
  const cmv = receitaTotal > 0 ? (custoTotal / receitaTotal) * 100 : 0

  res.json({
    faturamentoEstimado,
    cmvAtual: Math.round(cmv * 100) / 100,
    produtosEstoqueBaixo: lowStock,
    desperdicioMes,
    totalVendas,
    lucroEstimado: faturamentoEstimado - custoTotal,
    valorEstoque,
    ultimasMovimentacoes: lastMovements,
  })
})

export default router
