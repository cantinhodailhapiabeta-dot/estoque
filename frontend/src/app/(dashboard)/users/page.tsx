"use client"
import { useState, useEffect } from "react"
import { ColumnDef } from "@tanstack/react-table"
import { DataTable } from "@/components/shared/DataTable"
import { ConfirmDialog } from "@/components/shared/ConfirmDialog"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { toast } from "sonner"
import { Plus, Pencil, Trash2, KeyRound } from "lucide-react"
import api from "@/lib/api"
import { translateRole } from "@/lib/utils"

export default function UsersPage() {
  const [data, setData] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<any>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [resetOpen, setResetOpen] = useState(false)
  const [resetId, setResetId] = useState<string | null>(null)
  const [newPassword, setNewPassword] = useState("")
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "KITCHEN" })

  const load = async () => { try { const r = await api.get("/users?limit=100"); setData(r.data.data || []) } catch {} finally { setLoading(false) } }
  useEffect(() => { load() }, [])

  const openNew = () => { setEditing(null); setForm({ name: "", email: "", password: "", role: "KITCHEN" }); setOpen(true) }
  const openEdit = (u: any) => { setEditing(u); setForm({ name: u.name, email: u.email, password: "", role: u.role }); setOpen(true) }
  const save = async () => {
    try {
      if (editing) { await api.put(`/users/${editing.id}`, { name: form.name, email: form.email, role: form.role }); toast.success("Usuario atualizado") }
      else { await api.post("/users", form); toast.success("Usuario criado") }
      setOpen(false); load()
    } catch { toast.error("Erro ao salvar") }
  }
  const confirmDelete = async () => {
    if (!deleteId) return
    try { await api.delete(`/users/${deleteId}`); toast.success("Usuario desativado"); load() }
    catch { toast.error("Erro") }; setDeleteId(null)
  }
  const resetPassword = async () => {
    if (!resetId || !newPassword) return
    try { await api.post(`/users/${resetId}/reset-password`, { newPassword }); toast.success("Senha redefinida"); setResetOpen(false); setNewPassword("") }
    catch { toast.error("Erro") }
  }

  const columns: ColumnDef<any>[] = [
    { accessorKey: "name", header: "Nome" },
    { accessorKey: "email", header: "Email" },
    { accessorKey: "role", header: "Perfil", cell: ({ row }) => {
      const role = row.original.role
      const cls = role === "ADMIN" ? "bg-red-500" : role === "MANAGER" ? "bg-blue-500" : "bg-gray-500"
      return <Badge className={cls}>{translateRole(role)}</Badge>
    }},
    { id: "active", header: "Status", cell: ({ row }) => row.original.active ? <Badge className="bg-green-500">Ativo</Badge> : <Badge variant="destructive">Inativo</Badge> },
    { id: "actions", cell: ({ row }) => (
      <div className="flex gap-1 justify-end">
        <Button variant="ghost" size="icon" onClick={() => openEdit(row.original)}><Pencil className="h-4 w-4" /></Button>
        <Button variant="ghost" size="icon" onClick={() => { setResetId(row.original.id); setNewPassword(""); setResetOpen(true) }}><KeyRound className="h-4 w-4" /></Button>
        <Button variant="ghost" size="icon" className="text-destructive" onClick={() => setDeleteId(row.original.id)}><Trash2 className="h-4 w-4" /></Button>
      </div>
    )},
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div><h1 className="text-3xl font-bold">Usuarios</h1><p className="text-muted-foreground">Gerenciar usuarios do sistema (Admin)</p></div>
        <Button onClick={openNew}><Plus className="mr-2 h-4 w-4" />Novo Usuario</Button>
      </div>
      <DataTable columns={columns} data={data} loading={loading} />
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing ? "Editar" : "Novo"} Usuario</DialogTitle></DialogHeader>
          <div className="grid gap-4">
            <div className="space-y-2"><Label>Nome</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div className="space-y-2"><Label>Email</Label><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
            {!editing && <div className="space-y-2"><Label>Senha</Label><Input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div>}
            <div className="space-y-2"><Label>Perfil</Label>
              <Select value={form.role} onValueChange={(v) => setForm({ ...form, role: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ADMIN">Admin</SelectItem>
                  <SelectItem value="MANAGER">Gerente</SelectItem>
                  <SelectItem value="KITCHEN">Cozinha</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter><Button onClick={save}>Salvar</Button></DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={resetOpen} onOpenChange={setResetOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Redefinir Senha</DialogTitle></DialogHeader>
          <div className="space-y-2"><Label>Nova Senha</Label><Input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} /></div>
          <DialogFooter><Button onClick={resetPassword}>Redefinir</Button></DialogFooter>
        </DialogContent>
      </Dialog>
      <ConfirmDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)} onConfirm={confirmDelete} title="Desativar Usuario?" variant="destructive" />
    </div>
  )
}
