import { Router, Request, Response } from "express"
import { prisma } from "../lib/prisma"
import { authenticate, AuthRequest } from "../middleware/auth"
import { v4 as uuidv4 } from "uuid"

const router = Router()
router.use(authenticate)

const defaultItems: Record<string, string[]> = {
  OPENING: ["Ligar equipamentos", "Verificar temperatura camara", "Conferir estoque do dia", "Higienizar bancadas", "Organizar producao do dia"],
  PRE_PEAK: ["Verificar estoque pratos do dia", "Reabastecer estacao", "Conferir temperatura alimentos", "Higienizar area de servico"],
  CLOSING: ["Desligar equipamentos", "Registrar sobras", "Limpar camara fria", "Lavar utensilios", "Destinar residuos"],
  CLEANING: ["Limpar exaustor", "Higienizar pisos", "Limpar fornos", "Organizar dispensa", "Lavar panos", "Limpar filtros"],
}

router.get("/", async (req: Request, res: Response) => {
  const page = parseInt(req.query.page as string) || 1
  const limit = 20
  const type = req.query.type as string
  const where: any = {}
  if (type) where.type = type
  const [checklists, total] = await Promise.all([
    prisma.checklist.findMany({ where, skip: (page - 1) * limit, take: limit, orderBy: { date: "desc" }, include: { user: { select: { name: true } }, items: true } }),
    prisma.checklist.count({ where }),
  ])
  res.json({ data: checklists, pagination: { page, limit, total, pages: Math.ceil(total / limit) } })
})

router.get("/today", async (req: AuthRequest, res: Response) => {
  const type = req.query.type as string
  if (!type) return res.status(400).json({ error: "Tipo obrigatorio" })
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const tomorrow = new Date(today)
  tomorrow.setDate(tomorrow.getDate() + 1)
  let checklist = await prisma.checklist.findFirst({
    where: { type: type as any, date: { gte: today, lt: tomorrow } },
    include: { items: { orderBy: { createdAt: "asc" } } },
  })
  if (!checklist) {
    checklist = await prisma.checklist.create({
      data: {
        id: uuidv4(), date: today, type: type as any, userId: req.user!.id,
        items: { create: (defaultItems[type] || []).map((desc) => ({ id: uuidv4(), description: desc })) },
      },
      include: { items: true },
    })
  }
  res.json(checklist)
})

router.post("/", async (req: AuthRequest, res: Response) => {
  const { type } = req.body
  const checklist = await prisma.checklist.create({
    data: { id: uuidv4(), date: new Date(), type, userId: req.user!.id, items: { create: (defaultItems[type] || []).map((desc) => ({ id: uuidv4(), description: desc })) } },
    include: { items: true },
  })
  res.status(201).json(checklist)
})

router.post("/:id/item/:itemId/complete", async (req: AuthRequest, res: Response) => {
  const item = await prisma.checklistItem.update({
    where: { id: req.params.itemId },
    data: { isCompleted: true, completedAt: new Date() },
  })
  res.json(item)
})

router.post("/:id/complete", async (req: AuthRequest, res: Response) => {
  await prisma.checklistItem.updateMany({ where: { checklistId: req.params.id }, data: { isCompleted: true, completedAt: new Date() } })
  await prisma.checklist.update({ where: { id: req.params.id }, data: { status: "COMPLETED" } })
  res.json({ message: "Checklist concluido" })
})

router.post("/:id/add-item", async (req: AuthRequest, res: Response) => {
  const { description } = req.body
  const item = await prisma.checklistItem.create({ data: { id: uuidv4(), checklistId: req.params.id, description } })
  res.status(201).json(item)
})

export default router
