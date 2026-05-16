"use client"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { ScrollArea } from "@/components/ui/scroll-area"
import { useAuth } from "@/contexts/AuthContext"
import { cn } from "@/lib/utils"

const links = [
  { section: "Operacional", items: [
    { href: "/dashboard", label: "Dashboard", icon: "📊" },
    { href: "/products", label: "Produtos", icon: "📦" },
    { href: "/suppliers", label: "Fornecedores", icon: "🏢" },
    { href: "/stock-entries", label: "Entradas", icon: "📥" },
    { href: "/stock-losses", label: "Perdas", icon: "📉" },
  ]},
  { section: "Producao", items: [
    { href: "/dishes", label: "Pratos", icon: "🍽️" },
    { href: "/productions", label: "Producoes", icon: "🏭" },
  ]},
  { section: "Gestao", items: [
    { href: "/inventories", label: "Inventarios", icon: "📋" },
    { href: "/checklists", label: "Checklists", icon: "✅" },
    { href: "/reports", label: "Relatorios", icon: "📈" },
  ]},
]

const adminLinks = [
  { href: "/users", label: "Usuarios", icon: "👥" },
  { href: "/audit", label: "Auditoria", icon: "🔍" },
]

export function Sidebar() {
  const pathname = usePathname()
  const { isAdmin } = useAuth()

  return (
    <div className="w-64 h-screen bg-card border-r flex flex-col">
      <div className="p-6 border-b">
        <h1 className="text-xl font-bold text-primary">Quentinhas Stock</h1>
      </div>
      <ScrollArea className="flex-1 p-4">
        <nav className="space-y-6">
          {links.map((s) => (
            <div key={s.section}>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 px-3">
                {s.section}
              </p>
              <div className="space-y-1">
                {s.items.map((l) => {
                  const active = pathname === l.href
                  return (
                    <Button key={l.href} variant="ghost" asChild
                      className={cn("w-full justify-start gap-3", active && "bg-primary/10 text-primary hover:bg-primary/20")}>
                      <Link href={l.href}>
                        <span>{l.icon}</span>
                        <span>{l.label}</span>
                      </Link>
                    </Button>
                  )
                })}
              </div>
            </div>
          ))}
          {isAdmin && (
            <div>
              <Separator className="my-4" />
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 px-3">
                Administracao
              </p>
              <div className="space-y-1">
                {adminLinks.map((l) => {
                  const active = pathname === l.href
                  return (
                    <Button key={l.href} variant="ghost" asChild
                      className={cn("w-full justify-start gap-3", active && "bg-primary/10 text-primary hover:bg-primary/20")}>
                      <Link href={l.href}>
                        <span>{l.icon}</span>
                        <span>{l.label}</span>
                      </Link>
                    </Button>
                  )
                })}
              </div>
            </div>
          )}
        </nav>
      </ScrollArea>
    </div>
  )
}
