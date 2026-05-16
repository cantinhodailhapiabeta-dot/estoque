"use client"
import { useState, useEffect } from "react"
import { ColumnDef } from "@tanstack/react-table"
import { DataTable } from "@/components/shared/DataTable"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import api from "@/lib/api"
import { formatDateTime } from "@/lib/utils"

export default function AuditPage() {
  const [data, setData] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [entityType, setEntityType] = useState("")
  const [detail, setDetail] = useState<any>(null)

  useEffect(() => {
    setLoading(true)
    api.get("/audit", { params: { page, limit: 20, entityType: entityType || undefined } })
      .then((r) => { setData(r.data.data || []); setTotal(r.data.pagination?.total || 0) })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [page, entityType])

  const columns: ColumnDef<any>[] = [
    { accessorKey: "createdAt", header: "Data", cell: ({ row }) => formatDateTime(row.original.createdAt) },
    { accessorKey: "action", header: "Acao", cell: ({ row }) => <span className="font-medium">{row.original.action}</span> },
    { accessorKey: "entityType", header: "Entidade" },
    { accessorKey: "user", header: "Usuario", cell: ({ row }) => row.original.user?.name || "-" },
    { id: "details", header: "", cell: ({ row }) => (
      <Button variant="ghost" size="sm" onClick={() => setDetail(row.original)}>Ver detalhes</Button>
    )},
  ]

  return (
    <div className="space-y-6">
      <div><h1 className="text-3xl font-bold">Auditoria</h1><p className="text-muted-foreground">Registro de todas as acoes do sistema</p></div>
      <div className="flex gap-4">
        <Select value={entityType} onValueChange={setEntityType}>
          <SelectTrigger className="w-48"><SelectValue placeholder="Todas entidades" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="">Todas</SelectItem>
            <SelectItem value="product">Produto</SelectItem>
            <SelectItem value="supplier">Fornecedor</SelectItem>
            <SelectItem value="stock_entry">Entrada</SelectItem>
            <SelectItem value="stock_loss">Perda</SelectItem>
            <SelectItem value="dish">Prato</SelectItem>
            <SelectItem value="production">Producao</SelectItem>
            <SelectItem value="inventory">Inventario</SelectItem>
            <SelectItem value="user">Usuario</SelectItem>
          </SelectContent>
        </Select>
        <p className="text-sm text-muted-foreground self-center">{total} registro(s)</p>
      </div>
      <DataTable columns={columns} data={data} loading={loading} />
      <div className="flex justify-center gap-2">
        <Button variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>Anterior</Button>
        <span className="self-center text-sm text-muted-foreground">Pagina {page}</span>
        <Button variant="outline" disabled={page * 20 >= total} onClick={() => setPage(page + 1)}>Proxima</Button>
      </div>
      <Dialog open={!!detail} onOpenChange={(v) => !v && setDetail(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle>Detalhes da Auditoria</DialogTitle>
            <DialogDescription>{detail && formatDateTime(detail.createdAt)} - {detail?.action} em {detail?.entityType}</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <p><strong>Usuario:</strong> {detail?.user?.name || "-"}</p>
            <p><strong>Acao:</strong> {detail?.action}</p>
            <p><strong>Entidade:</strong> {detail?.entityType}</p>
            <p><strong>ID:</strong> {detail?.entityId || "-"}</p>
            {detail?.details && (
              <div>
                <strong>Detalhes:</strong>
                <pre className="mt-2 p-3 bg-muted rounded-lg text-xs overflow-x-auto">{JSON.stringify(detail.details, null, 2)}</pre>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
