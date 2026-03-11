'use server'
// ============================================================
// lib/actions/teacher.ts
// Server Actions for Teacher Users
// ============================================================

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

// ----------------------------------------------------------------
// Helper: Verify caller is a teacher
// ----------------------------------------------------------------
async function verifyTeacher() {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) throw new Error('Unauthorized: Not logged in')

    const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single()

    const role = (profile as unknown as { role: string })?.role

    if (role !== 'teacher' && role !== 'admin') {
        throw new Error('Forbidden: Teacher access only')
    }
}

// ----------------------------------------------------------------
// 1. Lessons CRUD
// ----------------------------------------------------------------
export async function createLesson(formData: FormData) {
    await verifyTeacher()
    const title = formData.get('title') as string
    const description = formData.get('description') as string | null
    const classroomId = formData.get('classroomId') as string
    const scheduledAt = formData.get('scheduledAt') as string

    const supabase: any = await createClient()

    // RLS will reject this if the teacher is not the owner of the classroom
    const { error } = await supabase.from('lessons').insert({
        title,
        description,
        classroom_id: classroomId,
        scheduled_at: scheduledAt,
    })

    if (error) return { error: error.message }
    revalidatePath('/dashboard/teacher/lessons')
    return { success: true }
}

export async function updateLesson(lessonId: string, formData: FormData) {
    await verifyTeacher()
    const title = formData.get('title') as string
    const description = formData.get('description') as string | null
    const scheduledAt = formData.get('scheduledAt') as string

    const supabase: any = await createClient()

    const { error } = await supabase
        .from('lessons')
        .update({ title, description, scheduled_at: scheduledAt })
        .eq('id', lessonId)

    if (error) return { error: error.message }
    revalidatePath('/dashboard/teacher/lessons')
    return { success: true }
}

export async function deleteLesson(lessonId: string) {
    await verifyTeacher()
    const supabase: any = await createClient()

    const { error } = await supabase
        .from('lessons')
        .delete()
        .eq('id', lessonId)

    if (error) return { error: error.message }
    revalidatePath('/dashboard/teacher/lessons')
    return { success: true }
}

// ----------------------------------------------------------------
// 2. Grades CRUD
// ----------------------------------------------------------------
export async function submitGrade(formData: FormData) {
    await verifyTeacher()
    const studentId = formData.get('studentId') as string
    const lessonId = formData.get('lessonId') as string
    const score = parseFloat(formData.get('score') as string)

    const supabase: any = await createClient()

    // Upsert the grade (unique on student_id + lesson_id)
    const { error } = await supabase
        .from('grades')
        .upsert(
            { student_id: studentId, lesson_id: lessonId, score },
            { onConflict: 'student_id,lesson_id' }
        )

    if (error) return { error: error.message }
    revalidatePath('/dashboard/teacher/grades')
    return { success: true }
}
