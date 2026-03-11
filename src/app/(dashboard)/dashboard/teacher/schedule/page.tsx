"use client";

import { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight, Clock, MapPin, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { format, parseISO, startOfWeek, endOfWeek, addWeeks, subWeeks } from "date-fns";
import { createClient } from "../../../../../../lib/supabase/client";

const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const timeSlots = ["08:00 AM", "09:30 AM", "11:00 AM", "12:30 PM", "02:00 PM", "03:30 PM"];

export default function TeacherSchedulePage() {
    const [currentWeek, setCurrentWeek] = useState(new Date());
    const [schedule, setSchedule] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    const supabase = createClient();

    useEffect(() => {
        async function fetchSchedule() {
            setIsLoading(true);
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) { setIsLoading(false); return; }

            // Get teacher's classrooms
            const { data: classrooms } = await supabase
                .from("classrooms")
                .select("id, name")
                .eq("teacher_id", user.id);

            if (!classrooms || classrooms.length === 0) {
                setIsLoading(false);
                return;
            }

            const classIds = classrooms.map((c: any) => c.id);

            // Fetch all lessons for this teacher's classrooms
            // Filter by scheduled_at between week start and end
            const start = startOfWeek(currentWeek, { weekStartsOn: 1 });
            const end = endOfWeek(currentWeek, { weekStartsOn: 1 });

            const { data, error } = await supabase
                .from("lessons")
                .select(`id, title, scheduled_at, classroom_id, classrooms ( name )`)
                .in("classroom_id", classIds)
                .gte("scheduled_at", start.toISOString())
                .lte("scheduled_at", end.toISOString())
                .order("scheduled_at", { ascending: true });

            if (!error && data) {
                const formattedSchedule = data.map((lesson: any) => {
                    const lessonDate = new Date(lesson.scheduled_at);
                    const dayName = format(lessonDate, "EEEE");
                    const timeString = format(lessonDate, "hh:mm a");
                    const foundSlot = timeSlots.find(t => t >= timeString) || timeSlots[0];
                    return {
                        day: dayName,
                        time: foundSlot,
                        class: (lesson.classrooms as any)?.name || "Unknown Class",
                        topic: lesson.title,
                        room: "TBA",
                        students: 0,
                        type: "Lecture"
                    };
                });
                setSchedule(formattedSchedule);
            }
            setIsLoading(false);
        }
        fetchSchedule();
    }, [currentWeek, supabase]);

    const handlePrevWeek = () => setCurrentWeek(subWeeks(currentWeek, 1));
    const handleNextWeek = () => setCurrentWeek(addWeeks(currentWeek, 1));

    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-white mb-1">My Schedule</h1>
                    <p className="text-muted-foreground">View and manage your weekly classes and appointments.</p>
                </div>

                <div className="flex items-center gap-2 bg-black/40 border border-white/5 rounded-full px-2 py-1">
                    <Button variant="ghost" size="icon" onClick={handlePrevWeek} className="h-8 w-8 text-white hover:text-neon-cyan hover:bg-neon-cyan/20 rounded-full">
                        <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <span className="text-sm font-medium text-white min-w-[120px] text-center">
                        {format(startOfWeek(currentWeek, { weekStartsOn: 1 }), "MMM dd")} - {format(endOfWeek(currentWeek, { weekStartsOn: 1 }), "MMM dd")}
                    </span>
                    <Button variant="ghost" size="icon" onClick={handleNextWeek} className="h-8 w-8 text-white hover:text-neon-cyan hover:bg-neon-cyan/20 rounded-full">
                        <ChevronRight className="h-4 w-4" />
                    </Button>
                </div>
            </div>

            <div className="glass rounded-xl border border-white/10 overflow-hidden">
                {isLoading ? (
                    <div className="flex justify-center items-center py-20 text-muted-foreground">
                        Loading schedule...
                    </div>
                ) : schedule.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-20 text-muted-foreground space-y-4">
                        <p>No lessons scheduled for this week.</p>
                        <Button variant="outline" onClick={() => setCurrentWeek(new Date())} className="border-white/10 text-white hover:bg-white/10">
                            Return to Current Week
                        </Button>
                    </div>
                ) : (
                    <>
                        {/* Desktop View - Grid */}
                        <div className="hidden lg:block overflow-x-auto">
                            <table className="w-full border-collapse">
                                <thead>
                                    <tr>
                                        <th className="p-4 border-b border-r border-white/10 bg-black/40 text-left text-muted-foreground font-medium w-24">
                                            <Clock className="h-4 w-4 mx-auto" />
                                        </th>
                                        {days.map(day => (
                                            <th key={day} className="p-4 border-b border-r border-white/10 bg-black/40 text-center text-white font-medium min-w-[200px] last:border-r-0">
                                                {day}
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {timeSlots.map(time => (
                                        <tr key={time}>
                                            <td className="p-4 border-b border-r border-white/10 bg-black/20 text-center text-sm text-neon-cyan/70 font-mono last:border-b-0 whitespace-nowrap">
                                                {time}
                                            </td>
                                            {days.map(day => {
                                                const session = schedule.find((s: any) => s.day === day && s.time === time);
                                                return (
                                                    <td key={`${day}-${time}`} className="p-2 border-b border-r border-white/5 relative last:border-r-0 min-h-[120px] align-top transition-colors hover:bg-white/5">
                                                        {session && (
                                                            <div className="h-full w-full rounded-lg bg-white/5 border border-white/10 p-3 hover:border-neon-cyan/50 hover:shadow-[0_0_15px_rgba(6,182,212,0.2)] transition-all cursor-pointer group flex flex-col gap-2">
                                                                <div className="flex justify-between items-start">
                                                                    <span className="font-semibold text-white/90 group-hover:text-white line-clamp-2 leading-tight text-sm">
                                                                        {session.class}
                                                                    </span>
                                                                </div>
                                                                <div className="mt-auto space-y-1.5">
                                                                    <div className="text-xs text-white/70 truncate">{session.topic}</div>
                                                                    <div className="flex items-center text-xs text-muted-foreground gap-1.5">
                                                                        <MapPin className="h-3 w-3 text-neon-purple" />
                                                                        {session.room}
                                                                    </div>
                                                                    {session.students > 0 && (
                                                                        <div className="flex items-center justify-between">
                                                                            <div className="flex items-center text-xs text-muted-foreground gap-1.5">
                                                                                <Users className="h-3 w-3 text-neon-green" />
                                                                                {session.students}
                                                                            </div>
                                                                            <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-4 border-white/20 bg-black/50 text-white/70">
                                                                                {session.type}
                                                                            </Badge>
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        )}
                                                    </td>
                                                );
                                            })}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Mobile View - List */}
                        <div className="block lg:hidden p-4 space-y-8">
                            {days.map(day => {
                                const daySessions = schedule.filter((s: any) => s.day === day).sort((a: any, b: any) => timeSlots.indexOf(a.time) - timeSlots.indexOf(b.time));
                                if (daySessions.length === 0) return null;

                                return (
                                    <div key={day} className="space-y-4">
                                        <h3 className="text-xl font-bold text-white border-b border-white/10 pb-2 flex items-center gap-2">
                                            <span className="w-2 h-2 rounded-full bg-neon-cyan shadow-[0_0_8px_rgba(6,182,212,0.8)]" />
                                            {day}
                                        </h3>
                                        <div className="space-y-3">
                                            {daySessions.map((session, idx) => (
                                                <Card key={idx} className="glass border-white/10 bg-black/40">
                                                    <CardContent className="p-4 flex gap-4">
                                                        <div className="flex flex-col items-center justify-center min-w-[80px] border-r border-white/10 pr-4">
                                                            <span className="text-sm font-mono text-neon-cyan">{session.time}</span>
                                                            <Badge variant="outline" className="mt-2 text-[10px] border-white/20">{session.type}</Badge>
                                                        </div>
                                                        <div className="space-y-1 py-1">
                                                            <h4 className="font-semibold text-white leading-tight">{session.class}</h4>
                                                            <div className="text-xs text-white/70">{session.topic}</div>
                                                            <div className="flex items-center text-sm text-muted-foreground gap-1.5">
                                                                <MapPin className="h-3.5 w-3.5 text-neon-purple" />
                                                                {session.room}
                                                            </div>
                                                            {session.students > 0 && (
                                                                <div className="flex items-center text-sm text-muted-foreground gap-1.5">
                                                                    <Users className="h-3.5 w-3.5 text-neon-green" />
                                                                    {session.students} Students
                                                                </div>
                                                            )}
                                                        </div>
                                                    </CardContent>
                                                </Card>
                                            ))}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}
