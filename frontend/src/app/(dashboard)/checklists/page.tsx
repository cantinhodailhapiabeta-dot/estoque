"use client"
import { useState, useEffect } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { toast } from "sonner"
import { CheckCircle, Plus } from "lucide-react"
import api from "@/lib/api"
import { formatDate, translateRole } from "@/lib/utils"

const types = ["OPENING", "PRE_PEAK", "CLOSING", "CLEANING"]
const typeLabels: Record<string, string> = { OPENING: "Abertura", PRE_PEAK: "Pre-Pico", CLOSING: "Fechamento", CLEANING: "Limpeza" }

export default function ChecklistsPage() {
  const [activeTab, setActiveTab] = useState("OPENING")
  const [checklist, setChecklist] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [newItem, setNewItem] = useState("")

  useEffect(() => {
    setLoading(true)
    api.get("/checklists/today", { params: { type: activeTab } })
      .then((r) => setChecklist(r.data))
      .catch(() => toast.error("Erro ao carregar"))
      .finally(() => setLoading(false))
  }, [activeTab])

  const toggleItem = async (itemId: string) => {
    try {
      await api.post(`/checklists/${checklist.id}/item/${itemId}/complete`)
      const r = await api.get("/checklists/today", { params: { type: activeTab } })
      setChecklist(r.data)
    } catch { toast.error("Erro") }
  }

  const completeAll = async () => {
    try { await api.post(`/checklists/${checklist.id}/complete`); const r = await api.get("/checklists/today", { params: { type: activeTab } }); setChecklist(r.data); toast.success("Checklist concluido") }
    catch { toast.error("Erro") }
  }

  const addItem = async () => {
    if (!newItem.trim()) return
    try { await api.post(`/checklists/${checklist.id}/add-item`, { description: newItem }); setNewItem(""); const r = await api.get("/checklists/today", { params: { type: activeTab } }); setChecklist(r.data) }
    catch { toast.error("Erro") }
  }

  const completed = checklist?.items?.filter((i: any) => i.isCompleted).length || 0
  const total = checklist?.items?.length || 0
  const progress = total > 0 ? Math.round((completed / total) * 100) : 0

  return (
    <div className="space-y-6">
      <div><h1 className="text-3xl font-bold">Checklists</h1><p className="text-muted-foreground">Checklists diarios de operacao</p></div>
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid grid-cols-4">
          {types.map((t) => <TabsTrigger key={t} value={t}>{typeLabels[t]}</TabsTrigger>)}
        </TabsList>
        {types.map((t) => (
          <TabsContent key={t} value={t}>
            {loading ? (
              <div className="space-y-4"><div className="h-4 bg-muted animate-pulse rounded w-48" />{Array.from({length: 5}).map((_, i) => <div key={i} className="h-12 bg-muted/50 animate-pulse rounded" />)}</div>
            ) : checklist ? (
              <div className="space-y-4">
                <Card>
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">{typeLabels[t]} - {formatDate(checklist.date)}</CardTitle>
                      <Badge className={checklist.status === "COMPLETED" ? "bg-green-500" : "bg-blue-500"}>{checklist.status === "COMPLETED" ? "Concluido" : "Em andamento"}</Badge>
                    </div>
                    <Progress value={progress} className="h-2 mt-2" />
                    <p className="text-sm text-muted-foreground">{completed} de {total} itens ({progress}%)</p>
                  </CardHeader>
                </Card>
                <div className="space-y-2">
                  {checklist.items?.map((item: any) => (
                    <div key={item.id} className="flex items-center gap-3 p-3 border rounded-lg hover:bg-muted/50">
                      <Checkbox checked={item.isCompleted} onCheckedChange={() => toggleItem(item.id)} disabled={item.isCompleted} />
                      <span className={`flex-1 ${item.isCompleted ? "line-through text-muted-foreground" : ""}`}>{item.description}</span>
                      {item.isCompleted && <CheckCircle className="h-4 w-4 text-green-500" />}
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <Input placeholder="Novo item..." value={newItem} onChange={(e) => setNewItem(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addItem()} />
                  <Button variant="outline" onClick={addItem}><Plus className="h-4 w-4 mr-1" />Adicionar</Button>
                </div>
                {checklist.status !== "COMPLETED" && (
                  <Button className="w-full bg-green-600 hover:bg-green-700" onClick={completeAll}><CheckCircle className="mr-2 h-4 w-4" />Concluir Checklist</Button>
                )}
              </div>
            ) : <p className="text-muted-foreground">Nenhum checklist encontrado</p>}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  )
}
