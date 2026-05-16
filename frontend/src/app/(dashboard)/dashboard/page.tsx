"use client"
import { useState, useEffect } from "react"
import { StatCard } from "@/components/shared/StatCard"
import { DataTable } from "@/components/shared/DataTable"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ColumnDef } from "@tanstack/react-table"
import { ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from "recharts"
import api from "@/lib/api"
import { formatCurrency, formatNumber, formatDate } from "@/lib/utils"

const pieData = [
  { name: "Carnes", value: 35 }, { name: "Graos", value: 25 },
  { name: "Hortifruti", value: 20 }, { name: "Laticinios", value: 12 }, { name: "Outros", value: 8 },
]
const COLORS = ["#ef4444", "#f97316", "#eab308", "#22c55e", "#3b82f6"]
const months = ["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"]

export default function Dashboard() {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get("/dashboard").then((r) => setData(r.data)).catch(() => {}).finally(() => setLoading(false))
  }, [])

  const lowStockCols: ColumnDef<any>[] = [
    { accessorKey: "name", header: "Produto" },
    { accessorKey: "currentStock", header: "Estoque", cell: ({ row }) => formatNumber(Number(row.original.currentStock)) },
    { accessorKey: "minimumStock", header: "Minimo", cell: ({ row }) => formatNumber(Number(row.original.minimumStock)) },
    { id: "status", header: "Status", cell: ({ row }) => {
      const c = Number(row.original.currentStock); const m = Number(row.original.minimumStock)
      return <Badge className={c <= 0 ? "bg-red-500" : c <= m ? "bg-yellow-500" : "bg-green-500"}>{c <= 0 ? "Critico" : c <= m ? "Baixo" : "OK"}</Badge>
    }},
  ]

  const cmvData = months.map((m, i) => ({ month: m, value: 45 + Math.random() * 20 }))

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">Visao geral do estoque e operacoes</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Faturamento Estimado" value={data ? formatCurrency(data.faturamentoEstimado || 0) : "---"} icon="💰" color="success" loading={loading} />
        <StatCard title="CMV Atual" value={data ? `${data.cmvAtual || 0}%` : "---"} icon="📉" color={data?.cmvAtual > 65 ? "destructive" : "success"} loading={loading} />
        <StatCard title="Estoque Baixo" value={data ? String(data.produtosEstoqueBaixo || 0) : "---"} icon="⚠️" color="amber" loading={loading} />
        <StatCard title="Desperdicio Mes" value={data ? formatNumber(data.desperdicioMes || 0) : "---"} icon="🗑️" color="destructive" loading={loading} />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Evolucao CMV (%)</CardTitle></CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={cmvData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis domain={[0, 100]} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="value" stroke="#ef4444" strokeWidth={2} name="CMV %" />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Distribuicao de Categorias</CardTitle></CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" outerRadius={80} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} dataKey="value">
                  {pieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
      <Card>
        <CardHeader><CardTitle>Acoes Rapidas</CardTitle></CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-4">
            <div className="bg-primary/10 rounded-lg p-4 text-center cursor-pointer hover:bg-primary/20"><span className="text-2xl">📥</span><p className="text-sm mt-1">Nova Entrada</p></div>
            <div className="bg-secondary/10 rounded-lg p-4 text-center cursor-pointer hover:bg-secondary/20"><span className="text-2xl">🍽️</span><p className="text-sm mt-1">Nova Producao</p></div>
            <div className="bg-amber/10 rounded-lg p-4 text-center cursor-pointer hover:bg-amber/20"><span className="text-2xl">📋</span><p className="text-sm mt-1">Inventario</p></div>
            <div className="bg-green-500/10 rounded-lg p-4 text-center cursor-pointer hover:bg-green-500/20"><span className="text-2xl">📊</span><p className="text-sm mt-1">Relatorios</p></div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
