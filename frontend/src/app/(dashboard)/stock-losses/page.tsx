"use client"
import { useState, useEffect } from "react"
import { ColumnDef } from "@tanstack/react-table"
import { DataTable } from "@/components/shared/DataTable"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "sonner"
import { Plus } from "lucide-react"
import api from "@/lib/api"
import { formatDate, formatNumber, translateReason } from "@/lib/utils"

export default function StockLossesPage() {
  const [data, setData] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [summary, setSummary] = useState<any>(null)
  const [open, setOpen] = useState(false)
  const [products, setProducts] = useState<any[]>([])
  const [form, setForm] = useState({ productId: "", quantity: "", reason: "WASTE", notes: "" })

  useEffect(() => {
    Promise.all([
      api.get("/stock-losses?limit=100"),
      api.get("/stock-losses/summary"),
      api.get("/products?limit=100"),
    ]).then(([l, s, p]) => {
      setData(l.data.data || []); setSummary(s.data); setProducts(p.data.data || [])
    }).catch(() => toast.error("Erro")).finally(() => setLoading(false))
  }, [])

  const save = async () => {
    try {
      await api.post("/stock-losses", { ...form, quantity: Number(form.quantity) })
      toast.success("Perda registrada"); setOpen(false); window.location.reload()
    } catch { toast.error("Erro") }
  }

  const columns: ColumnDef<any>[] = [
    { accessorKey: "createdAt", header: "Data", cell: ({ row }) => formatDate(row.original.createdAt) },
    { accessorKey: "product", header: "Produto", cell: ({ row }) => row.original.product?.name },
    { accessorKey: "quantity", header: "Quantidade", cell: ({ row }) => formatNumber(Number(row.original.quantity)) },
    { accessorKey: "reason", header: "Motivo", cell: ({ row }) => translateReason(row.original.reason) },
    { accessorKey: "notes", header: "Observacoes" },
    { accessorKey: "user", header: "Usuario", cell: ({ row }) => row.original.user?.name },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div><h1 className="text-3xl font-bold">Perdas</h1><p className="text-muted-foreground">Registrar perdas de estoque</p></div>
        <Button onClick={() => setOpen(true)}><Plus className="mr-2 h-4 w-4" />Nova Perda</Button>
      </div>
      {summary && <div className="grid gap-4 md:grid-cols-3">
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm">Total Perdas (Mes)</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold">{formatNumber(summary.total || 0)}</div></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm">Registros</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold">{summary.count || 0}</div></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm">Principal Motivo</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold text-destructive">
            {Object.entries(summary.byReason || {}).sort(([, a]: any, [, b]: any) => b - a)[0]?.[0] || "-"}
          </div></CardContent></Card>
      </div>}
      <DataTable columns={columns} data={data} loading={loading} />
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Registrar Perda</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2"><Label>Produto</Label>
              <Select value={form.productId} onValueChange={(v) => setForm({ ...form, productId: v })}>
                <SelectTrigger><SelectValue placeholder="Selecione..." /></SelectTrigger>
                <SelectContent>{products.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2"><Label>Quantidade</Label><Input type="number" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} /></div>
            <div className="space-y-2"><Label>Motivo</Label>
              <Select value={form.reason} onValueChange={(v) => setForm({ ...form, reason: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="WASTE">Desperdicio</SelectItem>
                  <SelectItem value="PRODUCTION_ERROR">Erro de Producao</SelectItem>
                  <SelectItem value="DISCARD">Descarte</SelectItem>
                  <SelectItem value="INTERNAL_USE">Uso Interno</SelectItem>
                  <SelectItem value="BREAKAGE">Quebra</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2"><Label>Observacoes</Label><Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
          </div>
          <DialogFooter><Button onClick={save}>Registrar</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
