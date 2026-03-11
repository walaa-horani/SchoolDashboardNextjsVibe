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

    const role = (profile as unknown as { role: UserRole })?.role

    if (role !== 'admin') {
        throw new Error('Forbidden: Admin access only')
    }
}

// ----------------------------------------------------------------
// 1. Assign Role (Uses admin client & RPC)
// ----------------------------------------------------------------
export async function assignUserRole(userId: string, targetRole: UserRole) {
    await verifyAdmin()
    const supabase: any = await createClient()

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

    const supabase: any = await createClient()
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
    const supabase: any = await createClient()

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
    const supabase: any = await createClient()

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

// ----------------------------------------------------------------
// 4. Create Student from Scratch
// ----------------------------------------------------------------
export async function createStudent(formData: FormData) {
    // 1. Ensure the caller is an active admin
    await verifyAdmin()
    
    const email = formData.get('email') as string
    const password = formData.get('password') as string
    const fullName = formData.get('fullName') as string
    const classroomId = formData.get('classroomId') as string | null

    // 2. Use the Service Role (Admin) client to create the user.
    // This is critical because normal supabase.auth.signUp() would log the admin out!
    const supabaseAdmin = await createAdminClient()

    const { data: { user }, error: authError } = await supabaseAdmin.auth.admin.createUser({
        email,
        password,
        email_confirm: true, // Auto-confirm for dashboard-created users
        user_metadata: {
            full_name: fullName,
            role: 'student',
        }
    })

    if (authError || !user) {
        return { error: authError?.message || 'Failed to create user in Auth' }
    }

    // 3. The `handle_new_user` Postgres trigger will automatically create the `profiles` row.
    // If a classroomId was provided, we attach the user to the classroom in the `students` table.
    if (classroomId) {
        // Wait a tiny bit to ensure the trigger completes before we insert into students
        await new Promise(resolve => setTimeout(resolve, 500))

        const supabase: any = await createClient()
        const { error: studentError } = await supabase
            .from('students')
            .upsert(
                { profile_id: user.id, classroom_id: classroomId },
                { onConflict: 'profile_id' }
            )

        if (studentError) {
            return { error: 'Account created, but failed to assign classroom: ' + studentError.message }
        }
    }

    revalidatePath('/dashboard/admin/students')
    revalidatePath('/dashboard/admin/users')
    return { success: true }
}
