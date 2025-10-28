import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { ProjectsClient } from "@/components/projects-client"

export default async function ProjectsPage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/auth/login")
  }

  const { data: projects } = await supabase
    .from("projects")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: true })

  const { data: allEntries } = await supabase
    .from("daily_entries")
    .select("billed, investment, leads, sales")
    .eq("user_id", user.id)

  return <ProjectsClient user={user} initialProjects={projects || []} aggregatedData={allEntries || []} />
}
