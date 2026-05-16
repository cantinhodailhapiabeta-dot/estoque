"use client"
import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from "recharts"
import api from "@/lib/api"
import { formatCurrency, formatNumber } from "@/lib/utils"

const COLORS = ["#ef4444", "#f97316", "#eab308", "#22c55e", "#3b82f6", "#8b5cf6"]

export default function ReportsPage() {
  const [period, setPeriod] = useState("month")
  const [cmv, setCmv] = useState<any>(null)
  const [waste, setWaste] = useState<any>(null)
  const [stock, setStock] = useState<any>(null)
  const [profit, setProfit] = useState<any>(null)

  const dates = { month: { start: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split("T")[0], end: new Date().toISOString().split("T")[0] } }

  useEffect(() => {
    const d = dates[period as keyof typeof dates] || dates.month
    api.get("/reports/cmv", { params: d }).then((r) => setCmv(r.data)).catch(() => {})
    api.get("/reports/waste", { params: d }).then((r) => setWaste(r.data)).catch(() => {})
    api.get("/reports/stock").then((r) => setStock(r.data)).catch(() => {})
    api.get("/reports/profit", { params: d }).then((r) => setProfit(r.data)).catch(() => {})
  }, [period])

  const cmvData = [{ month: "Atual", value: cmv?.cmvPercent || 0 }]
  const wasteData = waste?.byReason?.map((w: any) => ({ name: w.reason, value: w.totalQuantity })) || []
  const profitData = [{ name: "Receita", value: profit?.revenue || 0 }, { name: "Custo", value: profit?.cost || 0 }]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div><h1 className="text-3xl font-bold">Relatorios</h1><p className="text-muted-foreground">Analise de custos e desempenho</p></div>
        <Select value={period} onValueChange={setPeriod}>
          <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="month">Este Mes</SelectItem>
            <SelectItem value="quarter">Este Trimestre</SelectItem>
            <SelectItem value="year">Este Ano</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <Tabs defaultValue="cmv">
        <TabsList>
          <TabsTrigger value="cmv">CMV</TabsTrigger>
          <TabsTrigger value="waste">Desperdicio</TabsTrigger>
          <TabsTrigger value="stock">Estoque</TabsTrigger>
          <TabsTrigger value="profit">Lucro</TabsTrigger>
        </TabsList>
        <TabsContent value="cmv" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-3">
            <Card><CardHeader className="pb-2"><CardTitle className="text-sm">CMV %</CardTitle></CardHeader>
              <CardContent><div className="text-3xl font-bold">{cmv?.cmvPercent?.toFixed(1) || 0}%</div></CardContent></Card>
            <Card><CardHeader className="pb-2"><CardTitle className="text-sm">Receita</CardTitle></CardHeader>
              <CardContent><div className="text-3xl font-bold text-green-500">{formatCurrency(cmv?.totalRevenue || 0)}</div></CardContent></Card>
            <Card><CardHeader className="pb-2"><CardTitle className="text-sm">Custo</CardTitle></CardHeader>
              <CardContent><div className="text-3xl font-bold text-red-500">{formatCurrency(cmv?.totalCost || 0)}</div></CardContent></Card>
          </div>
          <Card><CardHeader><CardTitle>CMV Percentual</CardTitle></CardHeader>
            <CardContent className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={[{ mes: "Atual", cmv: cmv?.cmvPercent || 0, meta: 65 }]}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="mes" /><YAxis domain={[0, 100]} />
                  <Tooltip /><Legend />
                  <Bar dataKey="cmv" fill="#ef4444" name="CMV %" />
                  <Bar dataKey="meta" fill="#22c55e" name="Meta (65%)" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent></Card>
        </TabsContent>
        <TabsContent value="waste" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card><CardHeader className="pb-2"><CardTitle className="text-sm">Total Perdas</CardTitle></CardHeader>
              <CardContent><div className="text-3xl font-bold text-destructive">{formatNumber(waste?.totalLosses || 0)}</div></CardContent></Card>
            <Card><CardHeader className="pb-2"><CardTitle className="text-sm">Por Motivo</CardTitle></CardHeader>
              <CardContent><div className="space-y-2">{(waste?.byReason || []).map((w: any) => (
                <div key={w.reason} className="flex items-center justify-between text-sm"><span>{w.reason}</span><span className="font-bold">{formatNumber(w.totalQuantity)}</span></div>
              ))}</div></CardContent></Card>
          </div>
          <Card><CardHeader><CardTitle>Desperdicio por Motivo</CardTitle></CardHeader>
            <CardContent className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={wasteData} cx="50%" cy="50%" outerRadius={80} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} dataKey="value">
                    {wasteData.map((_: any, i: number) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </CardContent></Card>
        </TabsContent>
        <TabsContent value="stock" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-4">
            <Card><CardHeader className="pb-2"><CardTitle className="text-sm">Total Produtos</CardTitle></CardHeader>
              <CardContent><div className="text-2xl font-bold">{stock?.totalProducts || 0}</div></CardContent></Card>
            <Card><CardHeader className="pb-2"><CardTitle className="text-sm">Valor Estoque</CardTitle></CardHeader>
              <CardContent><div className="text-2xl font-bold">{formatCurrency(stock?.totalValue || 0)}</div></CardContent></Card>
            <Card><CardHeader className="pb-2"><CardTitle className="text-sm">Estoque Baixo</CardTitle></CardHeader>
              <CardContent><div className="text-2xl font-bold text-yellow-500">{stock?.lowStock || 0}</div></CardContent></Card>
            <Card><CardHeader className="pb-2"><CardTitle className="text-sm">Critico</CardTitle></CardHeader>
              <CardContent><div className="text-2xl font-bold text-red-500">{stock?.criticalStock || 0}</div></CardContent></Card>
          </div>
        </TabsContent>
        <TabsContent value="profit" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-3">
            <Card><CardHeader className="pb-2"><CardTitle className="text-sm">Receita</CardTitle></CardHeader>
              <CardContent><div className="text-3xl font-bold text-green-500">{formatCurrency(profit?.revenue || 0)}</div></CardContent></Card>
            <Card><CardHeader className="pb-2"><CardTitle className="text-sm">Custo</CardTitle></CardHeader>
              <CardContent><div className="text-3xl font-bold text-red-500">{formatCurrency(profit?.cost || 0)}</div></CardContent></Card>
            <Card><CardHeader className="pb-2"><CardTitle className="text-sm">Lucro Liquido</CardTitle></CardHeader>
              <CardContent><div className="text-3xl font-bold">{formatCurrency(profit?.profit || 0)}</div></CardContent></Card>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <Card><CardHeader><CardTitle>Receita vs Custo</CardTitle></CardHeader>
              <CardContent className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={profitData}>
                    <CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis />
                    <Tooltip /><Legend />
                    <Bar dataKey="value" fill="#22c55e" name="Valor" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent></Card>
            <Card><CardHeader><CardTitle>Margem de Lucro</CardTitle></CardHeader>
              <CardContent>
                <div className="text-center">
                  <div className="text-5xl font-bold">{profit?.marginPercent?.toFixed(1) || 0}%</div>
                  <p className="text-muted-foreground mt-2">Margem sobre receita</p>
                </div>
              </CardContent></Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
