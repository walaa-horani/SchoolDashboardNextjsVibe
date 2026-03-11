import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';

// GET: Fetch grades for the student grades page
// Accepts ?userId= from the authenticated client
export async function GET(req: Request) {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get('userId');

    if (!userId) {
        return NextResponse.json({ error: 'Missing userId' }, { status: 400 });
    }

    const admin: any = createAdminClient();

    // Find student record
    const { data: studentData } = await admin
        .from('students')
        .select('id, classroom_id')
        .eq('profile_id', userId)
        .single();

    if (!studentData) {
        return NextResponse.json({ grades: [] });
    }

    // Get all grades
    const { data: grades } = await admin
        .from('grades')
        .select('id, score, created_at, lesson_id, lessons ( title, scheduled_at )')
        .eq('student_id', studentData.id)
        .order('created_at', { ascending: false });

    return NextResponse.json({ grades: grades || [], studentId: studentData.id });
}
