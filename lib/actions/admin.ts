'use server'
// ============================================================
// lib/actions/admin.ts
// Server Actions for Admin Users
// ============================================================

import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { revalidatePath } from 'next/cache'
import type { UserRole } from '@/lib/supabase/types'

// ----------------------------------------------------------------
// Helper: Verify caller is an admin
// ----------------------------------------------------------------
async function verifyAdmin() {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) throw new Error('Unauthorized: Not logged in')

    const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single()

    if (profile?.role !== 'admin') {
        throw new Error('Forbidden: Admin access only')
    }
}

// ----------------------------------------------------------------
// 1. Assign Role (Uses admin client & RPC)
// ----------------------------------------------------------------
export async function assignUserRole(userId: string, targetRole: UserRole) {
    await verifyAdmin()
    const supabase = await createClient()

    // Use the RPC for safety, it inherently checks if caller is admin inside SQL
    const { error } = await supabase.rpc('set_user_role', {
        target_user_id: userId,
        new_role: targetRole,
    })

    if (error) return { error: error.message }
    revalidatePath('/dashboard/admin/users')
    return { success: true }
}

// ----------------------------------------------------------------
// 2. Classrooms CRUD
// ----------------------------------------------------------------
export async function createClassroom(formData: FormData) {
    await verifyAdmin()
    const name = formData.get('name') as string
    const teacherId = formData.get('teacherId') as string

    const supabase = await createClient()
    const { error } = await supabase.from('classrooms').insert({
        name,
        teacher_id: teacherId,
    })

    if (error) return { error: error.message }
    revalidatePath('/dashboard/admin/classrooms')
    return { success: true }
}

export async function deleteClassroom(classroomId: string) {
    await verifyAdmin()
    const supabase = await createClient()

    const { error } = await supabase
        .from('classrooms')
        .delete()
        .eq('id', classroomId)

    if (error) return { error: error.message }
    revalidatePath('/dashboard/admin/classrooms')
    return { success: true }
}

// ----------------------------------------------------------------
// 3. Assign Student to Classroom
// ----------------------------------------------------------------
export async function assignStudentToClass(profileId: string, classroomId: string) {
    await verifyAdmin()
    const supabase = await createClient()

    // Check if student profile exists and is indeed a student
    const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', profileId)
        .single()

    if (profile?.role !== 'student') {
        return { error: 'User is not a student' }
    }

    // Insert or Update student record
    const { error } = await supabase
        .from('students')
        .upsert(
            { profile_id: profileId, classroom_id: classroomId },
            { onConflict: 'profile_id' }
        )

    if (error) return { error: error.message }
    revalidatePath('/dashboard/admin/users')
    return { success: true }
}
