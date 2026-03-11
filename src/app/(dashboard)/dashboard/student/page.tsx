"use client";

import { useState, useEffect } from "react";
import { GraduationCap, Calendar, Award, BookOpen, Clock } from "lucide-react";
import { StatCard } from "@/components/dashboard/StatCard";
import { format } from "date-fns";
import { createClient } from "@/lib/supabase/client";

export default function StudentDashboardPage() {
    const [data, setData] = useState<any>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        async function fetchData() {
            setIsLoading(true);
            try {
                // Get userId from browser client (works reliably client-side)
                const supabase = createClient();
                const { data: { user } } = await supabase.auth.getUser();
                if (!user) { setIsLoading(false); return; }

                const res = await fetch(`/api/student/dashboard?userId=${user.id}`);
                if (res.ok) {
                    const json = await res.json();
                    setData(json);
                }
            } catch (e) {
                console.error("Failed to fetch student dashboard:", e);
            }
            setIsLoading(false);
        }
        fetchData();
    }, []);

    const grades = data?.grades || [];
    const lessons = data?.lessons || [];

    // Calculate GPA
    let gpa = "N/A";
    if (grades.length > 0) {
        let totalPoints = 0;
        grades.forEach((g: any) => {
            const s = Number(g.score);
            if (s >= 93) totalPoints += 4.0;
            else if (s >= 90) totalPoints += 3.7;
            else if (s >= 87) totalPoints += 3.3;
            else if (s >= 83) totalPoints += 3.0;
            else if (s >= 80) totalPoints += 2.7;
            else if (s >= 77) totalPoints += 2.3;
            else if (s >= 73) totalPoints += 2.0;
            else if (s >= 70) totalPoints += 1.7;
            else if (s >= 60) totalPoints += 1.0;
        });
        gpa = (totalPoints / grades.length).toFixed(2);
    }

    // Recent 4 grades
    const recentGrades = grades.slice(0, 4).map((g: any) => {
        const s = Number(g.score);
        let letterGrade = "F";
        if (s >= 90) letterGrade = "A";
        else if (s >= 80) letterGrade = "B";
        else if (s >= 70) letterGrade = "C";
        else if (s >= 60) letterGrade = "D";

        return {
            subject: g.lessons?.title || "General",
            grade: letterGrade,
            score: `${s.toFixed(1)}%`,
            date: format(new Date(g.created_at), "MMM d"),
        };
    });

    // Upcoming lessons
    const upcomingLessons = lessons.map((l: any) => {
        const lessonDate = new Date(l.scheduled_at);
        const now = new Date();
        const diffDays = Math.ceil((lessonDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

        let dueLabel = "Upcoming";
        if (diffDays <= 0) dueLabel = "Today";
        else if (diffDays === 1) dueLabel = "Tomorrow";
        else if (diffDays <= 7) dueLabel = `In ${diffDays} days`;
        else dueLabel = format(lessonDate, "MMM d");

        return {
            title: l.title,
            description: l.description || "Class session",
            dueLabel,
            date: format(lessonDate, "EEE, MMM d · h:mm a"),
        };
    });

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div>
                <h1 className="text-3xl font-bold tracking-tight text-white mb-2">Student Portal</h1>
                <p className="text-muted-foreground">
                    {isLoading ? "Loading your portal..." : "Welcome back! Ready to learn?"}
                </p>
            </div>

            {/* Stat Cards */}
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                <StatCard
                    title="Overall GPA"
                    value={isLoading ? "..." : gpa}
                    icon={GraduationCap}
                    description="Current standing"
                    trend="up"
                    color="cyan"
                />
                <StatCard
                    title="Total Grades"
                    value={isLoading ? "..." : grades.length.toString()}
                    icon={Award}
                    description="Graded assignments"
                    trend="up"
                    color="green"
                />
                <StatCard
                    title="Upcoming Lessons"
                    value={isLoading ? "..." : (data?.upcomingCount ?? 0).toString()}
                    icon={Calendar}
                    description="Scheduled ahead"
                    trend="neutral"
                    color="purple"
                />
                <StatCard
                    title="My Class"
                    value={isLoading ? "..." : (data?.student ? "1" : "0")}
                    icon={BookOpen}
                    description="Enrolled classroom"
                    trend="neutral"
                    color="pink"
                />
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
                {/* Recent Grades */}
                <div className="glass rounded-xl border border-white/10 p-6">
                    <h3 className="font-semibold text-lg mb-4 text-white">Recent Grades</h3>
                    {isLoading ? (
                        <div className="flex flex-col gap-3">
                            {[1, 2, 3].map(i => (
                                <div key={i} className="h-14 rounded-lg bg-white/5 animate-pulse" />
                            ))}
                        </div>
                    ) : recentGrades.length === 0 ? (
                        <div className="text-center py-10 text-muted-foreground">
                            <GraduationCap className="w-10 h-10 mx-auto mb-3 opacity-40" />
                            <p>No grades available yet.</p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {recentGrades.map((item: any, idx: number) => {
                                const gradeColor =
                                    item.grade === "A" ? "text-neon-cyan" :
                                    item.grade === "B" ? "text-neon-green" :
                                    item.grade === "C" ? "text-yellow-400" : "text-neon-pink";
                                return (
                                    <div
                                        key={idx}
                                        className="flex justify-between items-center p-4 rounded-lg bg-white/5 border border-white/5 hover:border-neon-purple/30 transition-colors"
                                    >
                                        <div>
                                            <span className="font-medium text-white">{item.subject}</span>
                                            <div className="text-xs text-muted-foreground mt-0.5">{item.date}</div>
                                        </div>
                                        <div className="flex gap-4 items-center">
                                            <span className="text-muted-foreground text-sm">{item.score}</span>
                                            <span className={`font-bold text-lg w-8 text-right ${gradeColor}`}>{item.grade}</span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

                {/* Upcoming Lessons */}
                <div className="glass rounded-xl border border-white/10 p-6">
                    <h3 className="font-semibold text-lg mb-4 text-white">Upcoming Lessons</h3>
                    {isLoading ? (
                        <div className="flex flex-col gap-3">
                            {[1, 2, 3].map(i => (
                                <div key={i} className="h-14 rounded-lg bg-white/5 animate-pulse" />
                            ))}
                        </div>
                    ) : upcomingLessons.length === 0 ? (
                        <div className="text-center py-10 text-muted-foreground">
                            <Calendar className="w-10 h-10 mx-auto mb-3 opacity-40" />
                            <p>No upcoming lessons scheduled.</p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {upcomingLessons.map((item: any, idx: number) => (
                                <div
                                    key={idx}
                                    className="flex justify-between items-start p-4 rounded-lg bg-white/5 border border-white/5 hover:border-neon-pink/30 transition-colors"
                                >
                                    <div className="flex-1 min-w-0">
                                        <div className="font-medium text-white truncate">{item.title}</div>
                                        <div className="flex items-center gap-1.5 mt-1">
                                            <Clock className="w-3 h-3 text-muted-foreground flex-shrink-0" />
                                            <span className="text-xs text-muted-foreground">{item.date}</span>
                                        </div>
                                    </div>
                                    <span className={`ml-3 text-xs px-2.5 py-1 rounded-full flex-shrink-0 font-medium
                                        ${item.dueLabel === "Today" ? "bg-neon-cyan/20 text-neon-cyan border border-neon-cyan/30" :
                                          item.dueLabel === "Tomorrow" ? "bg-neon-purple/20 text-neon-purple border border-neon-purple/30" :
                                          "bg-white/10 text-white/80 border border-white/10"}`}>
                                        {item.dueLabel}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
