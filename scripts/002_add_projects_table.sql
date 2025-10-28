-- Create projects table to store different offers/campaigns
CREATE TABLE IF NOT EXISTS public.projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add project_id to daily_entries
ALTER TABLE public.daily_entries 
ADD COLUMN IF NOT EXISTS project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE;

-- Add project_id to monthly_summary
ALTER TABLE public.monthly_summary 
ADD COLUMN IF NOT EXISTS project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE;

-- Update unique constraints to include project_id
ALTER TABLE public.daily_entries DROP CONSTRAINT IF EXISTS daily_entries_user_id_entry_date_key;
ALTER TABLE public.daily_entries DROP CONSTRAINT IF EXISTS daily_entries_user_project_date_key;
ALTER TABLE public.daily_entries ADD CONSTRAINT daily_entries_user_project_date_key 
  UNIQUE(user_id, project_id, entry_date);

ALTER TABLE public.monthly_summary DROP CONSTRAINT IF EXISTS monthly_summary_user_id_month_year_key;
ALTER TABLE public.monthly_summary DROP CONSTRAINT IF EXISTS monthly_summary_user_project_month_year_key;
ALTER TABLE public.monthly_summary ADD CONSTRAINT monthly_summary_user_project_month_year_key 
  UNIQUE(user_id, project_id, month, year);

-- Enable Row Level Security for projects
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;

-- Drop existing policies before creating new ones
DROP POLICY IF EXISTS "Users can view their own projects" ON public.projects;
DROP POLICY IF EXISTS "Users can insert their own projects" ON public.projects;
DROP POLICY IF EXISTS "Users can update their own projects" ON public.projects;
DROP POLICY IF EXISTS "Users can delete their own projects" ON public.projects;

-- Create RLS policies for projects
CREATE POLICY "Users can view their own projects"
  ON public.projects FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own projects"
  ON public.projects FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own projects"
  ON public.projects FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own projects"
  ON public.projects FOR DELETE
  USING (auth.uid() = user_id);

-- Drop existing trigger before creating new one
DROP TRIGGER IF EXISTS update_projects_updated_at ON public.projects;

-- Create trigger for projects updated_at
CREATE TRIGGER update_projects_updated_at
  BEFORE UPDATE ON public.projects
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
