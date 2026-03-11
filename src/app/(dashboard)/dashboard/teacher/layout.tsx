import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function TeacherLayout({ children }: { children: React.ReactNode }) {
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
    if (role !== 'teacher' && role !== 'admin') {
        redirect(`/dashboard/${role || 'student'}`);
    }

    return <>{children}</>;
}
