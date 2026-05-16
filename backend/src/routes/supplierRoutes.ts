import { Router, Request, Response } from "express"
import { prisma } from "../lib/prisma"
import { authenticate, AuthRequest } from "../middleware/auth"
import { v4 as uuidv4 } from "uuid"

const router = Router()
router.use(authenticate)

router.get("/", async (req: Request, res: Response) => {
  const page = parseInt(req.query.page as string) || 1
  const limit = 20
  const [suppliers, total] = await Promise.all([
    prisma.supplier.findMany({
      where: { active: true },
      skip: (page - 1) * limit, take: limit,
      orderBy: { name: "asc" },
      include: { _count: { select: { stockEntries: true } } },
    }),
    prisma.supplier.count({ where: { active: true } }),
  ])
  res.json({ data: suppliers, pagination: { page, limit, total, pages: Math.ceil(total / limit) } })
})

router.get("/:id", async (req: Request, res: Response) => {
  const supplier = await prisma.supplier.findUnique({ where: { id: req.params.id }, include: { _count: { select: { stockEntries: true } } } })
  if (!supplier) return res.status(404).json({ error: "Fornecedor nao encontrado" })
  res.json(supplier)
})

router.post("/", async (req: AuthRequest, res: Response) => {
  const data = req.body
  const supplier = await prisma.supplier.create({ data: { ...data, id: uuidv4() } })
  await prisma.auditLog.create({ data: { id: uuidv4(), userId: req.user!.id, action: "CREATE", entityType: "supplier", entityId: supplier.id } })
  res.status(201).json(supplier)
})

router.put("/:id", async (req: AuthRequest, res: Response) => {
  const supplier = await prisma.supplier.update({ where: { id: req.params.id }, data: req.body })
  await prisma.auditLog.create({ data: { id: uuidv4(), userId: req.user!.id, action: "UPDATE", entityType: "supplier", entityId: req.params.id } })
  res.json(supplier)
})

router.delete("/:id", async (req: AuthRequest, res: Response) => {
  const entriesCount = await prisma.stockEntry.count({ where: { supplierId: req.params.id } })
  if (entriesCount > 0) return res.status(400).json({ error: "Fornecedor possui entradas vinculadas" })
  await prisma.supplier.update({ where: { id: req.params.id }, data: { active: false } })
  await prisma.auditLog.create({ data: { id: uuidv4(), userId: req.user!.id, action: "SOFT_DELETE", entityType: "supplier", entityId: req.params.id } })
  res.json({ message: "Fornecedor desativado" })
})

export default router
