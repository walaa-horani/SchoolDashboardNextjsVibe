// ============================================================
// middleware.ts  (root of the Next.js project)
// Runs on every request BEFORE it reaches a route handler.
//
// Responsibilities:
//   1. Refresh the Supabase auth session (keep JWT alive)
//   2. Redirect unauthenticated users to /login
//   3. Enforce role-based route access:
//        /dashboard/admin/*    → admin only
//        /dashboard/teacher/*  → teacher only
//        /dashboard/student/*  → student only
//   4. Redirect authenticated users away from /login & /register
// ============================================================

import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import type { Database } from '@/lib/supabase/types'

export async function middleware(request: NextRequest) {
    const { pathname } = request.nextUrl
    let response = NextResponse.next({ request })

    // ── 1. Create a Supabase client that can read/write cookies ──
    const supabase = createServerClient<Database>(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
            cookies: {
                getAll() {
                    return request.cookies.getAll()
                },
                setAll(cookiesToSet) {
                    cookiesToSet.forEach(({ name, value }) =>
                        request.cookies.set(name, value)
                    )
                    response = NextResponse.next({ request })
                    cookiesToSet.forEach(({ name, value, options }) =>
                        response.cookies.set(name, value, options)
                    )
                },
            },
        }
    )

    // ── 2. Refresh the session (also validates the JWT) ──
    const {
        data: { user },
    } = await supabase.auth.getUser()

    // ── 3. Public routes — no auth required ──
    const PUBLIC_ROUTES = [
        '/login',
        '/register',
        '/forgot-password',
        '/reset-password',
    ]
    const isPublicRoute = PUBLIC_ROUTES.some((r) => pathname.startsWith(r))

    // ── 4. Unauthenticated users trying to access protected routes ──
    if (!user && !isPublicRoute) {
        const loginUrl = new URL('/login', request.url)
        loginUrl.searchParams.set('redirectTo', pathname)
        return NextResponse.redirect(loginUrl)
    }

    // ── 5. Authenticated users trying to access auth pages ──
    if (user && isPublicRoute) {
        return NextResponse.redirect(new URL('/dashboard', request.url))
    }

    // ── 6. Role-based dashboard protection ──
    if (user && pathname.startsWith('/dashboard')) {
        // Fetch the user's role from profiles (RLS-safe single-column query)
        const { data: profile } = await supabase
            .from('profiles')
            .select('role')
            .eq('id', user.id)
            .single()

        const role = profile?.role

        // If we can't determine role, send them to login
        if (!role) {
            return NextResponse.redirect(new URL('/login', request.url))
        }

        const ROLE_PREFIX: Record<string, string> = {
            admin: '/dashboard/admin',
            teacher: '/dashboard/teacher',
            student: '/dashboard/student',
        }

        const allowedPrefix = ROLE_PREFIX[role]

        // /dashboard → redirect to the role-specific root
        if (pathname === '/dashboard' || pathname === '/dashboard/') {
            return NextResponse.redirect(new URL(allowedPrefix, request.url))
        }

        // Block access to any dashboard sub-path that doesn't match the user's role
        const isDashboardSubpath =
            pathname.startsWith('/dashboard/admin') ||
            pathname.startsWith('/dashboard/teacher') ||
            pathname.startsWith('/dashboard/student')

        if (isDashboardSubpath && !pathname.startsWith(allowedPrefix)) {
            // Redirect intruders to their correct dashboard
            return NextResponse.redirect(new URL(allowedPrefix, request.url))
        }
    }

    return response
}

// ── Matcher: run middleware on all routes except static files ──
export const config = {
    matcher: [
        '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
    ],
}
