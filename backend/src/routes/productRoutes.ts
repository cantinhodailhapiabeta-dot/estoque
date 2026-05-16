import { Router, Request, Response } from "express"
import { prisma } from "../lib/prisma"
import { authenticate, AuthRequest } from "../middleware/auth"
import { v4 as uuidv4 } from "uuid"

const router = Router()
router.use(authenticate)

router.get("/", async (req: Request, res: Response) => {
  const page = parseInt(req.query.page as string) || 1
  const limit = 20
  const search = req.query.search as string
  const category = req.query.category as string
  const where: any = { active: true }
  if (search) where.name = { contains: search, mode: "insensitive" }
  if (category) where.category = category
  const [products, total] = await Promise.all([
    prisma.product.findMany({ where, skip: (page - 1) * limit, take: limit, orderBy: { name: "asc" } }),
    prisma.product.count({ where }),
  ])
  res.json({ data: products, pagination: { page, limit, total, pages: Math.ceil(total / limit) } })
})

router.get("/low-stock", async (req: Request, res: Response) => {
  const products = await prisma.product.findMany({
    where: { active: true, currentStock: { lte: prisma.product.fields.minimumStock as any } },
    orderBy: { currentStock: "asc" },
  })
  res.json(products)
})

router.get("/:id", async (req: Request, res: Response) => {
  const product = await prisma.product.findUnique({ where: { id: req.params.id } })
  if (!product) return res.status(404).json({ error: "Produto nao encontrado" })
  res.json(product)
})

router.post("/", async (req: AuthRequest, res: Response) => {
  const data = req.body
  const product = await prisma.product.create({ data: { ...data, id: uuidv4() } })
  await prisma.auditLog.create({ data: { id: uuidv4(), userId: req.user!.id, action: "CREATE", entityType: "product", entityId: product.id, details: data } })
  res.status(201).json(product)
})

router.put("/:id", async (req: AuthRequest, res: Response) => {
  const old = await prisma.product.findUnique({ where: { id: req.params.id } })
  const product = await prisma.product.update({ where: { id: req.params.id }, data: req.body })
  await prisma.auditLog.create({ data: { id: uuidv4(), userId: req.user!.id, action: "UPDATE", entityType: "product", entityId: req.params.id, details: { old, new: req.body } } })
  res.json(product)
})

router.delete("/:id", async (req: AuthRequest, res: Response) => {
  const product = await prisma.product.update({ where: { id: req.params.id }, data: { active: false } })
  await prisma.auditLog.create({ data: { id: uuidv4(), userId: req.user!.id, action: "SOFT_DELETE", entityType: "product", entityId: req.params.id } })
  res.json(product)
})

export default router
