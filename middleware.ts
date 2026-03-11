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
        '/auth/signin',
        '/auth/signup',
        '/auth/forgot-password',
        '/auth/reset-password',
    ]
    const isPublicRoute = PUBLIC_ROUTES.some((r) => pathname.startsWith(r))

    // ── 4. Unauthenticated users trying to access protected routes ──
    if (!user && !isPublicRoute) {
        const loginUrl = new URL('/auth/signin', request.url)
        loginUrl.searchParams.set('redirectTo', pathname)
        return NextResponse.redirect(loginUrl)
    }

    // ── 5. Authenticated users trying to access auth pages ──
    if (user && isPublicRoute) {
        // Fetch role to redirect to correct dashboard
        const { data: profile } = await supabase
            .from('profiles')
            .select('role')
            .eq('id', user.id)
            .single()
        
        const role = (profile as any)?.role || 'student'
        const ROLE_PREFIX: Record<string, string> = {
            admin: '/dashboard/admin',
            teacher: '/dashboard/teacher',
            student: '/dashboard/student',
        }
        return NextResponse.redirect(new URL(ROLE_PREFIX[role] || '/dashboard/student', request.url))
    }

    // ── 6. Role-based dashboard protection ──
    if (user && pathname.startsWith('/dashboard')) {
        // Fetch the user's role from profiles
        const { data: profile } = await supabase
            .from('profiles')
            .select('role')
            .eq('id', user.id)
            .single()

        const role = (profile as any)?.role

        console.log(`[MIDDLEWARE RUN] Path: ${pathname} | User ID: ${user.id} | Found Role:`, role)

        if (!role) {
            console.log(`[MIDDLEWARE] Redirecting to signin due to missing role`)
            return NextResponse.redirect(new URL('/auth/signin', request.url))
        }

        const ROLE_PREFIX: Record<string, string> = {
            admin: '/dashboard/admin',
            teacher: '/dashboard/teacher',
            student: '/dashboard/student',
        }

        const allowedPrefix = ROLE_PREFIX[role]

        // Handle /dashboard base path
        if (pathname === '/dashboard' || pathname === '/dashboard/') {
            return NextResponse.redirect(new URL(allowedPrefix, request.url))
        }

        // Block access to any dashboard sub-path that doesn't match the user's role
        const isDashboardSubpath =
            pathname.startsWith('/dashboard/admin') ||
            pathname.startsWith('/dashboard/teacher') ||
            pathname.startsWith('/dashboard/student')

        if (isDashboardSubpath && !pathname.startsWith(allowedPrefix)) {
            // Wait, does allowedPrefix actually exist?
            if (allowedPrefix) {
                return NextResponse.redirect(new URL(allowedPrefix, request.url))
            } else {
                return NextResponse.redirect(new URL('/auth/signin', request.url))
            }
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
