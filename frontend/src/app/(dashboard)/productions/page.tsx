"use client"
import { useState, useEffect } from "react"
import { ColumnDef } from "@tanstack/react-table"
import { DataTable } from "@/components/shared/DataTable"
import { ConfirmDialog } from "@/components/shared/ConfirmDialog"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { toast } from "sonner"
import { Plus, Play, CheckCircle, XCircle } from "lucide-react"
import api from "@/lib/api"
import { formatDate, formatNumber } from "@/lib/utils"

const statusMap: Record<string, string> = { PLANNED: "Planejado", IN_PROGRESS: "Em Andamento", COMPLETED: "Concluido", CANCELLED: "Cancelado" }
const statusClass: Record<string, string> = { PLANNED: "bg-blue-500", IN_PROGRESS: "bg-yellow-500 text-black", COMPLETED: "bg-green-500", CANCELLED: "bg-gray-500" }

export default function ProductionsPage() {
  const [data, setData] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState(false)
  const [dishes, setDishes] = useState<any[]>([])
  const [form, setForm] = useState({ date: new Date().toISOString().split("T")[0], notes: "" })
  const [items, setItems] = useState([{ dishId: "", quantity: "1" }])

  useEffect(() => {
    Promise.all([api.get("/productions?limit=100"), api.get("/dishes?limit=100")])
      .then(([p, d]) => { setData(p.data.data || []); setDishes(d.data.data || []) })
      .catch(() => toast.error("Erro")).finally(() => setLoading(false))
  }, [])

  const doAction = async (id: string, action: string, msg: string) => {
    try { await api.post(`/productions/${id}/${action}`); toast.success(msg); window.location.reload() }
    catch { toast.error("Erro") }
  }

  const save = async () => {
    try {
      await api.post("/productions", { ...form, items: items.filter((i) => i.dishId).map((i) => ({ dishId: i.dishId, quantity: Number(i.quantity) })) })
      toast.success("Producao criada"); setOpen(false); window.location.reload()
    } catch { toast.error("Erro") }
  }

  const addItem = () => setItems([...items, { dishId: "", quantity: "1" }])

  const columns: ColumnDef<any>[] = [
    { accessorKey: "date", header: "Data", cell: ({ row }) => formatDate(row.original.date) },
    { id: "items", header: "Itens", cell: ({ row }) => row.original.items?.map((i: any) => i.dish?.name).join(", ") || "-" },
    { id: "status", header: "Status", cell: ({ row }) => <Badge className={statusClass[row.original.status]}>{statusMap[row.original.status]}</Badge> },
    { id: "actions", cell: ({ row }) => (
      <div className="flex gap-1 justify-end">
        {row.original.status === "PLANNED" && <Button variant="outline" size="sm" onClick={() => doAction(row.original.id, "start", "Producao iniciada")}><Play className="h-3 w-3 mr-1" />Iniciar</Button>}
        {row.original.status === "IN_PROGRESS" && <Button variant="outline" size="sm" onClick={() => doAction(row.original.id, "complete", "Producao concluida")}><CheckCircle className="h-3 w-3 mr-1" />Concluir</Button>}
        {(row.original.status === "PLANNED" || row.original.status === "IN_PROGRESS") && <Button variant="outline" size="sm" className="text-destructive" onClick={() => doAction(row.original.id, "cancel", "Producao cancelada")}><XCircle className="h-3 w-3 mr-1" />Cancelar</Button>}
      </div>
    )},
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div><h1 className="text-3xl font-bold">Producoes</h1></div>
        <Button onClick={() => { setOpen(true); setItems([{ dishId: "", quantity: "1" }]) }}><Plus className="mr-2 h-4 w-4" />Nova Producao</Button>
      </div>
      <DataTable columns={columns} data={data} loading={loading} />
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Nova Producao</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2"><Label>Data</Label><Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div>
            <div>
              <Label>Itens</Label>
              {items.map((item, i) => (
                <div key={i} className="flex gap-2 mt-2">
                  <div className="flex-1">
                    <Select value={item.dishId} onValueChange={(v) => { const n = [...items]; n[i].dishId = v; setItems(n) }}>
                      <SelectTrigger><SelectValue placeholder="Prato" /></SelectTrigger>
                      <SelectContent>{dishes.map((d) => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="w-20"><Input type="number" value={item.quantity} onChange={(e) => { const n = [...items]; n[i].quantity = e.target.value; setItems(n) }} /></div>
                </div>
              ))}
              <Button variant="outline" size="sm" onClick={addItem} className="mt-2">+ Item</Button>
            </div>
            <div className="space-y-2"><Label>Observacoes</Label><Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
          </div>
          <DialogFooter><Button onClick={save}>Criar Producao</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
