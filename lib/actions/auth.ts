'use server'
// ============================================================
// lib/actions/auth.ts
// Server Actions for Authentication
// ============================================================

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import type { UserRole } from '@/lib/supabase/types'

export async function signUp(formData: FormData) {
    const email = formData.get('email') as string
    const password = formData.get('password') as string
    const fullName = formData.get('fullName') as string
    const role = (formData.get('role') as UserRole) || 'student'

    const supabase = await createClient()

    // The handle_new_user database trigger will automatically create
    // the profile row using this metadata.
    const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
            data: {
                full_name: fullName,
                role: role,
            },
            // Note: In production, configure email confirmations.
            // For testing, we often disable confirm email in Supabase settings.
        },
    })

    if (error) {
        return { error: error.message }
    }

    // Redirect to the specific dashboard based on role
    const ROLE_PREFIX: Record<string, string> = {
        admin: '/dashboard/admin',
        teacher: '/dashboard/teacher',
        student: '/dashboard/student',
    }
    
    redirect(ROLE_PREFIX[role] || '/dashboard/student')
}

export async function signIn(formData: FormData) {
    const email = formData.get('email') as string
    const password = formData.get('password') as string

    const supabase = await createClient()

    const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
    })

    if (error) {
        return { error: error.message }
    }

    const user = (await supabase.auth.getUser()).data.user
    if (!user) return { error: "User not found" }

    // Fetch the user's role to redirect to the correct dashboard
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

    redirect(ROLE_PREFIX[role] || '/dashboard/student')
}

export async function signOut() {
    const supabase = await createClient()
    await supabase.auth.signOut()

    // Clear layout cache and redirect
    revalidatePath('/', 'layout')
    redirect('/auth/signin')
}

export async function requestPasswordReset(formData: FormData) {
    const email = formData.get('email') as string
    const supabase = await createClient()

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'}/reset-password`,
    })

    if (error) {
        return { error: error.message }
    }

    return { success: true }
}

export async function updatePassword(formData: FormData) {
    const password = formData.get('password') as string
    const supabase = await createClient()

    const { error } = await supabase.auth.updateUser({ password })

    if (error) {
        return { error: error.message }
    }

    const user = (await supabase.auth.getUser()).data.user
    if (!user) return { error: "User not found" }

    // Fetch the user's role to redirect back correctly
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

    redirect(ROLE_PREFIX[role] || '/dashboard/student')
}
