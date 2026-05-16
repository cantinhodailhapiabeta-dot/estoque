import { Router, Request, Response } from "express"
import bcrypt from "bcryptjs"
import { prisma } from "../lib/prisma"
import { authenticate, AuthRequest, requireRole } from "../middleware/auth"
import { v4 as uuidv4 } from "uuid"

const router = Router()
router.use(authenticate)
router.use(requireRole(["ADMIN"]))

router.get("/", async (req: Request, res: Response) => {
  const page = parseInt(req.query.page as string) || 1
  const limit = 20
  const [users, total] = await Promise.all([
    prisma.user.findMany({ skip: (page - 1) * limit, take: limit, orderBy: { name: "asc" }, select: { id: true, name: true, email: true, role: true, active: true, createdAt: true } }),
    prisma.user.count(),
  ])
  res.json({ data: users, pagination: { page, limit, total, pages: Math.ceil(total / limit) } })
})

router.post("/", async (req: AuthRequest, res: Response) => {
  const { name, email, password, role } = req.body
  const hash = bcrypt.hashSync(password, 12)
  const user = await prisma.user.create({ data: { id: uuidv4(), name, email, passwordHash: hash, role } })
  res.status(201).json(user)
})

router.put("/:id", async (req: AuthRequest, res: Response) => {
  const { name, email, role, active } = req.body
  const user = await prisma.user.update({ where: { id: req.params.id }, data: { name, email, role, active } })
  res.json(user)
})

router.post("/:id/reset-password", async (req: AuthRequest, res: Response) => {
  const { newPassword } = req.body
  const hash = bcrypt.hashSync(newPassword, 12)
  await prisma.user.update({ where: { id: req.params.id }, data: { passwordHash: hash } })
  res.json({ message: "Senha redefinida" })
})

router.delete("/:id", async (req: AuthRequest, res: Response) => {
  await prisma.user.update({ where: { id: req.params.id }, data: { active: false } })
  res.json({ message: "Usuario desativado" })
})

export default router
