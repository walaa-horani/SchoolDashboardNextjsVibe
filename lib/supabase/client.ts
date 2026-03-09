// ============================================================
// lib/supabase/client.ts
// Browser-side Supabase client (safe for React components /
// Client Components). Uses createBrowserClient from @supabase/ssr
// which automatically handles cookie-based auth sessions.
//
// Usage:
//   import { createClient } from '@/lib/supabase/client'
//   const supabase = createClient()
// ============================================================

import { createBrowserClient } from '@supabase/ssr'
import type { Database } from './types'

export function createClient() {
    return createBrowserClient<Database>(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    )
}
