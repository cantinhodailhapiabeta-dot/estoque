import { Router, Request, Response } from "express"
import bcrypt from "bcryptjs"
import jwt from "jsonwebtoken"
import { prisma } from "../lib/prisma"

const router = Router()

router.post("/login", async (req: Request, res: Response) => {
  const { email, password } = req.body
  const user = await prisma.user.findUnique({ where: { email } })
  if (!user || !bcrypt.compareSync(password, user.passwordHash))
    return res.status(401).json({ error: "Credenciais invalidas" })
  if (!user.active) return res.status(403).json({ error: "Usuario inativo" })
  const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET!, { expiresIn: "7d" })
  res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } })
})

router.post("/register", async (req: Request, res: Response) => {
  const { name, email, password, role } = req.body
  const hash = bcrypt.hashSync(password, 12)
  const user = await prisma.user.create({ data: { name, email, passwordHash: hash, role } })
  res.status(201).json(user)
})

export default router
