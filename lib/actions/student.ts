'use server'
// ============================================================
// lib/actions/student.ts
// Server Actions for Student Users
// ============================================================

// Data fetching for students happens mostly in Server Components directly,
// but for any student-initiated mutations or specialized read logic, put it here.

import { createClient } from '@/lib/supabase/server'

// ----------------------------------------------------------------
// Helper: Verify caller is a student
// ----------------------------------------------------------------
async function verifyStudent() {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) throw new Error('Unauthorized: Not logged in')

    const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single()

    if (profile?.role !== 'student' && profile?.role !== 'admin') {
        throw new Error('Forbidden: Student access only')
    }
}

// ----------------------------------------------------------------
// 1. Fetch Student Overview
// ----------------------------------------------------------------
export async function getStudentOverview() {
    await verifyStudent()
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) return { error: 'Not logged in' }

    // Because of RLS, a standard SELECT on students gives us our own row
    const { data: student, error: studentError } = await supabase
        .from('students')
        .select('id, classroom_id, classrooms(name, teacher_id)')
        .eq('profile_id', user.id)
        .single()

    if (studentError) return { error: studentError.message }

    // Because of RLS, calculating our own average grade is safe
    const { data: grades, error: gradesError } = await supabase
        .from('grades')
        .select('score')
    // Automatically filtered to own grades by RLS `get_my_student_id()`

    if (gradesError) return { error: gradesError.message }

    const total = grades?.reduce((acc, curr) => acc + curr.score, 0) || 0
    const avg = grades?.length ? parseFloat((total / grades.length).toFixed(2)) : null

    return {
        success: true,
        data: {
            studentId: student?.id,
            classroomId: student?.classroom_id,
            // @ts-expect-error Type mismatch with joining syntax, safely handled here
            classroomName: student?.classrooms?.name,
            averageGrade: avg,
            gradesCount: grades?.length || 0,
        }
    }
}
