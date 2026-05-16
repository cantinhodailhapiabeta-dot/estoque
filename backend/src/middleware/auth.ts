import { Request, Response, NextFunction } from "express"
import jwt from "jsonwebtoken"
import { prisma } from "../lib/prisma"

export interface AuthRequest extends Request { user?: any }

export const authenticate = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const header = req.headers.authorization
  if (!header) return res.status(401).json({ error: "Token requerido" })
  try {
    const decoded: any = jwt.verify(header.split(" ")[1], process.env.JWT_SECRET!)
    req.user = await prisma.user.findUnique({ where: { id: decoded.id } })
    if (!req.user) return res.status(403).json({ error: "Usuario nao encontrado" })
    next()
  } catch { res.status(403).json({ error: "Token invalido" }) }
}

export const requireRole = (roles: string[]) =>
  (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role))
      return res.status(403).json({ error: "Acesso negado" })
    next()
  }
