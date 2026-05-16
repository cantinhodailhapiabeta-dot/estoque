"use client"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { Eye, EyeOff, Loader2 } from "lucide-react"
import { useAuth } from "@/contexts/AuthContext"
import { toast } from "sonner"
import api from "@/lib/api"

export default function Login() {
  const [email, setEmail] = useState("admin@quentinhas.com")
  const [password, setPassword] = useState("admin123")
  const [show, setShow] = useState(false)
  const [loading, setLoading] = useState(false)
  const [remember, setRemember] = useState(false)
  const { login } = useAuth()
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email || !password) { toast.error("Preencha todos os campos"); return }
    setLoading(true)
    try {
      const { data } = await api.post("/auth/login", { email, password })
      login(data.token, data.user)
      toast.success("Bem-vindo, " + data.user.name)
      router.push("/dashboard")
    } catch (err: any) {
      toast.error(err.response?.data?.error || "Erro ao fazer login")
    } finally { setLoading(false) }
  }

  return (
    <div className="min-h-screen flex">
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-red-600 via-red-500 to-orange-500 items-center justify-center p-12">
        <div className="text-white max-w-md">
          <h1 className="text-5xl font-bold mb-4">Quentinhas Stock</h1>
          <p className="text-xl text-white/80">Sistema de gestao de estoque para marmitas</p>
          <div className="mt-12 space-y-4">
            <div className="flex items-center gap-3 bg-white/10 rounded-lg p-4">
              <span className="text-2xl">📦</span>
              <span>Controle de estoque em tempo real</span>
            </div>
            <div className="flex items-center gap-3 bg-white/10 rounded-lg p-4">
              <span className="text-2xl">🍽️</span>
              <span>Gestao de producao e receitas</span>
            </div>
            <div className="flex items-center gap-3 bg-white/10 rounded-lg p-4">
              <span className="text-2xl">📊</span>
              <span>Relatorios e metricas de CMV</span>
            </div>
          </div>
        </div>
      </div>
      <div className="flex-1 flex items-center justify-center p-8 bg-background">
        <div className="w-full max-w-sm space-y-8">
          <div className="text-center lg:text-left">
            <h2 className="text-3xl font-bold">Bem-vindo</h2>
            <p className="text-muted-foreground mt-2">Faca login para continuar</p>
          </div>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="seu@email.com" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Senha</Label>
              <div className="relative">
                <Input id="password" type={show ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Sua senha" required />
                <Button type="button" variant="ghost" size="icon" className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8" onClick={() => setShow(!show)}>
                  {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Checkbox id="remember" checked={remember} onCheckedChange={(v) => setRemember(!!v)} />
              <Label htmlFor="remember" className="text-sm">Lembrar-me</Label>
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Entrando...</> : "Entrar"}
            </Button>
          </form>
          <p className="text-center text-sm text-muted-foreground">
            Teste: admin@quentinhas.com / admin123
          </p>
        </div>
      </div>
    </div>
  )
}
