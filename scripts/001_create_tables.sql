-- Create daily_entries table to store daily billing data
CREATE TABLE IF NOT EXISTS public.daily_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  entry_date DATE NOT NULL,
  day_of_week TEXT NOT NULL,
  billed DECIMAL(10, 2) DEFAULT 0,
  investment DECIMAL(10, 2) DEFAULT 0,
  profit DECIMAL(10, 2) DEFAULT 0,
  leads INTEGER DEFAULT 0,
  sales INTEGER DEFAULT 0,
  leads_per_sale DECIMAL(10, 2) DEFAULT 0,
  roi DECIMAL(10, 2) DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, entry_date)
);

-- Create monthly_summary table to store monthly aggregated data
CREATE TABLE IF NOT EXISTS public.monthly_summary (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  month INTEGER NOT NULL,
  year INTEGER NOT NULL,
  total_billed DECIMAL(10, 2) DEFAULT 0,
  total_investment DECIMAL(10, 2) DEFAULT 0,
  total_profit DECIMAL(10, 2) DEFAULT 0,
  total_leads INTEGER DEFAULT 0,
  total_sales INTEGER DEFAULT 0,
  conversion_rate DECIMAL(5, 2) DEFAULT 0,
  cost_per_lead DECIMAL(10, 2) DEFAULT 0,
  cpa DECIMAL(10, 2) DEFAULT 0,
  average_ticket DECIMAL(10, 2) DEFAULT 0,
  office_expenses DECIMAL(10, 2) DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, month, year)
);

-- Enable Row Level Security
ALTER TABLE public.daily_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.monthly_summary ENABLE ROW LEVEL SECURITY;

-- Drop existing policies before creating new ones to make script idempotent
DROP POLICY IF EXISTS "Users can view their own daily entries" ON public.daily_entries;
DROP POLICY IF EXISTS "Users can insert their own daily entries" ON public.daily_entries;
DROP POLICY IF EXISTS "Users can update their own daily entries" ON public.daily_entries;
DROP POLICY IF EXISTS "Users can delete their own daily entries" ON public.daily_entries;

DROP POLICY IF EXISTS "Users can view their own monthly summary" ON public.monthly_summary;
DROP POLICY IF EXISTS "Users can insert their own monthly summary" ON public.monthly_summary;
DROP POLICY IF EXISTS "Users can update their own monthly summary" ON public.monthly_summary;
DROP POLICY IF EXISTS "Users can delete their own monthly summary" ON public.monthly_summary;

-- Create RLS policies for daily_entries
CREATE POLICY "Users can view their own daily entries"
  ON public.daily_entries FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own daily entries"
  ON public.daily_entries FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own daily entries"
  ON public.daily_entries FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own daily entries"
  ON public.daily_entries FOR DELETE
  USING (auth.uid() = user_id);

-- Create RLS policies for monthly_summary
CREATE POLICY "Users can view their own monthly summary"
  ON public.monthly_summary FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own monthly summary"
  ON public.monthly_summary FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own monthly summary"
  ON public.monthly_summary FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own monthly summary"
  ON public.monthly_summary FOR DELETE
  USING (auth.uid() = user_id);

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Drop existing triggers before creating new ones
DROP TRIGGER IF EXISTS update_daily_entries_updated_at ON public.daily_entries;
DROP TRIGGER IF EXISTS update_monthly_summary_updated_at ON public.monthly_summary;

-- Create triggers for updated_at
CREATE TRIGGER update_daily_entries_updated_at
  BEFORE UPDATE ON public.daily_entries
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_monthly_summary_updated_at
  BEFORE UPDATE ON public.monthly_summary
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
