import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export const formatCurrency = (value: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value)

export const formatDate = (date: string) =>
  new Intl.DateTimeFormat("pt-BR").format(new Date(date))

export const formatDateTime = (date: string) =>
  new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(new Date(date))

export const formatNumber = (value: number) =>
  new Intl.NumberFormat("pt-BR").format(value)

export const getInitials = (name: string) =>
  name.split(" ").slice(0, 2).map((n) => n[0]).join("").toUpperCase()

export const translateUnit = (unit: string) => {
  const map: Record<string, string> = { KG: "kg", G: "g", L: "L", ML: "mL", UNIT: "un" }
  return map[unit] || unit
}

export const translateReason = (reason: string) => {
  const map: Record<string, string> = { WASTE: "Desperdicio", PRODUCTION_ERROR: "Erro Producao", DISCARD: "Descarte", INTERNAL_USE: "Uso Interno", BREAKAGE: "Quebra" }
  return map[reason] || reason
}

export const translateRole = (role: string) => {
  const map: Record<string, string> = { ADMIN: "Admin", MANAGER: "Gerente", KITCHEN: "Cozinha" }
  return map[role] || role
}
