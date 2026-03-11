"use client";

import { useEffect, useState } from "react";
import { Users, GraduationCap, BookOpen, TrendingUp } from "lucide-react";
import { StatCard } from "@/components/dashboard/StatCard";
import { SchoolPerformanceChart, AttendanceChart } from "@/components/dashboard/DashboardCharts";

export default function AdminDashboardPage() {
    const [stats, setStats] = useState({
        students: 0,
        teachers: 0,
        classes: 0,
        avgGrade: "0%",
        loading: true,
        performanceData: [] as any[],
        attendanceData: [] as any[],
    });

    useEffect(() => {
        async function fetchStats() {
            try {
                const res = await fetch("/api/admin/stats");
                if (res.ok) {
                    const data = await res.json();
                    setStats({
                        students: data.students || 0,
                        teachers: data.teachers || 0,
                        classes: data.classes || 0,
                        avgGrade: data.avgGrade || "0%",
                        loading: false,
                        performanceData: data.performanceData || [],
                        attendanceData: data.classCapacityData || [],
                    });
                } else {
                    setStats(s => ({ ...s, loading: false }));
                }
            } catch (e) {
                console.error("Admin stats fetch error:", e);
                setStats(s => ({ ...s, loading: false }));
            }
        }
        fetchStats();
    }, []);

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div>
                <h1 className="text-3xl font-bold tracking-tight text-white mb-2">Admin Dashboard</h1>
                <p className="text-muted-foreground">Welcome back, Administrator. Here&apos;s what&apos;s happening today.</p>
            </div>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                <StatCard
                    title="Total Students"
                    value={stats.loading ? "..." : stats.students.toString()}
                    icon={GraduationCap}
                    description="Registered in system"
                    trend="up"
                    color="cyan"
                />
                <StatCard
                    title="Active Teachers"
                    value={stats.loading ? "..." : stats.teachers.toString()}
                    icon={Users}
                    description="All departments covered"
                    trend="neutral"
                    color="purple"
                />
                <StatCard
                    title="Total Classes"
                    value={stats.loading ? "..." : stats.classes.toString()}
                    icon={BookOpen}
                    description="Active classrooms"
                    trend="up"
                    color="green"
                />
                <StatCard
                    title="Avg. School Grade"
                    value={stats.loading ? "..." : stats.avgGrade}
                    icon={TrendingUp}
                    description="Across all subjects"
                    trend={stats.avgGrade !== "0%" && parseFloat(stats.avgGrade) >= 80 ? "up" : "down"}
                    color="pink"
                />
            </div>

            <div className="grid gap-6 lg:grid-cols-7">
                <div className="lg:col-span-4">
                    <SchoolPerformanceChart data={stats.performanceData} />
                </div>
                <div className="lg:col-span-3">
                    <AttendanceChart
                        data={stats.attendanceData}
                        title="Classroom Capacities"
                        description="Maximum student capacity per class"
                        xAxisKey="room"
                        dataKey="capacity"
                    />
                </div>
            </div>
        </div>
    );
}
