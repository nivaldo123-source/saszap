import { createClient } from "@supabase/supabase-js"
import { NextResponse } from "next/server"

export async function POST() {
  try {
    // Use service role key for admin access
    const supabaseAdmin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })

    // Create daily_entries table
    const { error: error1 } = await supabaseAdmin.rpc("exec_sql", {
      sql: `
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

        ALTER TABLE public.daily_entries ENABLE ROW LEVEL SECURITY;

        DROP POLICY IF EXISTS "Users can view their own daily entries" ON public.daily_entries;
        CREATE POLICY "Users can view their own daily entries"
          ON public.daily_entries FOR SELECT
          USING (auth.uid() = user_id);

        DROP POLICY IF EXISTS "Users can insert their own daily entries" ON public.daily_entries;
        CREATE POLICY "Users can insert their own daily entries"
          ON public.daily_entries FOR INSERT
          WITH CHECK (auth.uid() = user_id);

        DROP POLICY IF EXISTS "Users can update their own daily entries" ON public.daily_entries;
        CREATE POLICY "Users can update their own daily entries"
          ON public.daily_entries FOR UPDATE
          USING (auth.uid() = user_id);

        DROP POLICY IF EXISTS "Users can delete their own daily entries" ON public.daily_entries;
        CREATE POLICY "Users can delete their own daily entries"
          ON public.daily_entries FOR DELETE
          USING (auth.uid() = user_id);
      `,
    })

    if (error1) {
      console.error("Error creating daily_entries:", error1)
      return NextResponse.json({ error: error1.message }, { status: 500 })
    }

    // Create monthly_summary table
    const { error: error2 } = await supabaseAdmin.rpc("exec_sql", {
      sql: `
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

        ALTER TABLE public.monthly_summary ENABLE ROW LEVEL SECURITY;

        DROP POLICY IF EXISTS "Users can view their own monthly summary" ON public.monthly_summary;
        CREATE POLICY "Users can view their own monthly summary"
          ON public.monthly_summary FOR SELECT
          USING (auth.uid() = user_id);

        DROP POLICY IF EXISTS "Users can insert their own monthly summary" ON public.monthly_summary;
        CREATE POLICY "Users can insert their own monthly summary"
          ON public.monthly_summary FOR INSERT
          WITH CHECK (auth.uid() = user_id);

        DROP POLICY IF EXISTS "Users can update their own monthly summary" ON public.monthly_summary;
        CREATE POLICY "Users can update their own monthly summary"
          ON public.monthly_summary FOR UPDATE
          USING (auth.uid() = user_id);

        DROP POLICY IF EXISTS "Users can delete their own monthly summary" ON public.monthly_summary;
        CREATE POLICY "Users can delete their own monthly summary"
          ON public.monthly_summary FOR DELETE
          USING (auth.uid() = user_id);
      `,
    })

    if (error2) {
      console.error("Error creating monthly_summary:", error2)
      return NextResponse.json({ error: error2.message }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error("Error initializing database:", error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
