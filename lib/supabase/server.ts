// ============================================================
// lib/supabase/server.ts
// Server-side Supabase client for use in:
//   - Server Components (async components)
//   - Route Handlers (app/api/*)
//   - Server Actions ('use server')
//
// Uses createServerClient from @supabase/ssr which reads/writes
// cookies via Next.js cookies() from 'next/headers'.
//
// Usage:
//   import { createClient } from '@/lib/supabase/server'
//   const supabase = await createClient()
// ============================================================

import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import type { Database } from './types'

export async function createClient() {
    const cookieStore = await cookies()

    return createServerClient<Database>(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
            cookies: {
                getAll() {
                    return cookieStore.getAll()
                },
                setAll(cookiesToSet) {
                    try {
                        cookiesToSet.forEach(({ name, value, options }) => {
                            cookieStore.set(name, value, options)
                        })
                    } catch {
                        // setAll called from a Server Component — cookies cannot be mutated
                        // here. The middleware is responsible for refreshing the session.
                    }
                },
            },
        }
    )
}
