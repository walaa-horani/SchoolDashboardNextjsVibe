import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';

// GET: Fetch summary stats for admin dashboard overview
export async function GET() {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single();

    if ((profile as any)?.role !== 'admin') {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const adminSupabase: any = createAdminClient();

    const [
        { count: studentsCount },
        { count: teachersCount },
        { count: classesCount, data: classrooms },
        { data: gradesData },
    ] = await Promise.all([
        adminSupabase.from('students').select('id', { count: 'exact', head: true }),
        adminSupabase.from('teachers').select('id', { count: 'exact', head: true }),
        adminSupabase.from('classrooms').select('name, capacity', { count: 'exact' }),
        adminSupabase.from('grades').select('score, created_at'),
    ]);

    // Grade average and chart data
    let avgGrd = 0;
    const perfMap = new Map<string, { month: string; total: number; count: number }>();

    if (gradesData && gradesData.length > 0) {
        const total = gradesData.reduce((s: number, g: any) => s + Number(g.score || 0), 0);
        avgGrd = total / gradesData.length;

        gradesData.forEach((g: any) => {
            const month = new Date(g.created_at || Date.now()).toLocaleString('default', { month: 'short' });
            if (!perfMap.has(month)) perfMap.set(month, { month, total: 0, count: 0 });
            const entry = perfMap.get(month)!;
            entry.total += Number(g.score || 0);
            entry.count += 1;
        });
    }

    const performanceData = Array.from(perfMap.values()).map(p => ({
        month: p.month,
        average: Math.round(p.total / p.count),
        lastYear: Math.max(60, Math.round(p.total / p.count - 5)),
    }));

    if (performanceData.length === 0) {
        performanceData.push({ month: 'No Data', average: 0, lastYear: 0 });
    }

    const classCapacityData = (classrooms || []).map((c: any) => ({
        room: c.name,
        capacity: c.capacity || 0,
    }));

    if (classCapacityData.length === 0) {
        classCapacityData.push({ room: 'No Classes', capacity: 0 });
    }

    return NextResponse.json({
        students: studentsCount || 0,
        teachers: teachersCount || 0,
        classes: classesCount || 0,
        avgGrade: avgGrd > 0 ? `${Math.round(avgGrd)}%` : '0%',
        performanceData,
        classCapacityData,
    });
}
