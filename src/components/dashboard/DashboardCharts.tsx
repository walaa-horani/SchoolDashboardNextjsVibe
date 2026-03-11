"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid, Bar, BarChart } from "recharts";

const performanceData = [
    { month: "Jan", average: 75, lastYear: 70 },
    { month: "Feb", average: 78, lastYear: 72 },
    { month: "Mar", average: 82, lastYear: 71 },
    { month: "Apr", average: 81, lastYear: 74 },
    { month: "May", average: 85, lastYear: 76 },
    { month: "Jun", average: 89, lastYear: 78 },
    { month: "Jul", average: 87, lastYear: 80 },
];

const attendanceData = [
    { day: "Mon", rate: 95 },
    { day: "Tue", rate: 92 },
    { day: "Wed", rate: 98 },
    { day: "Thu", rate: 90 },
    { day: "Fri", rate: 85 },
];

export function SchoolPerformanceChart({ data }: { data?: any[] }) {
    const chartData = data || performanceData;
    return (
        <Card className="glass border-white/10 relative overflow-hidden h-[400px] flex flex-col">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-neon-purple to-neon-cyan" />
            <CardHeader>
                <CardTitle>Academic Performance</CardTitle>
                <CardDescription>Average student grades over the semester</CardDescription>
            </CardHeader>
            <CardContent className="flex-1 pb-4">
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData} margin={{ top: 5, right: 0, left: -20, bottom: 0 }}>
                        <defs>
                            <linearGradient id="colorAvg" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="var(--neon-cyan)" stopOpacity={0.3} />
                                <stop offset="95%" stopColor="var(--neon-cyan)" stopOpacity={0} />
                            </linearGradient>
                            <linearGradient id="colorLast" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="var(--neon-purple)" stopOpacity={0.3} />
                                <stop offset="95%" stopColor="var(--neon-purple)" stopOpacity={0} />
                            </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                        <XAxis dataKey="month" stroke="rgba(255,255,255,0.3)" fontSize={12} tickLine={false} axisLine={false} />
                        <YAxis stroke="rgba(255,255,255,0.3)" fontSize={12} tickLine={false} axisLine={false} />
                        <Tooltip
                            contentStyle={{ backgroundColor: 'rgba(0,0,0,0.8)', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '8px' }}
                            itemStyle={{ color: '#fff' }}
                        />
                        <Area type="monotone" dataKey="lastYear" stroke="var(--neon-purple)" fillOpacity={1} fill="url(#colorLast)" strokeWidth={2} />
                        <Area type="monotone" dataKey="average" stroke="var(--neon-cyan)" fillOpacity={1} fill="url(#colorAvg)" strokeWidth={2} />
                    </AreaChart>
                </ResponsiveContainer>
            </CardContent>
        </Card>
    );
}

export function AttendanceChart({ data, title, description, dataKey, xAxisKey }: { data?: any[], title?: string, description?: string, dataKey?: string, xAxisKey?: string }) {
    const chartData = data || attendanceData;
    const yKey = dataKey || "rate";
    const xKey = xAxisKey || "day";
    const chartTitle = title || "Weekly Attendance";
    const chartDesc = description || "Overall student attendance rate (%)";

    return (
        <Card className="glass border-white/10 relative overflow-hidden h-[400px] flex flex-col">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-neon-green to-neon-cyan" />
            <CardHeader>
                <CardTitle>{chartTitle}</CardTitle>
                <CardDescription>{chartDesc}</CardDescription>
            </CardHeader>
            <CardContent className="flex-1 pb-4">
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 5, right: 0, left: -25, bottom: 0 }} barSize={32}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                        <XAxis dataKey={xKey} stroke="rgba(255,255,255,0.3)" fontSize={12} tickLine={false} axisLine={false} />
                        <YAxis stroke="rgba(255,255,255,0.3)" fontSize={12} tickLine={false} axisLine={false} />
                        <Tooltip
                            cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                            contentStyle={{ backgroundColor: 'rgba(0,0,0,0.8)', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '8px' }}
                        />
                        <Bar dataKey={yKey} fill="var(--neon-green)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                </ResponsiveContainer>
            </CardContent>
        </Card>
    );
}
