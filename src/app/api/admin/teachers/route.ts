import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';

async function verifyAdmin(userId: string | null) {
    if (!userId) return false;
    const admin: any = createAdminClient();
    const { data: profile } = await admin.from('profiles').select('role').eq('id', userId).single();
    return (profile as any)?.role === 'admin';
}

// GET: List all teachers
export async function GET(req: Request) {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get('userId');
    if (!await verifyAdmin(userId)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const adminSupabase: any = createAdminClient();
    const { data: rawData, error } = await adminSupabase
        .from('teachers')
        .select(`
            id,
            profiles (
                id,
                full_name,
                email,
                created_at
            ),
            classrooms ( id, name )
        `)
        .order('created_at', { ascending: false });

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    
    // Flatten the response for the frontend
    const data = (rawData || []).map((t: any) => ({
        id: t.id,
        full_name: t.profiles?.full_name,
        email: t.profiles?.email,
        created_at: t.profiles?.created_at,
        classrooms: t.classrooms
    }));

    return NextResponse.json(data);
}

// PATCH: Update teacher's assigned classroom
export async function PATCH(req: Request) {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get('userId');
    if (!await verifyAdmin(userId)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { teacherId, classroomId } = await req.json();
    const adminSupabase: any = createAdminClient();
    const { error } = await adminSupabase
        .from('classrooms')
        .update({ teacher_id: teacherId })
        .eq('id', classroomId);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true });
}
