import { Router, Request, Response } from "express"
import { prisma } from "../lib/prisma"
import { authenticate, requireRole } from "../middleware/auth"

const router = Router()
router.use(authenticate)
router.use(requireRole(["ADMIN"]))

router.get("/", async (req: Request, res: Response) => {
  const page = parseInt(req.query.page as string) || 1
  const limit = 20
  const search = req.query.search as string
  const entityType = req.query.entityType as string
  const startDate = req.query.startDate as string
  const endDate = req.query.endDate as string
  const where: any = {}
  if (search) where.action = { contains: search, mode: "insensitive" }
  if (entityType) where.entityType = entityType
  if (startDate && endDate) where.createdAt = { gte: new Date(startDate), lte: new Date(endDate + "T23:59:59") }

  const [logs, total] = await Promise.all([
    prisma.auditLog.findMany({
      where, skip: (page - 1) * limit, take: limit, orderBy: { createdAt: "desc" },
      include: { user: { select: { name: true } } },
    }),
    prisma.auditLog.count({ where }),
  ])
  res.json({ data: logs, pagination: { page, limit, total, pages: Math.ceil(total / limit) } })
})

router.get("/:id", async (req: Request, res: Response) => {
  const log = await prisma.auditLog.findUnique({ where: { id: req.params.id }, include: { user: { select: { name: true } } } })
  if (!log) return res.status(404).json({ error: "Registro nao encontrado" })
  res.json(log)
})

export default router
