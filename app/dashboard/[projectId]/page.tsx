import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { DashboardClient } from "@/components/dashboard-client"

export default async function DashboardPage({ params }: { params: { projectId: string } }) {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/auth/login")
  }

  // Verify project belongs to user
  const { data: project } = await supabase
    .from("projects")
    .select("*")
    .eq("id", params.projectId)
    .eq("user_id", user.id)
    .single()

  if (!project) {
    redirect("/projects")
  }

  // Get current month and year
  const now = new Date()
  const currentMonth = 10 // Start with October as requested
  const currentYear = 2025

  // Fetch daily entries for current month and project
  const { data: dailyEntries } = await supabase
    .from("daily_entries")
    .select("*")
    .eq("user_id", user.id)
    .eq("project_id", params.projectId)
    .gte("entry_date", `${currentYear}-${String(currentMonth).padStart(2, "0")}-01`)
    .lte("entry_date", `${currentYear}-${String(currentMonth).padStart(2, "0")}-31`)
    .order("entry_date", { ascending: true })

  // Fetch monthly summary
  const { data: monthlySummary } = await supabase
    .from("monthly_summary")
    .select("*")
    .eq("user_id", user.id)
    .eq("project_id", params.projectId)
    .eq("month", currentMonth)
    .eq("year", currentYear)
    .single()

  return (
    <DashboardClient
      user={user}
      projectId={params.projectId}
      projectName={project.name}
      initialEntries={dailyEntries || []}
      initialSummary={monthlySummary}
    />
  )
}
