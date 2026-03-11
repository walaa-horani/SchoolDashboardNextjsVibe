"use client";

import { useState, useEffect } from "react";
import { Users, BookOpen, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/client";

export default function AdminTeachersPage() {
    const [teachers, setTeachers] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [userId, setUserId] = useState<string | null>(null);

    useEffect(() => {
        async function getUser() {
            const supabase = createClient();
            const { data: { user } } = await supabase.auth.getUser();
            if (user) setUserId(user.id);
        }
        getUser();
    }, []);

    useEffect(() => {
        if (!userId) return;
        async function fetchTeachers() {
            setIsLoading(true);
            const res = await fetch(`/api/admin/teachers?userId=${userId}`);
            if (res.ok) {
                const data = await res.json();
                setTeachers(data || []);
            }
            setIsLoading(false);
        }
        fetchTeachers();
    }, [userId]);

    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div>
                <h1 className="text-3xl font-bold tracking-tight text-white mb-1">Teachers</h1>
                <p className="text-muted-foreground">All registered teachers and their assigned classrooms.</p>
            </div>

            {isLoading ? (
                <div className="flex items-center justify-center py-20">
                    <Loader2 className="h-8 w-8 animate-spin text-neon-cyan" />
                </div>
            ) : teachers.length === 0 ? (
                <div className="glass rounded-xl border border-white/10 p-12 text-center text-muted-foreground">
                    No teachers found. Create teacher accounts in Supabase Auth with the &quot;teacher&quot; role.
                </div>
            ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {teachers.map((t: any) => (
                        <Card key={t.id} className="glass border-white/10 hover:border-neon-purple/40 transition-colors">
                            <CardHeader className="pb-3">
                                <div className="flex items-center gap-3">
                                    <div className="h-10 w-10 rounded-full bg-gradient-to-br from-neon-purple to-neon-cyan flex items-center justify-center text-black font-bold text-sm">
                                        {(t.full_name || t.email || "T").charAt(0).toUpperCase()}
                                    </div>
                                    <div>
                                        <CardTitle className="text-white text-base">{t.full_name || "Unknown"}</CardTitle>
                                        <p className="text-xs text-muted-foreground">{t.email}</p>
                                    </div>
                                </div>
                            </CardHeader>
                            <CardContent>
                                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                    <BookOpen className="h-4 w-4 text-neon-cyan" />
                                    <span>
                                        {Array.isArray(t.classrooms) && t.classrooms.length > 0
                                            ? t.classrooms.map((c: any) => c.name).join(", ")
                                            : "No class assigned"}
                                    </span>
                                </div>
                                <div className="flex items-center gap-2 text-sm text-muted-foreground mt-2">
                                    <Users className="h-4 w-4 text-neon-purple" />
                                    <span>Joined {t.created_at ? new Date(t.created_at).toLocaleDateString() : "—"}</span>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    );
}
