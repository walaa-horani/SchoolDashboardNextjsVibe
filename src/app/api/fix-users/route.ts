import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';

// ONE-TIME USER RECREATION SCRIPT
// This endpoint deletes the existing test users (which have corrupt auth records)
// and recreates them properly through the GoTrue admin API.
// 
// It preserves all public.profiles and related data by doing UPSERTs after recreation.
// Call: GET /api/fix-users

const TEST_USERS = [
    { email: 'admin@school.com', password: 'student123', full_name: 'Admin Boss', role: 'admin' },
    { email: 'teacher1@school.com', password: 'student123', full_name: 'Alice Teacher', role: 'teacher' },
    { email: 'teacher2@school.com', password: 'student123', full_name: 'Bob Master', role: 'teacher' },
    { email: 'student1@school.com', password: 'student123', full_name: 'Charlie Student', role: 'student' },
    { email: 'student2@school.com', password: 'student123', full_name: 'Diana Learner', role: 'student' },
    { email: 'student3@school.com', password: 'student123', full_name: 'Evan Pupil', role: 'student' },
    { email: 'student4@school.com', password: 'student123', full_name: 'Fiona Scholar', role: 'student' },
];

// Old IDs to preserve foreign key references
const OLD_IDS: Record<string, string> = {
    'admin@school.com': '29cfc47c-6669-4156-b1e2-8b32c0b07e05',
    'teacher1@school.com': '7663c1f2-ae01-4b07-b9ad-c74678b2a3d4',
    'teacher2@school.com': '71721a0e-93e7-4b09-bb00-f6236d785bd0',
    'student1@school.com': 'df6762de-b1e4-4334-b6e3-fe90d9c872a3',
    'student2@school.com': '08ef66bf-7e52-4cff-ad4a-19b29c47d51c',
    'student3@school.com': '57e238c5-616f-49ab-93b4-544cdc178efe',
    'student4@school.com': '7c452647-7c8f-4280-a087-e6b8582706b2',
};

export async function GET() {
    const admin: any = createAdminClient();
    const results: any[] = [];

    for (const user of TEST_USERS) {
        const oldId = OLD_IDS[user.email];
        
        // Step 1: Delete old auth user
        if (oldId) {
            const { error: deleteError } = await admin.auth.admin.deleteUser(oldId);
            if (deleteError) {
                results.push({ email: user.email, step: 'delete', error: deleteError.message });
                continue;
            }
        }

        // Step 2: Recreate user via GoTrue admin API (proper format)
        const { data: newUser, error: createError } = await admin.auth.admin.createUser({
            email: user.email,
            password: user.password,
            email_confirm: true, // auto-confirm
            user_metadata: { full_name: user.full_name },
        });

        if (createError || !newUser?.user) {
            results.push({ email: user.email, step: 'create', error: createError?.message });
            continue;
        }

        const newId = newUser.user.id;

        // Step 3: Upsert profile with the new ID
        const { error: profileError } = await admin
            .from('profiles')
            .upsert({
                id: newId,
                email: user.email,
                full_name: user.full_name,
                role: user.role,
            }, { onConflict: 'id' });

        // Step 4: If student, update students table with new profile_id
        if (user.role === 'student') {
            await admin
                .from('students')
                .update({ profile_id: newId })
                .eq('profile_id', oldId);
        }

        // Step 5: If teacher, update classrooms table with new teacher_id
        if (user.role === 'teacher') {
            await admin
                .from('classrooms')
                .update({ teacher_id: newId })
                .eq('teacher_id', oldId);
        }

        results.push({
            email: user.email,
            oldId,
            newId,
            success: true,
            profileError: profileError?.message || null,
        });
    }

    return NextResponse.json({ results });
}
