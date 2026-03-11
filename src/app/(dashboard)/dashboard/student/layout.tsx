import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        redirect("/auth/signin");
    }

    const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

    const role = (profile as any)?.role;
    
    if (role === 'admin') {
        redirect('/dashboard/admin');
    } else if (role === 'teacher') {
        redirect('/dashboard/teacher');
    } else if (role !== 'student') {
        redirect('/auth/signin');
    }

    return <>{children}</>;
}
