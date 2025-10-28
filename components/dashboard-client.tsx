"use client"

import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { LogOut, Save, ChevronLeft, ChevronRight, TrendingUp, AlertCircle, Database, ArrowLeft } from "lucide-react"
import { useRouter } from "next/navigation"
import type { User } from "@supabase/supabase-js"

interface DailyEntry {
  id: string
  user_id: string
  project_id: string
  entry_date: string
  day_of_week: string
  billed: number
  investment: number
  profit: number
  leads: number
  sales: number
  leads_per_sale: number
  roi: number
}

interface MonthlySummary {
  id: string
  user_id: string
  project_id: string
  month: number
  year: number
  total_billed: number
  total_investment: number
  total_profit: number
  total_leads: number
  total_sales: number
  conversion_rate: number
  cost_per_lead: number
  cpa: number
  average_ticket: number
  office_expenses: number
}

interface Props {
  user: User
  projectId: string
  projectName: string
  initialEntries: DailyEntry[]
  initialSummary: MonthlySummary | null
}

const DAYS_OF_WEEK = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"]
const MONTH_NAMES = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
]

export function DashboardClient({ user, projectId, projectName, initialEntries, initialSummary }: Props) {
  const router = useRouter()
  const supabase = createClient()
  const [entries, setEntries] = useState<DailyEntry[]>(initialEntries)
  const [summary, setSummary] = useState<MonthlySummary | null>(initialSummary)
  const [currentMonth, setCurrentMonth] = useState(10) // Start with October
  const [currentYear, setCurrentYear] = useState(2025)
  const [isSaving, setIsSaving] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [tablesExist, setTablesExist] = useState(true)
  const [errorMessage, setErrorMessage] = useState("")
  const [isInitializing, setIsInitializing] = useState(false)

  useEffect(() => {
    loadMonthData()
  }, [currentMonth, currentYear])

  const loadMonthData = async () => {
    setIsLoading(true)
    setErrorMessage("")
    setTablesExist(true)

    try {
      const firstDay = new Date(currentYear, currentMonth - 1, 1).toISOString().split("T")[0]
      const lastDay = new Date(currentYear, currentMonth, 0).toISOString().split("T")[0]

      const { data: entriesData, error: entriesError } = await supabase
        .from("daily_entries")
        .select("*")
        .eq("user_id", user.id)
        .eq("project_id", projectId)
        .gte("entry_date", firstDay)
        .lte("entry_date", lastDay)
        .order("entry_date", { ascending: true })

      if (entriesError) {
        if (entriesError.message.includes("Could not find the table")) {
          setTablesExist(false)
          setErrorMessage("Execute os scripts SQL!")
          setEntries([])
          setIsLoading(false)
          return
        }
        console.error("Error loading entries:", entriesError)
        setEntries([])
      } else if (entriesData && entriesData.length > 0) {
        setEntries(entriesData)
      } else {
        await generateMonthEntries()
      }

      const { data: summaryData } = await supabase
        .from("monthly_summary")
        .select("*")
        .eq("user_id", user.id)
        .eq("project_id", projectId)
        .eq("month", currentMonth)
        .eq("year", currentYear)
        .single()

      setSummary(summaryData || null)
    } catch (error: any) {
      if (error?.message?.includes("Could not find the table")) {
        setTablesExist(false)
        setErrorMessage("Execute os scripts SQL!")
      } else {
        console.error("Error loading month data:", error)
        setErrorMessage("Erro ao carregar dados.")
      }
    } finally {
      setIsLoading(false)
    }
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push("/auth/login")
  }

  const calculateMetrics = (entry: Partial<DailyEntry>) => {
    const billed = Number(entry.billed) || 0
    const investment = Number(entry.investment) || 0
    const leads = Number(entry.leads) || 0
    const sales = Number(entry.sales) || 0

    const profit = billed - investment
    const leadsPerSale = sales > 0 ? leads / sales : 0
    const roi = investment > 0 ? billed / investment : 0

    return {
      profit: Number(profit.toFixed(2)),
      leads_per_sale: Number(leadsPerSale.toFixed(2)),
      roi: Number(roi.toFixed(2)),
    }
  }

  const updateEntry = (id: string, field: keyof DailyEntry, value: string | number) => {
    setEntries((prev) =>
      prev.map((entry) => {
        if (entry.id === id) {
          const updated = { ...entry, [field]: value }
          const metrics = calculateMetrics(updated)
          return { ...updated, ...metrics }
        }
        return entry
      }),
    )
  }

  const generateMonthEntries = async () => {
    if (!tablesExist) return

    const daysInMonth = new Date(currentYear, currentMonth, 0).getDate()
    const newEntries = []

    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(currentYear, currentMonth - 1, day)
      const dayOfWeek = DAYS_OF_WEEK[date.getDay()]
      const dateString = date.toISOString().split("T")[0]

      const exists = entries.some((e) => e.entry_date === dateString)
      if (!exists) {
        newEntries.push({
          user_id: user.id,
          project_id: projectId,
          entry_date: dateString,
          day_of_week: dayOfWeek,
          billed: 0,
          investment: 0,
          profit: 0,
          leads: 0,
          sales: 0,
          leads_per_sale: 0,
          roi: 0,
        })
      }
    }

    if (newEntries.length > 0) {
      const { data, error } = await supabase.from("daily_entries").insert(newEntries).select()

      if (error) {
        if (error.message.includes("Could not find the table")) {
          setTablesExist(false)
          setErrorMessage("Execute os scripts SQL!")
        } else {
          console.error("Error generating entries:", error.message)
        }
        return
      }

      if (data) {
        setEntries((prev) => [...prev, ...data].sort((a, b) => a.entry_date.localeCompare(b.entry_date)))
      }
    }
  }

  useEffect(() => {
    if (entries.length === 0 && !isLoading && tablesExist) {
      generateMonthEntries()
    }
  }, [entries.length, isLoading, tablesExist])

  const saveAllEntries = async () => {
    setIsSaving(true)
    try {
      for (const entry of entries) {
        const { error } = await supabase
          .from("daily_entries")
          .update({
            billed: entry.billed,
            investment: entry.investment,
            profit: entry.profit,
            leads: entry.leads,
            sales: entry.sales,
            leads_per_sale: entry.leads_per_sale,
            roi: entry.roi,
          })
          .eq("id", entry.id)

        if (error) console.error("Error updating entry:", error)
      }

      const totalBilled = entries.reduce((sum, e) => sum + Number(e.billed), 0)
      const totalInvestment = entries.reduce((sum, e) => sum + Number(e.investment), 0)
      const totalProfit = totalBilled - totalInvestment
      const totalLeads = entries.reduce((sum, e) => sum + Number(e.leads), 0)
      const totalSales = entries.reduce((sum, e) => sum + Number(e.sales), 0)
      const conversionRate = totalLeads > 0 ? (totalSales / totalLeads) * 100 : 0
      const costPerLead = totalLeads > 0 ? totalInvestment / totalLeads : 0
      const cpa = totalSales > 0 ? totalInvestment / totalSales : 0
      const averageTicket = totalSales > 0 ? totalBilled / totalSales : 0

      const summaryData = {
        user_id: user.id,
        project_id: projectId,
        month: currentMonth,
        year: currentYear,
        total_billed: Number(totalBilled.toFixed(2)),
        total_investment: Number(totalInvestment.toFixed(2)),
        total_profit: Number(totalProfit.toFixed(2)),
        total_leads: totalLeads,
        total_sales: totalSales,
        conversion_rate: Number(conversionRate.toFixed(2)),
        cost_per_lead: Number(costPerLead.toFixed(2)),
        cpa: Number(cpa.toFixed(2)),
        average_ticket: Number(averageTicket.toFixed(2)),
        office_expenses: summary?.office_expenses || 0,
      }

      if (summary) {
        await supabase.from("monthly_summary").update(summaryData).eq("id", summary.id)
      } else {
        const { data } = await supabase.from("monthly_summary").insert(summaryData).select().single()
        if (data) setSummary(data)
      }

      alert("Dados salvos com sucesso!")
    } catch (error) {
      console.error("Error saving:", error)
      alert("Erro ao salvar dados")
    } finally {
      setIsSaving(false)
    }
  }

  const updateOfficeExpenses = (value: string) => {
    if (summary) {
      setSummary({ ...summary, office_expenses: Number(value) || 0 })
    }
  }

  const changeMonth = (direction: "prev" | "next") => {
    if (direction === "prev") {
      if (currentMonth === 1) {
        setCurrentMonth(12)
        setCurrentYear(currentYear - 1)
      } else {
        setCurrentMonth(currentMonth - 1)
      }
    } else {
      if (currentMonth === 12) {
        setCurrentMonth(1)
        setCurrentYear(currentYear + 1)
      } else {
        setCurrentMonth(currentMonth + 1)
      }
    }
  }

  const initializeDatabase = async () => {
    setIsInitializing(true)
    setErrorMessage("")

    try {
      const response = await fetch("/api/init-db", { method: "POST" })
      const data = await response.json()

      if (!response.ok) throw new Error(data.error || "Failed to initialize database")

      setTablesExist(true)
      alert("Execute também o script 002_add_projects_table.sql!")
      window.location.reload()
    } catch (error: any) {
      console.error("Error initializing database:", error)
      setErrorMessage("Erro: " + error.message)
    } finally {
      setIsInitializing(false)
    }
  }

  const calculatedSummary = {
    totalBilled: entries.reduce((sum, e) => sum + Number(e.billed), 0),
    totalInvestment: entries.reduce((sum, e) => sum + Number(e.investment), 0),
    totalProfit: entries.reduce((sum, e) => sum + Number(e.billed) - Number(e.investment), 0),
    totalLeads: entries.reduce((sum, e) => sum + Number(e.leads), 0),
    totalSales: entries.reduce((sum, e) => sum + Number(e.sales), 0),
  }

  const conversionRate =
    calculatedSummary.totalLeads > 0 ? (calculatedSummary.totalSales / calculatedSummary.totalLeads) * 100 : 0
  const costPerLead =
    calculatedSummary.totalLeads > 0 ? calculatedSummary.totalInvestment / calculatedSummary.totalLeads : 0
  const cpa = calculatedSummary.totalSales > 0 ? calculatedSummary.totalInvestment / calculatedSummary.totalSales : 0
  const averageTicket =
    calculatedSummary.totalSales > 0 ? calculatedSummary.totalBilled / calculatedSummary.totalSales : 0

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8">
      <div className="max-w-[1600px] mx-auto space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-4">
            <Button variant="outline" size="icon" onClick={() => router.push("/projects")}>
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <Button variant="outline" size="icon" onClick={() => changeMonth("prev")}>
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <div>
              <h1 className="text-xl md:text-2xl font-bold text-slate-900">
                {projectName} - {MONTH_NAMES[currentMonth - 1]}/{currentYear}
              </h1>
            </div>
            <Button variant="outline" size="icon" onClick={() => changeMonth("next")}>
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
          <div className="flex gap-2">
            <Button
              onClick={saveAllEntries}
              disabled={isSaving || !tablesExist}
              className="bg-green-600 hover:bg-green-700"
            >
              <Save className="w-4 h-4 mr-2" />
              {isSaving ? "Salvando..." : "Salvar Tudo"}
            </Button>
            <Button variant="outline" onClick={handleLogout}>
              <LogOut className="w-4 h-4 mr-2" />
              Sair
            </Button>
          </div>
        </div>

        {!tablesExist && errorMessage && (
          <Card className="border-red-500 bg-red-50">
            <CardContent className="pt-6">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <h3 className="font-semibold text-red-900 mb-2">Banco de Dados Não Configurado</h3>
                  <p className="text-sm text-red-800 mb-4">
                    Execute os scripts SQL: 001_create_tables.sql e 002_add_projects_table.sql
                  </p>
                  <Button
                    onClick={initializeDatabase}
                    disabled={isInitializing}
                    className="bg-blue-600 hover:bg-blue-700 text-white"
                  >
                    <Database className="w-4 h-4 mr-2" />
                    {isInitializing ? "Criando tabelas..." : "Criar Tabelas"}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {tablesExist && (
          <div className="overflow-x-auto border-2 border-slate-300 rounded-lg shadow-lg">
            <table className="w-full border-collapse bg-white">
              <thead>
                <tr className="bg-yellow-400">
                  <th className="border border-slate-800 p-3 text-sm font-bold whitespace-nowrap text-slate-900">
                    Dia
                  </th>
                  <th className="border border-slate-800 p-3 text-sm font-bold whitespace-nowrap text-slate-900">
                    Dia da semana
                  </th>
                  <th className="border border-slate-800 p-3 text-sm font-bold whitespace-nowrap text-slate-900">
                    Faturado
                  </th>
                  <th className="border border-slate-800 p-3 text-sm font-bold whitespace-nowrap text-slate-900">
                    Inv. tráfego
                  </th>
                  <th className="border border-slate-800 p-3 text-sm font-bold whitespace-nowrap text-slate-900">
                    Lucro
                  </th>
                  <th className="border border-slate-800 p-3 text-sm font-bold whitespace-nowrap text-slate-900">
                    Leads
                  </th>
                  <th className="border border-slate-800 p-3 text-sm font-bold whitespace-nowrap text-slate-900">
                    Vendas
                  </th>
                  <th className="border border-slate-800 p-3 text-sm font-bold whitespace-nowrap text-slate-900">
                    Qnt de Lead / 1 venda
                  </th>
                  <th className="border border-slate-800 p-3 text-sm font-bold whitespace-nowrap text-slate-900">
                    ROI
                  </th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50">
                    <td className="border border-slate-400 p-2 text-sm text-center bg-green-700 text-white font-bold">
                      {new Date(entry.entry_date + "T00:00:00").toLocaleDateString("pt-BR", {
                        day: "2-digit",
                        month: "2-digit",
                        year: "2-digit",
                      })}
                    </td>
                    <td className="border border-slate-400 p-2 text-sm text-center bg-green-700 text-white font-bold uppercase">
                      {entry.day_of_week}
                    </td>
                    <td className="border border-slate-400 p-0 bg-white">
                      <Input
                        type="number"
                        step="0.01"
                        value={entry.billed || ""}
                        onChange={(e) => updateEntry(entry.id, "billed", e.target.value)}
                        className="w-full text-sm font-semibold text-slate-900 border-0 rounded-none h-10 text-center bg-white focus:bg-blue-50 focus:ring-2 focus:ring-blue-500"
                        placeholder="0.00"
                      />
                    </td>
                    <td className="border border-slate-400 p-0 bg-white">
                      <Input
                        type="number"
                        step="0.01"
                        value={entry.investment || ""}
                        onChange={(e) => updateEntry(entry.id, "investment", e.target.value)}
                        className="w-full text-sm font-semibold text-slate-900 border-0 rounded-none h-10 text-center bg-white focus:bg-blue-50 focus:ring-2 focus:ring-blue-500"
                        placeholder="0.00"
                      />
                    </td>
                    <td className="border border-slate-400 p-2 text-sm text-center font-bold bg-slate-200 text-slate-900">
                      R$ {entry.profit.toFixed(2)}
                    </td>
                    <td className="border border-slate-400 p-0 bg-white">
                      <Input
                        type="number"
                        value={entry.leads || ""}
                        onChange={(e) => updateEntry(entry.id, "leads", e.target.value)}
                        className="w-full text-sm font-semibold text-slate-900 border-0 rounded-none h-10 text-center bg-white focus:bg-blue-50 focus:ring-2 focus:ring-blue-500"
                        placeholder="0"
                      />
                    </td>
                    <td className="border border-slate-400 p-0 bg-white">
                      <Input
                        type="number"
                        value={entry.sales || ""}
                        onChange={(e) => updateEntry(entry.id, "sales", e.target.value)}
                        className="w-full text-sm font-semibold text-slate-900 border-0 rounded-none h-10 text-center bg-white focus:bg-blue-50 focus:ring-2 focus:ring-blue-500"
                        placeholder="0"
                      />
                    </td>
                    <td className="border border-slate-400 p-2 text-sm text-center font-bold bg-slate-200 text-slate-900">
                      {entry.leads_per_sale.toFixed(2)}
                    </td>
                    <td className="border border-slate-400 p-2 text-sm text-center bg-yellow-300 font-bold text-slate-900">
                      <div className="flex items-center justify-center gap-1">
                        <TrendingUp className="w-4 h-4 text-blue-600" />
                        <span className="text-base">{entry.roi.toFixed(2)}x</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tablesExist && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <Card className="bg-zinc-900/50 border-zinc-800/50">
              <CardHeader className="pb-3 bg-zinc-800/50">
                <CardTitle className="text-base font-bold text-center text-zinc-100 uppercase tracking-wide">
                  GERAL
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-6">
                <div className="grid grid-cols-3 gap-4 text-center">
                  <div>
                    <div className="text-xs text-zinc-500 mb-2 font-semibold uppercase">FATURADO</div>
                    <div className="font-bold text-lg text-blue-400">R$ {calculatedSummary.totalBilled.toFixed(2)}</div>
                  </div>
                  <div>
                    <div className="text-xs text-zinc-500 mb-2 font-semibold uppercase">INVESTIDO</div>
                    <div className="font-bold text-lg text-orange-400">
                      R$ {calculatedSummary.totalInvestment.toFixed(2)}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-zinc-500 mb-2 font-semibold uppercase">LUCRO</div>
                    <div className="font-bold text-lg text-emerald-500">
                      R$ {calculatedSummary.totalProfit.toFixed(2)}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-zinc-900/50 border-zinc-800/50">
              <CardContent className="pt-6">
                <div className="grid grid-cols-2 gap-4 text-center">
                  <div>
                    <div className="text-xs text-zinc-500 mb-2 font-semibold uppercase">LEADS</div>
                    <div className="font-bold text-lg text-yellow-400">{calculatedSummary.totalLeads}</div>
                  </div>
                  <div>
                    <div className="text-xs text-zinc-500 mb-2 font-semibold uppercase">VENDAS</div>
                    <div className="font-bold text-lg text-purple-400">{calculatedSummary.totalSales}</div>
                  </div>
                  <div>
                    <div className="text-xs text-zinc-500 mb-2 font-semibold uppercase">TX CONV</div>
                    <div className="font-bold text-lg text-cyan-400">{conversionRate.toFixed(2)}%</div>
                  </div>
                  <div>
                    <div className="text-xs text-zinc-500 mb-2 font-semibold uppercase">CUSTO/LEAD</div>
                    <div className="font-bold text-base text-pink-400">R$ {costPerLead.toFixed(2)}</div>
                  </div>
                  <div>
                    <div className="text-xs text-zinc-500 mb-2 font-semibold uppercase">CPA</div>
                    <div className="font-bold text-base text-indigo-400">R$ {cpa.toFixed(2)}</div>
                  </div>
                  <div>
                    <div className="text-xs text-zinc-500 mb-2 font-semibold uppercase">TICKET</div>
                    <div className="font-bold text-base text-emerald-400">R$ {averageTicket.toFixed(2)}</div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-zinc-900/50 border-zinc-800/50">
              <CardHeader className="pb-3 bg-zinc-800/50">
                <CardTitle className="text-base font-bold text-center text-zinc-100 uppercase tracking-wide">
                  DESP. ESCRIT.
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4">
                <Input
                  type="number"
                  step="0.01"
                  value={summary?.office_expenses || 0}
                  onChange={(e) => updateOfficeExpenses(e.target.value)}
                  className="text-center font-bold text-lg bg-zinc-800/50 border-zinc-700/50 text-zinc-100 placeholder:text-zinc-500"
                  placeholder="0.00"
                />
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  )
}
