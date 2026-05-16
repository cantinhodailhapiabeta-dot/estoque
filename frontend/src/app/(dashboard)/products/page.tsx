"use client"
import { useState, useEffect } from "react"
import { ColumnDef } from "@tanstack/react-table"
import { DataTable } from "@/components/shared/DataTable"
import { ConfirmDialog } from "@/components/shared/ConfirmDialog"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toast } from "sonner"
import { Plus, Pencil, Trash2, Search } from "lucide-react"
import api from "@/lib/api"
import { formatCurrency, formatNumber } from "@/lib/utils"

interface Product { id: string; name: string; category: string; unit: string; averageCost: number; currentStock: number; minimumStock: number; active: boolean }

export default function ProductsPage() {
  const [data, setData] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Product | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [search, setSearch] = useState("")
  const [form, setForm] = useState({ name: "", category: "", unit: "KG", averageCost: "", currentStock: "0", minimumStock: "0" })

  const load = async () => {
    try {
      const r = await api.get("/products", { params: { search, limit: 100 } })
      setData(r.data.data || [])
    } catch { toast.error("Erro ao carregar") }
    finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])

  const openNew = () => { setEditing(null); setForm({ name: "", category: "", unit: "KG", averageCost: "", currentStock: "0", minimumStock: "0" }); setOpen(true) }
  const openEdit = (p: Product) => { setEditing(p); setForm({ name: p.name, category: p.category, unit: p.unit, averageCost: String(p.averageCost), currentStock: String(p.currentStock), minimumStock: String(p.minimumStock) }); setOpen(true) }
  const save = async () => {
    try {
      const body = { ...form, averageCost: Number(form.averageCost), currentStock: Number(form.currentStock), minimumStock: Number(form.minimumStock) }
      if (editing) { await api.put(`/products/${editing.id}`, body); toast.success("Produto atualizado") }
      else { await api.post("/products", body); toast.success("Produto criado") }
      setOpen(false); load()
    } catch { toast.error("Erro ao salvar") }
  }
  const confirmDelete = async () => {
    if (!deleteId) return
    try { await api.delete(`/products/${deleteId}`); toast.success("Produto desativado"); load() }
    catch { toast.error("Erro ao excluir") }
    finally { setDeleteId(null) }
  }

  const columns: ColumnDef<Product>[] = [
    { accessorKey: "name", header: "Nome" },
    { accessorKey: "category", header: "Categoria" },
    { accessorKey: "unit", header: "Unidade" },
    { accessorKey: "averageCost", header: "Preco Medio", cell: ({ row }) => formatCurrency(row.original.averageCost) },
    { accessorKey: "currentStock", header: "Estoque", cell: ({ row }) => formatNumber(Number(row.original.currentStock)) },
    { accessorKey: "minimumStock", header: "Minimo", cell: ({ row }) => formatNumber(Number(row.original.minimumStock)) },
    { id: "status", header: "Status", cell: ({ row }) => {
      const c = Number(row.original.currentStock); const m = Number(row.original.minimumStock)
      return <Badge className={c <= 0 ? "bg-red-500" : c <= m ? "bg-yellow-500 text-black" : "bg-green-500"}>{c <= 0 ? "Critico" : c <= m ? "Baixo" : "OK"}</Badge>
    }},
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
        <div><h1 className="text-3xl font-bold tracking-tight">Produtos</h1><p className="text-muted-foreground">Gerenciar produtos do estoque</p></div>
        <Button onClick={openNew}><Plus className="mr-2 h-4 w-4" />Novo Produto</Button>
      </div>
      <DataTable columns={columns} data={data} loading={loading} searchKey="name" searchPlaceholder="Buscar produto..." />
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing ? "Editar" : "Novo"} Produto</DialogTitle><DialogDescription>Preencha os dados do produto</DialogDescription></DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2"><Label>Nome</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
              <div className="space-y-2"><Label>Categoria</Label><Input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} /></div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2"><Label>Unidade</Label>
                <Select value={form.unit} onValueChange={(v) => setForm({ ...form, unit: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="KG">KG</SelectItem><SelectItem value="G">G</SelectItem><SelectItem value="L">L</SelectItem><SelectItem value="UNIT">Un</SelectItem></SelectContent>
                </Select>
              </div>
              <div className="space-y-2"><Label>Preco Medio</Label><Input type="number" step="0.01" value={form.averageCost} onChange={(e) => setForm({ ...form, averageCost: e.target.value })} /></div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2"><Label>Estoque Atual</Label><Input type="number" value={form.currentStock} onChange={(e) => setForm({ ...form, currentStock: e.target.value })} /></div>
              <div className="space-y-2"><Label>Estoque Minimo</Label><Input type="number" value={form.minimumStock} onChange={(e) => setForm({ ...form, minimumStock: e.target.value })} /></div>
            </div>
          </div>
          <DialogFooter><Button onClick={save}>Salvar</Button></DialogFooter>
        </DialogContent>
      </Dialog>
      <ConfirmDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)} onConfirm={confirmDelete} title="Excluir Produto?" description="Deseja desativar este produto?" variant="destructive" />
    </div>
  )
}
