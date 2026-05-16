"use client"
import { useState, useEffect } from "react"
import { ColumnDef } from "@tanstack/react-table"
import { DataTable } from "@/components/shared/DataTable"
import { ConfirmDialog } from "@/components/shared/ConfirmDialog"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { toast } from "sonner"
import { Plus, Pencil, Trash2 } from "lucide-react"
import api from "@/lib/api"

export default function SuppliersPage() {
  const [data, setData] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<any>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [form, setForm] = useState({ name: "", cnpj: "", phone: "", email: "" })

  const load = async () => {
    try { const r = await api.get("/suppliers?limit=100"); setData(r.data.data || []) }
    catch { toast.error("Erro ao carregar") }
    finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])

  const openNew = () => { setEditing(null); setForm({ name: "", cnpj: "", phone: "", email: "" }); setOpen(true) }
  const openEdit = (s: any) => { setEditing(s); setForm({ name: s.name, cnpj: s.cnpj || "", phone: s.phone || "", email: s.email || "" }); setOpen(true) }
  const save = async () => {
    try {
      if (editing) { await api.put(`/suppliers/${editing.id}`, form); toast.success("Fornecedor atualizado") }
      else { await api.post("/suppliers", form); toast.success("Fornecedor criado") }
      setOpen(false); load()
    } catch { toast.error("Erro ao salvar") }
  }
  const confirmDelete = async () => {
    if (!deleteId) return
    try { await api.delete(`/suppliers/${deleteId}`); toast.success("Fornecedor desativado"); load() }
    catch (err: any) { toast.error(err.response?.data?.error || "Erro ao excluir") }
    finally { setDeleteId(null) }
  }

  const columns: ColumnDef<any>[] = [
    { accessorKey: "name", header: "Nome" },
    { accessorKey: "cnpj", header: "CNPJ" },
    { accessorKey: "phone", header: "Telefone" },
    { accessorKey: "email", header: "Email" },
    { id: "entries", header: "Entradas", cell: ({ row }) => row.original._count?.stockEntries || 0 },
    { id: "actions", cell: ({ row }) => (
      <div className="flex gap-2 justify-end">
        <Button variant="ghost" size="icon" onClick={() => openEdit(row.original)}><Pencil className="h-4 w-4" /></Button>
        <Button variant="ghost" size="icon" className="text-destructive" onClick={() => setDeleteId(row.original.id)}><Trash2 className="h-4 w-4" /></Button>
      </div>
    )},
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div><h1 className="text-3xl font-bold">Fornecedores</h1><p className="text-muted-foreground">Gerenciar fornecedores</p></div>
        <Button onClick={openNew}><Plus className="mr-2 h-4 w-4" />Novo Fornecedor</Button>
      </div>
      <DataTable columns={columns} data={data} loading={loading} searchKey="name" searchPlaceholder="Buscar fornecedor..." />
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing ? "Editar" : "Novo"} Fornecedor</DialogTitle></DialogHeader>
          <div className="grid gap-4">
            <div className="space-y-2"><Label>Nome</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2"><Label>CNPJ</Label><Input value={form.cnpj} onChange={(e) => setForm({ ...form, cnpj: e.target.value })} /></div>
              <div className="space-y-2"><Label>Telefone</Label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
            </div>
            <div className="space-y-2"><Label>Email</Label><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          </div>
          <DialogFooter><Button onClick={save}>Salvar</Button></DialogFooter>
        </DialogContent>
      </Dialog>
      <ConfirmDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)} onConfirm={confirmDelete} title="Excluir Fornecedor?" description="Deseja desativar este fornecedor?" variant="destructive" />
    </div>
  )
}
