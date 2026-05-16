import { Router, Request, Response } from "express"
import { prisma } from "../lib/prisma"
import { authenticate, AuthRequest } from "../middleware/auth"
import { v4 as uuidv4 } from "uuid"

const router = Router()
router.use(authenticate)

router.get("/", async (req: Request, res: Response) => {
  const page = parseInt(req.query.page as string) || 1
  const limit = 20
  const [dishes, total] = await Promise.all([
    prisma.dish.findMany({
      where: { active: true },
      skip: (page - 1) * limit, take: limit,
      orderBy: { name: "asc" },
      include: { ingredients: { include: { product: { select: { name: true, averageCost: true, unit: true } } } } },
    }),
    prisma.dish.count({ where: { active: true } }),
  ])
  const data = dishes.map((d) => {
    const totalCost = d.ingredients.reduce((sum, i) => sum + Number(i.quantity) * Number(i.product.averageCost), 0)
    const margin = Number(d.salePrice) - totalCost
    const marginPercent = Number(d.salePrice) > 0 ? (margin / Number(d.salePrice)) * 100 : 0
    return { ...d, totalCost, margin, marginPercent }
  })
  res.json({ data, pagination: { page, limit, total, pages: Math.ceil(total / limit) } })
})

router.get("/:id", async (req: Request, res: Response) => {
  const dish = await prisma.dish.findUnique({ where: { id: req.params.id }, include: { ingredients: { include: { product: { select: { name: true, averageCost: true, unit: true } } } } } })
  if (!dish) return res.status(404).json({ error: "Prato nao encontrado" })
  const totalCost = dish.ingredients.reduce((sum, i) => sum + Number(i.quantity) * Number(i.product.averageCost), 0)
  res.json({ ...dish, totalCost })
})

router.post("/", async (req: AuthRequest, res: Response) => {
  const { name, description, salePrice, category, ingredients } = req.body
  const dish = await prisma.dish.create({
    data: {
      id: uuidv4(), name, description, salePrice: Number(salePrice), category,
      ingredients: { create: ingredients.map((i: any) => ({ id: uuidv4(), productId: i.productId, quantity: i.quantity })) },
    },
    include: { ingredients: true },
  })
  await prisma.auditLog.create({ data: { id: uuidv4(), userId: req.user!.id, action: "CREATE", entityType: "dish", entityId: dish.id } })
  res.status(201).json(dish)
})

router.put("/:id", async (req: AuthRequest, res: Response) => {
  const { name, description, salePrice, category, ingredients } = req.body
  await prisma.dishIngredient.deleteMany({ where: { dishId: req.params.id } })
  const dish = await prisma.dish.update({
    where: { id: req.params.id },
    data: { name, description, salePrice: Number(salePrice), category, ingredients: { create: ingredients.map((i: any) => ({ id: uuidv4(), productId: i.productId, quantity: i.quantity })) } },
    include: { ingredients: true },
  })
  await prisma.auditLog.create({ data: { id: uuidv4(), userId: req.user!.id, action: "UPDATE", entityType: "dish", entityId: req.params.id } })
  res.json(dish)
})

router.delete("/:id", async (req: AuthRequest, res: Response) => {
  await prisma.dish.update({ where: { id: req.params.id }, data: { active: false } })
  await prisma.auditLog.create({ data: { id: uuidv4(), userId: req.user!.id, action: "SOFT_DELETE", entityType: "dish", entityId: req.params.id } })
  res.json({ message: "Prato desativado" })
})

export default router
