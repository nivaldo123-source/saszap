"use client"

import { useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  LogOut,
  Plus,
  Edit2,
  Trash2,
  FolderOpen,
  AlertCircle,
  Database,
  TrendingUp,
  DollarSign,
  Target,
  ShoppingCart,
  Activity,
  BarChart3,
} from "lucide-react"
import { useRouter } from "next/navigation"
import type { User } from "@supabase/supabase-js"

interface Project {
  id: string
  user_id: string
  name: string
  created_at: string
  updated_at: string
}

interface DailyEntry {
  billed: number
  investment: number
  leads: number
  sales: number
}

interface Props {
  user: User
  initialProjects: Project[]
  aggregatedData: DailyEntry[]
}

export function ProjectsClient({ user, initialProjects, aggregatedData }: Props) {
  const router = useRouter()
  const supabase = createClient()
  const [projects, setProjects] = useState<Project[]>(initialProjects)
  const [newProjectName, setNewProjectName] = useState("")
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingName, setEditingName] = useState("")
  const [isCreating, setIsCreating] = useState(false)
  const [tablesExist, setTablesExist] = useState(true)
  const [isInitializing, setIsInitializing] = useState(false)

  const metrics = aggregatedData.reduce(
    (acc, entry) => ({
      faturado: acc.faturado + (entry.billed || 0),
      investido: acc.investido + (entry.investment || 0),
      leads: acc.leads + (entry.leads || 0),
      vendas: acc.vendas + (entry.sales || 0),
    }),
    { faturado: 0, investido: 0, leads: 0, vendas: 0 },
  )

  const lucro = metrics.faturado - metrics.investido
  const roi = metrics.investido > 0 ? metrics.faturado / metrics.investido : 0
  const txConversao = metrics.leads > 0 ? (metrics.vendas / metrics.leads) * 100 : 0
  const ticketMedio = metrics.vendas > 0 ? metrics.faturado / metrics.vendas : 0

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push("/auth/login")
  }

  const createProject = async () => {
    if (!newProjectName.trim()) return

    setIsCreating(true)
    try {
      const { data, error } = await supabase
        .from("projects")
        .insert({ user_id: user.id, name: newProjectName.trim() })
        .select()
        .single()

      if (error) {
        if (error.message.includes("Could not find the table")) {
          setTablesExist(false)
          alert("As tabelas não existem. Por favor, execute o script SQL primeiro!")
        } else {
          console.error("Error creating project:", error)
          alert("Erro ao criar projeto")
        }
        return
      }

      if (data) {
        setProjects([...projects, data])
        setNewProjectName("")
      }
    } catch (error) {
      console.error("Error:", error)
      alert("Erro ao criar projeto")
    } finally {
      setIsCreating(false)
    }
  }

  const updateProject = async (id: string, name: string) => {
    if (!name.trim()) return

    try {
      const { error } = await supabase.from("projects").update({ name: name.trim() }).eq("id", id)

      if (error) {
        console.error("Error updating project:", error)
        alert("Erro ao atualizar projeto")
        return
      }

      setProjects(projects.map((p) => (p.id === id ? { ...p, name: name.trim() } : p)))
      setEditingId(null)
      setEditingName("")
    } catch (error) {
      console.error("Error:", error)
      alert("Erro ao atualizar projeto")
    }
  }

  const deleteProject = async (id: string) => {
    if (!confirm("Tem certeza que deseja excluir este projeto? Todos os dados serão perdidos.")) return

    try {
      const { error } = await supabase.from("projects").delete().eq("id", id)

      if (error) {
        console.error("Error deleting project:", error)
        alert("Erro ao excluir projeto")
        return
      }

      setProjects(projects.filter((p) => p.id !== id))
    } catch (error) {
      console.error("Error:", error)
      alert("Erro ao excluir projeto")
    }
  }

  const openProject = (id: string) => {
    router.push(`/dashboard/${id}`)
  }

  const initializeDatabase = async () => {
    setIsInitializing(true)

    try {
      const response = await fetch("/api/init-db", {
        method: "POST",
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to initialize database")
      }

      alert("Banco de dados inicializado! Execute também o script 002_add_projects_table.sql")
      window.location.reload()
    } catch (error: any) {
      console.error("Error initializing database:", error)
      alert("Erro ao inicializar: " + error.message)
    } finally {
      setIsInitializing(false)
    }
  }

  return (
    <div className="min-h-screen bg-black p-4 md:p-8">
      <div className="relative max-w-7xl mx-auto space-y-8">
        <div className="flex items-center justify-between flex-wrap gap-4 pb-6 border-b border-zinc-800/50">
          <div>
            <h1 className="text-4xl font-light tracking-tight text-zinc-100 mb-1">Dashboard</h1>
            <p className="text-sm text-zinc-500">Visão geral de todos os seus projetos</p>
          </div>
          <Button
            variant="outline"
            onClick={handleLogout}
            className="border-zinc-800 bg-zinc-900/80 hover:bg-zinc-800/80 text-zinc-300 hover:text-zinc-100 transition-colors"
          >
            <LogOut className="w-4 h-4 mr-2" />
            Sair
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* ROI Card */}
          <Card className="bg-zinc-900/50 border-zinc-800/50 hover:border-zinc-700/50 transition-all duration-300">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between mb-4">
                <div className="p-2.5 rounded-lg bg-zinc-800/50">
                  <TrendingUp className="w-5 h-5 text-zinc-500" />
                </div>
                <div className="text-right">
                  <p className="text-xs text-zinc-500 font-normal tracking-wide uppercase mb-2">ROI Total</p>
                  <p className="text-4xl font-normal tracking-tight text-zinc-100">{roi.toFixed(2)}x</p>
                </div>
              </div>
              <div className="h-1.5 bg-zinc-800/50 rounded-full overflow-hidden">
                <div
                  className="h-full bg-zinc-600 rounded-full transition-all duration-700 ease-out"
                  style={{ width: `${Math.min(roi * 20, 100)}%` }}
                />
              </div>
            </CardContent>
          </Card>

          {/* Faturamento Card */}
          <Card className="bg-zinc-900/50 border-zinc-800/50 hover:border-zinc-700/50 transition-all duration-300">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between mb-4">
                <div className="p-2.5 rounded-lg bg-zinc-800/50">
                  <DollarSign className="w-5 h-5 text-zinc-500" />
                </div>
                <div className="text-right">
                  <p className="text-xs text-zinc-500 font-normal tracking-wide uppercase mb-2">Faturamento</p>
                  <p className="text-3xl font-normal tracking-tight text-zinc-100">
                    {metrics.faturado.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                  </p>
                </div>
              </div>
              <p className="text-xs text-zinc-600 font-normal">
                Investido: {metrics.investido.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
              </p>
            </CardContent>
          </Card>

          {/* Lucro Card - Verde */}
          <Card className="bg-zinc-900/50 border-zinc-800/50 hover:border-zinc-700/50 transition-all duration-300">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between mb-4">
                <div className="p-2.5 rounded-lg bg-zinc-800/50">
                  <BarChart3 className="w-5 h-5 text-zinc-500" />
                </div>
                <div className="text-right">
                  <p className="text-xs text-zinc-500 font-normal tracking-wide uppercase mb-2">Lucro</p>
                  <p
                    className={`text-3xl font-normal tracking-tight ${lucro >= 0 ? "text-emerald-500" : "text-red-500"}`}
                  >
                    {lucro.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                  </p>
                </div>
              </div>
              <p className="text-xs text-zinc-600 font-normal">
                Margem: {metrics.faturado > 0 ? ((lucro / metrics.faturado) * 100).toFixed(1) : 0}%
              </p>
            </CardContent>
          </Card>

          {/* Vendas Card */}
          <Card className="bg-zinc-900/50 border-zinc-800/50 hover:border-zinc-700/50 transition-all duration-300">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between mb-4">
                <div className="p-2.5 rounded-lg bg-zinc-800/50">
                  <ShoppingCart className="w-5 h-5 text-zinc-500" />
                </div>
                <div className="text-right">
                  <p className="text-xs text-zinc-500 font-normal tracking-wide uppercase mb-2">Vendas</p>
                  <p className="text-4xl font-normal tracking-tight text-zinc-100">{metrics.vendas}</p>
                </div>
              </div>
              <p className="text-xs text-zinc-600 font-normal">
                Ticket Médio: {ticketMedio.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="bg-zinc-900/40 border-zinc-800/30 hover:border-zinc-700/50 transition-all duration-300">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-zinc-500 font-normal tracking-wide uppercase mb-2">Total de Leads</p>
                  <p className="text-3xl font-normal tracking-tight text-zinc-100">{metrics.leads}</p>
                </div>
                <div className="p-2.5 rounded-lg bg-zinc-800/30">
                  <Target className="w-6 h-6 text-zinc-500" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-zinc-900/40 border-zinc-800/30 hover:border-zinc-700/50 transition-all duration-300">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-zinc-500 font-normal tracking-wide uppercase mb-2">Taxa de Conversão</p>
                  <p className="text-3xl font-normal tracking-tight text-zinc-100">{txConversao.toFixed(1)}%</p>
                </div>
                <div className="p-2.5 rounded-lg bg-zinc-800/30">
                  <Activity className="w-6 h-6 text-zinc-500" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-zinc-900/40 border-zinc-800/30 hover:border-zinc-700/50 transition-all duration-300">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-zinc-500 font-normal tracking-wide uppercase mb-2">Projetos Ativos</p>
                  <p className="text-3xl font-normal tracking-tight text-zinc-100">{projects.length}</p>
                </div>
                <div className="p-2.5 rounded-lg bg-zinc-800/30">
                  <BarChart3 className="w-6 h-6 text-zinc-500" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {!tablesExist && (
          <Card className="border-red-900/30 bg-red-950/20">
            <CardContent className="pt-6">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <h3 className="font-medium text-red-400 mb-2">Tabelas Não Configuradas</h3>
                  <p className="text-sm text-zinc-400 mb-4">
                    Execute os scripts SQL 001_create_tables.sql e 002_add_projects_table.sql
                  </p>
                  <Button
                    onClick={initializeDatabase}
                    disabled={isInitializing}
                    className="bg-red-600/90 hover:bg-red-600 text-white"
                  >
                    <Database className="w-4 h-4 mr-2" />
                    {isInitializing ? "Inicializando..." : "Inicializar Banco"}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="space-y-6 pt-8">
          <h2 className="text-2xl font-light tracking-tight text-zinc-200">Seus Projetos</h2>

          <Card className="bg-zinc-900/60 border-zinc-800/30">
            <CardHeader>
              <CardTitle className="text-lg font-normal text-zinc-200">Criar Novo Projeto</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex gap-2">
                <Input
                  placeholder="Nome do projeto (ex: Oferta 1, Campanha Verão, etc.)"
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && createProject()}
                  className="flex-1 bg-zinc-800/50 border-zinc-700/50 text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-600"
                />
                <Button
                  onClick={createProject}
                  disabled={isCreating || !newProjectName.trim()}
                  className="bg-zinc-700 hover:bg-zinc-600 text-zinc-100"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Criar
                </Button>
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {projects.map((project) => (
              <Card
                key={project.id}
                className="bg-zinc-900/60 border-zinc-800/30 hover:border-zinc-700/50 hover:elegant-shadow-sm transition-all duration-300 group"
              >
                <CardContent className="pt-6">
                  {editingId === project.id ? (
                    <div className="space-y-3">
                      <Input
                        value={editingName}
                        onChange={(e) => setEditingName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") updateProject(project.id, editingName)
                          if (e.key === "Escape") {
                            setEditingId(null)
                            setEditingName("")
                          }
                        }}
                        className="bg-zinc-800/50 border-zinc-700/50 text-zinc-100"
                        autoFocus
                      />
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          onClick={() => updateProject(project.id, editingName)}
                          className="flex-1 bg-zinc-700 hover:bg-zinc-600"
                        >
                          Salvar
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setEditingId(null)
                            setEditingName("")
                          }}
                          className="flex-1 border-zinc-700/50 bg-zinc-800/50 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200"
                        >
                          Cancelar
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <h3 className="font-normal text-base text-zinc-200 truncate group-hover:text-zinc-100 transition-colors">
                        {project.name}
                      </h3>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          onClick={() => openProject(project.id)}
                          className="flex-1 bg-zinc-700 hover:bg-zinc-600 text-zinc-100"
                        >
                          <FolderOpen className="w-4 h-4 mr-2" />
                          Abrir
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setEditingId(project.id)
                            setEditingName(project.name)
                          }}
                          className="border-zinc-700/50 bg-zinc-800/50 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200"
                        >
                          <Edit2 className="w-4 h-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => deleteProject(project.id)}
                          className="border-zinc-700/50 bg-zinc-800/50 hover:bg-zinc-800 hover:border-red-900/50 text-zinc-400 hover:text-red-400"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>

          {projects.length === 0 && tablesExist && (
            <Card className="border-dashed border-zinc-800/50 bg-zinc-900/30">
              <CardContent className="pt-6 text-center text-zinc-600">
                <p className="text-sm">Nenhum projeto criado ainda. Crie seu primeiro projeto acima!</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
