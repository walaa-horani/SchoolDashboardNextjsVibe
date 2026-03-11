import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';

// GET: Fetch schedule for a date range
// Returns combined classroom lessons (read-only) and personal schedules (editable)
export async function GET(req: Request) {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get('userId');
    const from = searchParams.get('from');
    const to = searchParams.get('to');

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
        return NextResponse.json({ lessons: [] });
    }

    // Query 1: Classroom general lessons
    let lessonQuery = admin
        .from('lessons')
        .select('id, title, description, scheduled_at')
        .eq('classroom_id', studentData.classroom_id)
        .order('scheduled_at', { ascending: true });

    if (from) lessonQuery = lessonQuery.gte('scheduled_at', from);
    if (to) lessonQuery = lessonQuery.lte('scheduled_at', to);

    const { data: lessons } = await lessonQuery;

    // Query 2: Personal student schedules
    let personalQuery = admin
        .from('student_schedules')
        .select('id, title, description, scheduled_at, color')
        .eq('student_id', studentData.id)
        .order('scheduled_at', { ascending: true });

    if (from) personalQuery = personalQuery.gte('scheduled_at', from);
    if (to) personalQuery = personalQuery.lte('scheduled_at', to);

    const { data: personalSchedules } = await personalQuery;

    // Combine and mark personal schedules
    const combined = [
        ...(lessons || []).map((l: any) => ({ ...l, isPersonal: false })),
        ...(personalSchedules || []).map((ps: any) => ({ ...ps, isPersonal: true }))
    ];

    // Sort combined lessons by scheduled_at
    combined.sort((a, b) => new Date(a.scheduled_at).getTime() - new Date(b.scheduled_at).getTime());

    return NextResponse.json({ lessons: combined });
}

// POST: Create a new personal schedule
export async function POST(req: Request) {
    try {
        const body = await req.json();
        const { userId, title, description, scheduled_at, color } = body;

        if (!userId || !title || !scheduled_at) {
            return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
        }

        const admin: any = createAdminClient();

        // Get student ID
        const { data: studentData } = await admin
            .from('students')
            .select('id')
            .eq('profile_id', userId)
            .single();

        if (!studentData) {
            return NextResponse.json({ error: 'Student not found' }, { status: 404 });
        }

        const { data, error } = await admin
            .from('student_schedules')
            .insert({
                student_id: studentData.id,
                title,
                description,
                scheduled_at,
                color: color || 'neon-cyan'
            })
            .select()
            .single();

        if (error) throw error;

        return NextResponse.json({ success: true, schedule: data });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

// PUT: Update an existing personal schedule
export async function PUT(req: Request) {
    try {
        const body = await req.json();
        const { userId, id, title, description, scheduled_at, color } = body;

        if (!userId || !id) {
            return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
        }

        const admin: any = createAdminClient();

        // Ensure student owns the schedule item implicitly or explicitly
        const { data: studentData } = await admin
            .from('students')
            .select('id')
            .eq('profile_id', userId)
            .single();

        if (!studentData) {
            return NextResponse.json({ error: 'Student not found' }, { status: 404 });
        }

        const { data, error } = await admin
            .from('student_schedules')
            .update({
                title,
                description,
                scheduled_at,
                color
            })
            .eq('id', id)
            .eq('student_id', studentData.id) // Security check
            .select()
            .single();

        if (error) throw error;

        return NextResponse.json({ success: true, schedule: data });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

// DELETE: Remove a personal schedule
export async function DELETE(req: Request) {
    try {
        const { searchParams } = new URL(req.url);
        const userId = searchParams.get('userId');
        const id = searchParams.get('id');

        if (!userId || !id) {
            return NextResponse.json({ error: 'Missing userId or id' }, { status: 400 });
        }

        const admin: any = createAdminClient();

        const { data: studentData } = await admin
            .from('students')
            .select('id')
            .eq('profile_id', userId)
            .single();

        if (!studentData) {
            return NextResponse.json({ error: 'Student not found' }, { status: 404 });
        }

        const { error } = await admin
            .from('student_schedules')
            .delete()
            .eq('id', id)
            .eq('student_id', studentData.id);

        if (error) throw error;

        return NextResponse.json({ success: true });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
