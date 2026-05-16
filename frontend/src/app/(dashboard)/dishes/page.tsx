"use client"
import { useState, useEffect } from "react"
import { ColumnDef } from "@tanstack/react-table"
import { DataTable } from "@/components/shared/DataTable"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { toast } from "sonner"
import { Plus, Pencil, Trash2 } from "lucide-react"
import api from "@/lib/api"
import { formatCurrency } from "@/lib/utils"

export default function DishesPage() {
  const [data, setData] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<any>(null)
  const [products, setProducts] = useState<any[]>([])
  const [form, setForm] = useState({ name: "", salePrice: "", category: "" })
  const [ingredients, setIngredients] = useState([{ productId: "", quantity: "" }])

  useEffect(() => {
    Promise.all([api.get("/dishes?limit=100"), api.get("/products?limit=100")])
      .then(([d, p]) => { setData(d.data.data || []); setProducts(p.data.data || []) })
      .catch(() => toast.error("Erro")).finally(() => setLoading(false))
  }, [])

  const calcCost = () => ingredients.reduce((s, i) => {
    const p = products.find((pr) => pr.id === i.productId)
    return s + (Number(i.quantity) || 0) * Number(p?.averageCost || 0)
  }, 0)

  const openNew = () => { setEditing(null); setForm({ name: "", salePrice: "", category: "" }); setIngredients([{ productId: "", quantity: "" }]); setOpen(true) }
  const addIng = () => setIngredients([...ingredients, { productId: "", quantity: "" }])
  const rmIng = (i: number) => ingredients.length > 1 && setIngredients(ingredients.filter((_, idx) => idx !== i))

  const save = async () => {
    try {
      const body = { ...form, salePrice: Number(form.salePrice), ingredients: ingredients.filter((i) => i.productId && i.quantity) }
      if (editing) { await api.put(`/dishes/${editing.id}`, body); toast.success("Prato atualizado") }
      else { await api.post("/dishes", body); toast.success("Prato criado") }
      setOpen(false); window.location.reload()
    } catch { toast.error("Erro ao salvar") }
  }

  const columns: ColumnDef<any>[] = [
    { accessorKey: "name", header: "Nome" },
    { accessorKey: "category", header: "Categoria" },
    { accessorKey: "salePrice", header: "Preco Venda", cell: ({ row }) => formatCurrency(Number(row.original.salePrice)) },
    { id: "cost", header: "Custo", cell: ({ row }) => formatCurrency(row.original.totalCost || 0) },
    { id: "margin", header: "Margem", cell: ({ row }) => {
      const m = row.original.marginPercent || 0
      return <Badge className={m < 30 ? "bg-red-500" : m < 50 ? "bg-yellow-500 text-black" : "bg-green-500"}>{m.toFixed(1)}%</Badge>
    }},
    { id: "actions", cell: ({ row }) => <Button variant="ghost" size="icon" onClick={() => { setEditing(row.original); setOpen(true) }}><Pencil className="h-4 w-4" /></Button> },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div><h1 className="text-3xl font-bold">Pratos</h1><p className="text-muted-foreground">Gerenciar pratos e receitas</p></div>
        <Button onClick={openNew}><Plus className="mr-2 h-4 w-4" />Novo Prato</Button>
      </div>
      <DataTable columns={columns} data={data} loading={loading} searchKey="name" />
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle>{editing ? "Editar" : "Novo"} Prato</DialogTitle></DialogHeader>
          <div className="grid gap-4">
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2"><Label>Nome</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
              <div className="space-y-2"><Label>Categoria</Label><Input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} /></div>
              <div className="space-y-2"><Label>Preco Venda</Label><Input type="number" step="0.01" value={form.salePrice} onChange={(e) => setForm({ ...form, salePrice: e.target.value })} /></div>
            </div>
            <div>
              <div className="flex items-center justify-between mb-2"><Label>Ingredientes</Label><Button variant="outline" size="sm" onClick={addIng}>+ Adicionar</Button></div>
              {ingredients.map((ing, i) => (
                <div key={i} className="flex gap-2 mb-2 items-end">
                  <div className="flex-1">
                    <Select value={ing.productId} onValueChange={(v) => { const n = [...ingredients]; n[i].productId = v; setIngredients(n) }}>
                      <SelectTrigger><SelectValue placeholder="Produto" /></SelectTrigger>
                      <SelectContent>{products.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="w-24"><Input type="number" placeholder="Qtd" value={ing.quantity} onChange={(e) => { const n = [...ingredients]; n[i].quantity = e.target.value; setIngredients(n) }} /></div>
                  <Button variant="ghost" size="icon" className="text-destructive" onClick={() => rmIng(i)} disabled={ingredients.length <= 1}><Trash2 className="h-4 w-4" /></Button>
                </div>
              ))}
              <p className="text-sm text-muted-foreground mt-2">Custo estimado: {formatCurrency(calcCost())}</p>
            </div>
          </div>
          <DialogFooter><Button onClick={save}>Salvar</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
