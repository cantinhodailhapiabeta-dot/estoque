"use client"
import { useState, useEffect } from "react"
import { ColumnDef } from "@tanstack/react-table"
import { DataTable } from "@/components/shared/DataTable"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "sonner"
import { Plus, Trash2 } from "lucide-react"
import api from "@/lib/api"
import { formatDate, formatCurrency } from "@/lib/utils"

export default function StockEntriesPage() {
  const [data, setData] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState(false)
  const [suppliers, setSuppliers] = useState<any[]>([])
  const [products, setProducts] = useState<any[]>([])
  const [form, setForm] = useState({ date: new Date().toISOString().split("T")[0], supplierId: "", notes: "" })
  const [items, setItems] = useState([{ productId: "", quantity: "", unitCost: "" }])

  useEffect(() => {
    Promise.all([
      api.get("/suppliers?limit=100"),
      api.get("/products?limit=100"),
      api.get("/stock-entries?limit=100"),
    ]).then(([s, p, e]) => {
      setSuppliers(s.data.data || [])
      setProducts(p.data.data || [])
      setData(e.data.data || [])
    }).catch(() => toast.error("Erro ao carregar")).finally(() => setLoading(false))
  }, [])

  const total = items.reduce((s, i) => s + (Number(i.quantity) || 0) * (Number(i.unitCost) || 0), 0)
  const addItem = () => setItems([...items, { productId: "", quantity: "", unitCost: "" }])
  const rmItem = (i: number) => items.length > 1 && setItems(items.filter((_, idx) => idx !== i))

  const save = async () => {
    try {
      await api.post("/stock-entries", {
        date: form.date, supplierId: form.supplierId || null, notes: form.notes,
        totalValue: total,
        items: items.map((i) => ({ productId: i.productId, quantity: Number(i.quantity), unitCost: Number(i.unitCost) })),
      })
      toast.success("Entrada registrada"); setOpen(false); window.location.reload()
    } catch { toast.error("Erro ao salvar") }
  }

  const columns: ColumnDef<any>[] = [
    { accessorKey: "date", header: "Data", cell: ({ row }) => formatDate(row.original.date) },
    { accessorKey: "supplier", header: "Fornecedor", cell: ({ row }) => row.original.supplier?.name || "-" },
    { accessorKey: "totalValue", header: "Total", cell: ({ row }) => formatCurrency(Number(row.original.totalValue) || 0) },
    { accessorKey: "user", header: "Usuario", cell: ({ row }) => row.original.user?.name || "-" },
    { id: "items", header: "Itens", cell: ({ row }) => row.original.items?.length || 0 },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div><h1 className="text-3xl font-bold">Entradas</h1><p className="text-muted-foreground">Registrar entrada de produtos</p></div>
        <Button onClick={() => { setOpen(true); setItems([{ productId: "", quantity: "", unitCost: "" }]) }}><Plus className="mr-2 h-4 w-4" />Nova Entrada</Button>
      </div>
      <DataTable columns={columns} data={data} loading={loading} />
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader><DialogTitle>Nova Entrada</DialogTitle><DialogDescription>Registre a entrada de produtos no estoque</DialogDescription></DialogHeader>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2"><Label>Data</Label><Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div>
            <div className="space-y-2"><Label>Fornecedor</Label>
              <Select value={form.supplierId} onValueChange={(v) => setForm({ ...form, supplierId: v })}>
                <SelectTrigger><SelectValue placeholder="Selecione..." /></SelectTrigger>
                <SelectContent>{suppliers.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between"><Label>Itens</Label><Button variant="outline" size="sm" onClick={addItem}>+ Adicionar Item</Button></div>
            {items.map((item, i) => (
              <div key={i} className="flex gap-2 items-end">
                <div className="flex-1">
                  <Select value={item.productId} onValueChange={(v) => { const n = [...items]; n[i].productId = v; setItems(n) }}>
                    <SelectTrigger><SelectValue placeholder="Produto" /></SelectTrigger>
                    <SelectContent>{products.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="w-24"><Input type="number" placeholder="Qtd" value={item.quantity} onChange={(e) => { const n = [...items]; n[i].quantity = e.target.value; setItems(n) }} /></div>
                <div className="w-28"><Input type="number" step="0.01" placeholder="Valor un." value={item.unitCost} onChange={(e) => { const n = [...items]; n[i].unitCost = e.target.value; setItems(n) }} /></div>
                <div className="w-28 text-sm font-medium pt-2">R$ {(Number(item.quantity) * Number(item.unitCost)).toFixed(2)}</div>
                <Button variant="ghost" size="icon" className="text-destructive" onClick={() => rmItem(i)} disabled={items.length <= 1}><Trash2 className="h-4 w-4" /></Button>
              </div>
            ))}
            <div className="text-right font-bold text-lg">Total: {formatCurrency(total)}</div>
          </div>
          <div className="space-y-2"><Label>Observacoes</Label><Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
          <DialogFooter><Button onClick={save}>Salvar Entrada</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
