import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('userId')

    if (!userId) {
        return NextResponse.json({ error: 'User ID required' }, { status: 400 })
    }

    const supabase = await createClient()

    // 1. Get teacher internal ID
    const { data: teacher } = await supabase
        .from('teachers')
        .select('id')
        .eq('profile_id', userId)
        .single()

    if (!teacher) {
        return NextResponse.json({ classes: 0, totalStudents: 0, performanceData: [] })
    }

    // 2. Get classrooms count
    const { count: classesCount } = await supabase
        .from('classrooms')
        .select('*', { count: 'exact', head: true })
        .eq('teacher_id', (teacher as any).id)

    // 3. Get total students count
    const { count: studentsCount } = await supabase
        .from('students')
        .select('*', { count: 'exact', head: true })
        .eq('classroom_id', (await supabase.from('classrooms').select('id').eq('teacher_id', (teacher as any).id).limit(1).single()).data?.id || '')

    // 4. Get performance data (averages of grades per lesson)
    const { data: classrooms } = await supabase
        .from('classrooms')
        .select('id')
        .eq('teacher_id', (teacher as any).id)
    
    const classIds = classrooms?.map((c: any) => c.id) || []

    const { data: performance } = await supabase
        .from('analytics')
        .select('classroom_name, avg_score')
        .in('classroom_id', classIds)

    const performanceData = (performance as any[])?.map(p => ({
        name: p.classroom_name,
        avg: p.avg_score
    })) || []

    return NextResponse.json({
        classes: classesCount || 0,
        totalStudents: studentsCount || 0,
        pendingGrades: 0, // Placeholder
        upcomingLessons: 0, // Placeholder
        performanceData
    })
}
