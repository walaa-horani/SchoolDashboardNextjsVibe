import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';

async function verifyAdmin(userId: string | null) {
    if (!userId) return false;
    const admin: any = createAdminClient();
    const { data: profile } = await admin.from('profiles').select('role').eq('id', userId).single();
    return (profile as any)?.role === 'admin';
}

// GET: List all classrooms
export async function GET(req: Request) {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get('userId');
    if (!await verifyAdmin(userId)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const adminSupabase: any = createAdminClient();
    const { data: rawData, error } = await adminSupabase
        .from('classrooms')
        .select(`
            id,
            name,
            capacity,
            teacher_id,
            created_at,
            teachers!classrooms_teacher_id_fkey (
                profiles ( full_name, email )
            ),
            students ( count )
        `)
        .order('name');

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    // Flatten profiles for frontend compatibility
    const data = (rawData || []).map((c: any) => ({
        ...c,
        profiles: c.teachers?.profiles || null
    }));

    return NextResponse.json(data);
}

// POST: Create a new classroom
export async function POST(req: Request) {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get('userId');
    if (!await verifyAdmin(userId)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { name, teacherId, capacity } = await req.json();
    if (!name) return NextResponse.json({ error: 'Class name is required' }, { status: 400 });

    const adminSupabase: any = createAdminClient();
    const { data, error } = await adminSupabase
        .from('classrooms')
        .insert({ name, teacher_id: teacherId || null, capacity: capacity || 30 })
        .select()
        .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json(data);
}

// DELETE: Delete a classroom
export async function DELETE(req: Request) {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get('userId');
    if (!await verifyAdmin(userId)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { classroomId } = await req.json();
    const adminSupabase: any = createAdminClient();
    const { error } = await adminSupabase.from('classrooms').delete().eq('id', classroomId);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true });
}
