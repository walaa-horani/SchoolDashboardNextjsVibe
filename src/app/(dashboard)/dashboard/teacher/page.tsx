"use client";

import { useState, useEffect } from "react";
import { Users, BookOpen, FileText, Calendar } from "lucide-react";
import { StatCard } from "@/components/dashboard/StatCard";
import { SchoolPerformanceChart } from "@/components/dashboard/DashboardCharts";
import { createClient } from "@/lib/supabase/client";

export default function TeacherDashboardPage() {
    const [data, setData] = useState<any>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        async function fetchData() {
            setIsLoading(true);
            try {
                const supabase = createClient();
                const { data: { user } } = await supabase.auth.getUser();
                if (!user) { setIsLoading(false); return; }

                const res = await fetch(`/api/teacher/dashboard?userId=${user.id}`);
                if (res.ok) {
                    const json = await res.json();
                    setData(json);
                }
            } catch (e) {
                console.error("Failed to fetch teacher dashboard:", e);
            }
            setIsLoading(false);
        }
        fetchData();
    }, []);

    const stats = {
        classes: data?.classes || 0,
        students: data?.totalStudents || 0,
        pendingGrades: data?.pendingGrades || 0,
        upcomingLessons: data?.upcomingLessons || 0,
    };

    const todaysSchedule = (data?.todaysSchedule || []).map((l: any) => ({
        time: new Date(l.scheduled_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        title: l.title,
        grade: l.classrooms?.name || "TBA",
    }));

    // Build chart data by lesson title averages
    const performanceData = (data?.performanceData || []).length > 0
        ? data.performanceData
        : [{ name: "No Data", avg: 0 }];

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div>
                <h1 className="text-3xl font-bold tracking-tight text-white mb-2">Teacher Space</h1>
                <p className="text-muted-foreground">
                    {isLoading ? "Loading your space..." : "Welcome back! Overview of your assigned classes."}
                </p>
            </div>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                <StatCard
                    title="My Classes"
                    value={isLoading ? "..." : stats.classes.toString()}
                    icon={BookOpen}
                    description="Active this semester"
                    trend="neutral"
                    color="green"
                />
                <StatCard
                    title="Total Students"
                    value={isLoading ? "..." : stats.students.toString()}
                    icon={Users}
                    description="Across all classes"
                    trend="neutral"
                    color="cyan"
                />
                <StatCard
                    title="Pending Grades"
                    value={isLoading ? "..." : stats.pendingGrades.toString()}
                    icon={FileText}
                    description="Assignments to review"
                    trend="down"
                    color="pink"
                />
                <StatCard
                    title="Upcoming Lessons"
                    value={isLoading ? "..." : stats.upcomingLessons.toString()}
                    icon={Calendar}
                    description="For this week"
                    trend="up"
                    color="purple"
                />
            </div>

            <div className="grid gap-6 lg:grid-cols-7">
                <div className="lg:col-span-4">
                    <SchoolPerformanceChart data={performanceData} />
                </div>

                <div className="lg:col-span-3">
                    <div className="glass rounded-xl border border-white/10 p-6 h-[400px] overflow-y-auto">
                        <h3 className="font-semibold text-lg mb-4 text-white">Today&apos;s Schedule</h3>
                        {isLoading ? (
                            <div className="flex flex-col gap-3">
                                {[1, 2].map(i => (
                                    <div key={i} className="h-14 rounded-lg bg-white/5 animate-pulse" />
                                ))}
                            </div>
                        ) : todaysSchedule.length === 0 ? (
                            <div className="text-center py-8 text-muted-foreground">
                                No classes scheduled for today.
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {todaysSchedule.map((lesson: any, idx: number) => (
                                    <div key={idx} className="flex gap-4 p-4 rounded-lg bg-white/5 border border-white/5 hover:border-neon-cyan/30 transition-colors">
                                        <div className="w-16 font-mono text-sm text-neon-cyan/80 pt-0.5">{lesson.time}</div>
                                        <div>
                                            <div className="font-medium text-white">{lesson.title}</div>
                                            <div className="text-sm text-muted-foreground">Class: {lesson.grade}</div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
