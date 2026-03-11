import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';

async function verifyAdmin(userId: string | null) {
    if (!userId) return false;
    const admin: any = createAdminClient();
    const { data: profile } = await admin.from('profiles').select('role').eq('id', userId).single();
    return (profile as any)?.role === 'admin';
}

// GET: List all students
export async function GET(req: Request) {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get('userId');
    if (!await verifyAdmin(userId)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const adminSupabase: any = createAdminClient();
    const { data, error } = await adminSupabase
        .from('students')
        .select(`
            id,
            created_at,
            profile_id,
            classroom_id,
            profiles!students_profile_id_fkey ( full_name, email ),
            classrooms!students_classroom_id_fkey ( name )
        `)
        .order('created_at', { ascending: false });

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json(data);
}

// POST: Create student
export async function POST(req: Request) {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get('userId');
    if (!await verifyAdmin(userId)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const { profileId, classroomId } = body;

    const adminSupabase: any = createAdminClient();
    const { error } = await adminSupabase
        .from('students')
        .upsert({ profile_id: profileId, classroom_id: classroomId }, { onConflict: 'profile_id' });

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true });
}

// DELETE: Remove a student record
export async function DELETE(req: Request) {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get('userId');
    if (!await verifyAdmin(userId)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { studentId } = await req.json();
    const adminSupabase: any = createAdminClient();
    const { error } = await adminSupabase.from('students').delete().eq('id', studentId);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true });
}
