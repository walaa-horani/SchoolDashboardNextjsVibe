"use client";

import { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight, Clock, MapPin, BuildingIcon, Plus, Trash2, Edit2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { format, startOfWeek, endOfWeek, addDays, addWeeks, subWeeks } from "date-fns";
import { createClient } from "@/lib/supabase/client";

const timeSlots = ["08:00", "09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00"];
const colors = ["neon-cyan", "neon-purple", "neon-green", "neon-pink", "neon-yellow"];

export default function StudentSchedulePage() {
    const [currentWeek, setCurrentWeek] = useState(new Date());
    const [schedule, setSchedule] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [userId, setUserId] = useState<string | null>(null);

    // Modal state
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
    const [formData, setFormData] = useState({
        title: "",
        description: "",
        day: format(new Date(), "yyyy-MM-dd"),
        time: "08:00",
        color: "neon-cyan"
    });

    const weekStart = startOfWeek(currentWeek, { weekStartsOn: 1 });
    const weekEnd = endOfWeek(currentWeek, { weekStartsOn: 1 });
    const days = [
        format(weekStart, 'EEEE'),
        format(addDays(weekStart, 1), 'EEEE'),
        format(addDays(weekStart, 2), 'EEEE'),
        format(addDays(weekStart, 3), 'EEEE'),
        format(addDays(weekStart, 4), 'EEEE'),
    ];

    const fetchSchedule = async (currentUid?: string) => {
        setIsLoading(true);
        try {
            const supabase = createClient();
            let uid = currentUid || userId;
            if (!uid) {
                const { data: { user } } = await supabase.auth.getUser();
                if (!user) { setIsLoading(false); return; }
                uid = user.id;
                setUserId(user.id);
            }

            const from = weekStart.toISOString();
            const to = addDays(weekEnd, 1).toISOString(); // Fetch up to the very end of week End
            const res = await fetch(`/api/student/schedule?userId=${uid}&from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`);

            if (!res.ok) { setIsLoading(false); return; }
            const { lessons } = await res.json();

            const mappedSchedule = (lessons || []).map((lesson: any, index: number) => {
                const lessonDate = new Date(lesson.scheduled_at);
                return {
                    id: lesson.id,
                    day: format(lessonDate, 'EEEE'),
                    time: format(lessonDate, 'HH:mm'),
                    class: lesson.title,
                    description: lesson.description || "",
                    room: lesson.isPersonal ? "Personal" : "TBA",
                    teacher: lesson.isPersonal ? "Student" : "Instructor",
                    type: lesson.isPersonal ? "Study" : "Lecture",
                    color: lesson.color || colors[index % colors.length],
                    isPersonal: lesson.isPersonal,
                    rawDate: lesson.scheduled_at,
                };
            });
            setSchedule(mappedSchedule);
        } catch (e) {
            console.error("Schedule fetch error:", e);
        }
        setIsLoading(false);
    };

    useEffect(() => {
        fetchSchedule();
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [currentWeek]);

    const handlePreviousWeek = () => setCurrentWeek(subWeeks(currentWeek, 1));
    const handleNextWeek = () => setCurrentWeek(addWeeks(currentWeek, 1));

    const openModal = (event: any = null) => {
        if (event) {
            const evDate = new Date(event.rawDate);
            setFormData({
                title: event.class,
                description: event.description,
                day: format(evDate, "yyyy-MM-dd"),
                time: format(evDate, "HH:mm"),
                color: event.color
            });
            setSelectedEventId(event.id);
        } else {
            setFormData({ title: "", description: "", day: format(currentWeek, "yyyy-MM-dd"), time: "08:00", color: "neon-cyan" });
            setSelectedEventId(null);
        }
        setIsModalOpen(true);
    };

    const handleSaveEvent = async () => {
        if (!userId) return;
        setIsSaving(true);
        try {
            // Combine day + time
            const dateStr = `${formData.day}T${formData.time}:00`;
            const scheduled_at = new Date(dateStr).toISOString();

            const method = selectedEventId ? "PUT" : "POST";
            const payload = {
                userId,
                id: selectedEventId,
                title: formData.title,
                description: formData.description,
                scheduled_at,
                color: formData.color
            };

            const res = await fetch(`/api/student/schedule`, {
                method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });

            if (res.ok) {
                setIsModalOpen(false);
                fetchSchedule();
            } else {
                const { error } = await res.json();
                alert(`Error saving event: ${error}`);
            }
        } catch (e: any) {
            console.error(e);
            alert("Failed to save event.");
        }
        setIsSaving(false);
    };

    const handleDeleteEvent = async (id: string, e: React.MouseEvent) => {
        e.stopPropagation();
        if (!userId || !confirm("Are you sure you want to delete this event?")) return;
        try {
            const res = await fetch(`/api/student/schedule?userId=${userId}&id=${id}`, {
                method: "DELETE"
            });
            if (res.ok) {
                fetchSchedule();
            }
        } catch (e: any) {
            console.error(e);
        }
    };

    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-white mb-1">Class Schedule</h1>
                    <p className="text-muted-foreground">Your weekly timetable and personal events.</p>
                </div>

                <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2 bg-black/40 border border-white/5 rounded-full px-2 py-1">
                        <Button variant="ghost" size="icon" onClick={handlePreviousWeek} className="h-8 w-8 text-white hover:text-neon-cyan hover:bg-neon-cyan/20 rounded-full">
                            <ChevronLeft className="h-4 w-4" />
                        </Button>
                        <span className="text-sm font-medium text-white min-w-[130px] text-center">
                            {format(weekStart, 'MMM d')} - {format(weekEnd, 'MMM d')}
                        </span>
                        <Button variant="ghost" size="icon" onClick={handleNextWeek} className="h-8 w-8 text-white hover:text-neon-cyan hover:bg-neon-cyan/20 rounded-full">
                            <ChevronRight className="h-4 w-4" />
                        </Button>
                    </div>
                    <Button onClick={() => openModal()} className="bg-neon-cyan text-black hover:bg-neon-cyan/80 font-bold hidden sm:flex">
                        <Plus className="mr-2 h-4 w-4" /> Add Event
                    </Button>
                </div>
            </div>

            <div className="glass rounded-xl border border-white/10 overflow-hidden relative">
                {isLoading && (
                    <div className="absolute inset-0 z-10 bg-black/50 backdrop-blur-sm flex items-center justify-center">
                        <div className="text-neon-cyan animate-pulse">Loading schedule...</div>
                    </div>
                )}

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
                                    <td className="p-4 border-b border-r border-white/10 bg-black/20 text-center text-sm text-white/50 font-mono last:border-b-0 whitespace-nowrap">
                                        {time}
                                    </td>
                                    {days.map(day => {
                                        const session = schedule.find(s => s.day === day && s.time === time);
                                        return (
                                            <td key={`${day}-${time}`} className="p-2 border-b border-r border-white/5 relative last:border-r-0 min-h-[120px] align-top transition-colors hover:bg-white/5">
                                                {session && (
                                                    <div
                                                        onClick={() => session.isPersonal ? openModal(session) : {}}
                                                        className={`h-full w-full rounded-lg bg-black/40 border-l-4 border-white/10 p-3 transition-all group flex flex-col gap-2 relative
                                                        ${session.isPersonal ? 'cursor-pointer hover:bg-white/10' : ''}
                                                        ${session.color === 'neon-cyan' ? 'border-l-neon-cyan hover:shadow-[0_0_15px_rgba(6,182,212,0.2)]' : ''}
                                                        ${session.color === 'neon-purple' ? 'border-l-neon-purple hover:shadow-[0_0_15px_rgba(168,85,247,0.2)]' : ''}
                                                        ${session.color === 'neon-green' ? 'border-l-neon-green hover:shadow-[0_0_15px_rgba(34,197,94,0.2)]' : ''}
                                                        ${session.color === 'neon-pink' ? 'border-l-neon-pink hover:shadow-[0_0_15px_rgba(236,72,153,0.2)]' : ''}
                                                        ${session.color === 'neon-yellow' ? 'border-l-yellow-400 hover:shadow-[0_0_15px_rgba(250,204,21,0.2)]' : ''}
                                                    `}>
                                                        <div className="flex justify-between items-start">
                                                            <span className="font-semibold text-white/90 group-hover:text-white line-clamp-2 leading-tight text-sm">
                                                                {session.class}
                                                            </span>
                                                            {session.isPersonal && (
                                                                <Button
                                                                    variant="ghost"
                                                                    size="icon"
                                                                    className="h-5 w-5 opacity-0 group-hover:opacity-100 text-neon-pink hover:bg-neon-pink/20 absolute top-2 right-2 rounded-full transition-opacity"
                                                                    onClick={(e) => handleDeleteEvent(session.id, e)}
                                                                >
                                                                    <Trash2 className="h-3 w-3" />
                                                                </Button>
                                                            )}
                                                        </div>
                                                        <div className="mt-auto space-y-1.5 pt-4">
                                                            <div className="flex items-center text-xs text-muted-foreground gap-1.5 font-mono">
                                                                <BuildingIcon className="h-3 w-3 text-white/50" />
                                                                {session.room}
                                                            </div>
                                                            <div className="flex items-center justify-between">
                                                                <span className="text-[10px] text-white/50 uppercase tracking-wider">{session.teacher}</span>
                                                                <Badge variant="outline" className={`text-[9px] px-1 py-0 h-4 border-white/10 bg-black/30 ${session.isPersonal ? 'text-neon-cyan' : 'text-white/70'}`}>
                                                                    {session.type}
                                                                </Badge>
                                                            </div>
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
                    <Button 
                        onClick={() => openModal()} 
                        className="w-full bg-neon-cyan text-black hover:bg-neon-cyan/80 font-bold mb-4 lg:hidden"
                    >
                        <Plus className="mr-2 h-4 w-4" /> Add Event
                    </Button>
                    {schedule.length === 0 && !isLoading ? (
                        <div className="text-center py-8 text-muted-foreground">No classes scheduled for this week.</div>
                    ) : (
                        days.map(day => {
                            const daySessions = schedule.filter(s => s.day === day).sort((a, b) => timeSlots.indexOf(a.time) - timeSlots.indexOf(b.time));
                            if (daySessions.length === 0) return null;

                            return (
                                <div key={day} className="space-y-4">
                                    <h3 className="text-xl font-bold text-white border-b border-white/10 pb-2 flex items-center gap-2">
                                        <span className="w-2 h-2 rounded-full bg-white/50" />
                                        {day}
                                    </h3>
                                    <div className="space-y-3">
                                        {daySessions.map((session, idx) => (
                                            <Card key={idx} 
                                                onClick={() => session.isPersonal ? openModal(session) : {}}
                                                className={`glass bg-black/40 border-l-4 border-white/10 pb-0 ${session.isPersonal ? 'cursor-pointer hover:bg-white/5' : ''}
                                                ${session.color === 'neon-cyan' ? 'border-l-neon-cyan' : ''}
                                                ${session.color === 'neon-purple' ? 'border-l-neon-purple' : ''}
                                                ${session.color === 'neon-green' ? 'border-l-neon-green' : ''}
                                                ${session.color === 'neon-pink' ? 'border-l-neon-pink' : ''}
                                                ${session.color === 'neon-yellow' ? 'border-l-yellow-400' : ''}
                                            `}>
                                                <CardContent className="p-4 flex gap-4 pr-10 relative">
                                                    {session.isPersonal && (
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            className="h-8 w-8 text-neon-pink hover:bg-neon-pink/20 absolute top-2 right-2 rounded-full"
                                                            onClick={(e) => handleDeleteEvent(session.id, e)}
                                                        >
                                                            <Trash2 className="h-4 w-4" />
                                                        </Button>
                                                    )}
                                                    <div className="flex flex-col items-center justify-center min-w-[80px] border-r border-white/10 pr-4">
                                                        <span className={`text-sm font-mono text-${session.color}`}>{session.time}</span>
                                                        <Badge variant="outline" className={`mt-2 text-[10px] border-white/20 ${session.isPersonal ? 'text-neon-cyan border-neon-cyan/50' : ''}`}>{session.type}</Badge>
                                                    </div>
                                                    <div className="space-y-1 py-1 flex-1">
                                                        <h4 className="font-semibold text-white leading-tight">{session.class}</h4>
                                                        <div className="flex items-center text-sm text-muted-foreground gap-1.5">
                                                            <MapPin className="h-3.5 w-3.5 text-white/50" />
                                                            {session.room}
                                                        </div>
                                                        <div className="text-xs text-white/50 mt-1">
                                                            Prof. {session.teacher}
                                                        </div>
                                                    </div>
                                                </CardContent>
                                            </Card>
                                        ))}
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>
            </div>

            {/* Add / Edit Event Modal */}
            <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
                <DialogContent className="sm:max-w-[425px] bg-black/95 border-white/10 text-white glass">
                    <DialogHeader>
                        <DialogTitle className="text-xl font-bold flex items-center gap-2">
                            {selectedEventId ? <Edit2 className="w-5 h-5 text-neon-cyan" /> : <Plus className="w-5 h-5 text-neon-cyan" />}
                            {selectedEventId ? "Edit Personal Event" : "Add Personal Event"}
                        </DialogTitle>
                        <DialogDescription className="text-white/60">
                            {selectedEventId ? "Update the details of your scheduled event." : "Add a new study session or personal event to your schedule."}
                        </DialogDescription>
                    </DialogHeader>

                    <div className="grid gap-4 py-4">
                        <div className="grid gap-2">
                            <Label htmlFor="title" className="text-white/80">Event Title</Label>
                            <Input id="title" placeholder="e.g. Math Study Group" className="bg-white/5 border-white/10 text-white focus-visible:ring-neon-cyan"
                                value={formData.title} onChange={e => setFormData({ ...formData, title: e.target.value })} />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="grid gap-2">
                                <Label htmlFor="day" className="text-white/80">Date</Label>
                                <Input id="day" type="date" className="bg-white/5 border-white/10 text-white focus-visible:ring-neon-cyan"
                                    value={formData.day} onChange={e => setFormData({ ...formData, day: e.target.value })} />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="time" className="text-white/80">Time</Label>
                                <Select value={formData.time} onValueChange={val => setFormData({ ...formData, time: val })}>
                                    <SelectTrigger className="bg-white/5 border-white/10 text-white focus:ring-neon-cyan">
                                        <SelectValue placeholder="Select Time" />
                                    </SelectTrigger>
                                    <SelectContent className="glass border-white/10 bg-black text-white">
                                        {timeSlots.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="color" className="text-white/80">Color Priority</Label>
                            <div className="flex gap-2.5">
                                {colors.map(color => (
                                    <button
                                        key={color}
                                        onClick={() => setFormData({ ...formData, color: color })}
                                        className={`w-8 h-8 rounded-full border-2 transition-all 
                                            ${formData.color === color ? 'border-white scale-110 shadow-[0_0_10px_rgba(255,255,255,0.3)]' : 'border-transparent hover:scale-105'}
                                            ${color === 'neon-cyan' ? 'bg-neon-cyan hover:shadow-[0_0_15px_rgba(6,182,212,0.4)]' : ''}
                                            ${color === 'neon-purple' ? 'bg-neon-purple hover:shadow-[0_0_15px_rgba(168,85,247,0.4)]' : ''}
                                            ${color === 'neon-green' ? 'bg-neon-green hover:shadow-[0_0_15px_rgba(34,197,94,0.4)]' : ''}
                                            ${color === 'neon-pink' ? 'bg-neon-pink hover:shadow-[0_0_15px_rgba(236,72,153,0.4)]' : ''}
                                            ${color === 'neon-yellow' ? 'bg-yellow-400 hover:shadow-[0_0_15px_rgba(250,204,21,0.4)]' : ''}
                                        `}
                                    />
                                ))}
                            </div>
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="description" className="text-white/80">Description (optional)</Label>
                            <Input id="description" placeholder="Location, notes, etc." className="bg-white/5 border-white/10 text-white focus-visible:ring-neon-cyan"
                                value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} />
                        </div>
                    </div>

                    <DialogFooter className="sm:justify-end gap-2 border-t border-white/10 pt-4 px-0 bg-transparent flex flex-col sm:flex-row">
                        <Button variant="outline" onClick={() => setIsModalOpen(false)} className="border-white/10 hover:bg-white/5 text-white">
                            Cancel
                        </Button>
                        <Button disabled={!formData.title || isSaving} onClick={handleSaveEvent} className="bg-neon-cyan text-black hover:bg-neon-cyan/80 font-bold px-6">
                            {isSaving ? "Saving..." : "Save Event"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
