"use client"
import { useState, useEffect } from "react"
import { DataTable } from "@/components/shared/DataTable"
import { ConfirmDialog } from "@/components/shared/ConfirmDialog"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { toast } from "sonner"
import { Plus, CheckCircle, XCircle, ClipboardList } from "lucide-react"
import api from "@/lib/api"
import { formatDate, formatNumber, formatCurrency } from "@/lib/utils"

const statusMap: Record<string, string> = { OPEN: "Aberto", IN_PROGRESS: "Em Andamento", COMPLETED: "Concluido", CANCELLED: "Cancelado" }
const statusClass: Record<string, string> = { OPEN: "bg-blue-500", IN_PROGRESS: "bg-yellow-500 text-black", COMPLETED: "bg-green-500", CANCELLED: "bg-gray-500" }

export default function InventoriesPage() {
  const [data, setData] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState<any>(null)
  const [counts, setCounts] = useState<Record<string, string>>({})

  const load = async () => { try { const r = await api.get("/inventories?limit=100"); setData(r.data.data || []) } catch {} finally { setLoading(false) } }
  useEffect(() => { load() }, [])

  const createInventory = async () => {
    try { await api.post("/inventories", {}); toast.success("Inventario criado"); load() }
    catch { toast.error("Erro ao criar") }
  }

  const openInventory = async (id: string) => {
    try { const r = await api.get(`/inventories/${id}`); setSelected(r.data); const c: Record<string, string> = {}; r.data.items?.forEach((i: any) => { c[i.productId] = String(i.countedStock) }); setCounts(c) }
    catch { toast.error("Erro ao carregar") }
  }

  const saveCounts = async () => {
    if (!selected) return
    try {
      await api.put(`/inventories/${selected.id}/items`, { items: Object.entries(counts).map(([productId, countedStock]) => ({ productId, countedStock: Number(countedStock) })) })
      toast.success("Contagem salva")
    } catch { toast.error("Erro ao salvar") }
  }

  const completeInventory = async () => {
    if (!selected) return
    try { await api.post(`/inventories/${selected.id}/complete`); toast.success("Inventario finalizado"); setSelected(null); load() }
    catch { toast.error("Erro ao finalizar") }
  }

  const cancelInventory = async (id: string) => {
    try { await api.post(`/inventories/${id}/cancel`); toast.success("Inventario cancelado"); load() }
    catch { toast.error("Erro") }
  }

  const columns: any[] = [
    { accessorKey: "date", header: "Data", cell: ({ row }: any) => formatDate(row.original.date) },
    { id: "status", header: "Status", cell: ({ row }: any) => <Badge className={statusClass[row.original.status]}>{statusMap[row.original.status]}</Badge> },
    { id: "items", header: "Itens", cell: ({ row }: any) => row.original._count?.items || 0 },
    { accessorKey: "user", header: "Responsavel", cell: ({ row }: any) => row.original.user?.name },
    { id: "actions", cell: ({ row }: any) => (
      <div className="flex gap-1 justify-end">
        <Button variant="ghost" size="sm" onClick={() => openInventory(row.original.id)}><ClipboardList className="h-4 w-4 mr-1" />Contar</Button>
        {(row.original.status === "OPEN" || row.original.status === "IN_PROGRESS") && <Button variant="ghost" size="sm" className="text-destructive" onClick={() => cancelInventory(row.original.id)}><XCircle className="h-4 w-4" /></Button>}
      </div>
    )},
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div><h1 className="text-3xl font-bold">Inventarios</h1><p className="text-muted-foreground">Contagem fisica de estoque</p></div>
        <Button onClick={createInventory}><Plus className="mr-2 h-4 w-4" />Novo Inventario</Button>
      </div>
      <DataTable columns={columns} data={data} loading={loading} />
      <Dialog open={!!selected} onOpenChange={(v) => !v && setSelected(null)}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Contagem de Inventario</DialogTitle>
            <DialogDescription>{selected && formatDate(selected.date)} - {selected?.items?.length || 0} produtos</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            {selected?.items?.map((item: any) => {
              const diff = Number(counts[item.productId] || item.countedStock) - Number(item.systemStock)
              return (
                <div key={item.id} className="flex items-center gap-4 p-2 border rounded">
                  <div className="flex-1 font-medium">{item.product?.name}</div>
                  <div className="w-24 text-sm text-muted-foreground">Sistema: {formatNumber(Number(item.systemStock))}</div>
                  <div className="w-24"><Input type="number" value={counts[item.productId] || ""} onChange={(e) => setCounts({ ...counts, [item.productId]: e.target.value })} /></div>
                  <div className={`w-20 text-sm font-bold ${diff !== 0 ? "text-red-500" : "text-green-500"}`}>{diff > 0 ? "+" : ""}{formatNumber(diff)}</div>
                </div>
              )
            })}
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setSelected(null)}>Fechar</Button>
            <Button onClick={saveCounts}>Salvar Contagem</Button>
            <Button className="bg-green-600 hover:bg-green-700" onClick={completeInventory}>Finalizar Inventario</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
