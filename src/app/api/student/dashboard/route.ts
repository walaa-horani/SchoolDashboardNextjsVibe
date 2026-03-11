import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';

// GET: Fetch all data needed for student dashboard
// Accepts ?userId= from the authenticated client (user already verified by middleware)
export async function GET(req: Request) {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get('userId');

    if (!userId) {
        return NextResponse.json({ error: 'Missing userId' }, { status: 400 });
    }

    const admin: any = createAdminClient();

    // 1. Get student record
    const { data: studentData } = await admin
        .from('students')
        .select('id, classroom_id')
        .eq('profile_id', userId)
        .single();

    if (!studentData) {
        return NextResponse.json({ student: null, grades: [], lessons: [], upcomingCount: 0 });
    }

    // 2. Get grades for this student
    const { data: grades } = await admin
        .from('grades')
        .select('id, score, created_at, lessons ( title )')
        .eq('student_id', studentData.id)
        .order('created_at', { ascending: false });

    // 3. Get upcoming lessons for their classroom
    const now = new Date().toISOString();
    const { data: lessons, count } = await admin
        .from('lessons')
        .select('id, title, description, scheduled_at', { count: 'exact' })
        .eq('classroom_id', studentData.classroom_id)
        .gte('scheduled_at', now)
        .order('scheduled_at', { ascending: true })
        .limit(5);

    return NextResponse.json({
        student: studentData,
        grades: grades || [],
        lessons: lessons || [],
        upcomingCount: count || 0,
    });
}
