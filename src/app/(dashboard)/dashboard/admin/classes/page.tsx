"use client";

import { useState, useEffect, useCallback } from "react";
import { Plus, Trash, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
    Dialog, DialogContent, DialogDescription, DialogFooter,
    DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";

export default function AdminClassesPage() {
    const [isAddOpen, setIsAddOpen] = useState(false);
    const [classrooms, setClassrooms] = useState<any[]>([]);
    const [teachers, setTeachers] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState("");
    const [userId, setUserId] = useState<string | null>(null);
    const [newClassName, setNewClassName] = useState("");
    const [newCapacity, setNewCapacity] = useState("30");
    const [selectedTeacherId, setSelectedTeacherId] = useState("");

    useEffect(() => {
        async function getUser() {
            const supabase = createClient();
            const { data: { user } } = await supabase.auth.getUser();
            if (user) setUserId(user.id);
        }
        getUser();
    }, []);

    const fetchClassrooms = useCallback(async () => {
        if (!userId) return;
        setIsLoading(true);
        const res = await fetch(`/api/admin/classrooms?userId=${userId}`);
        if (res.ok) {
            const data = await res.json();
            setClassrooms(data || []);
        }
        setIsLoading(false);
    }, [userId]);

    const fetchTeachers = useCallback(async () => {
        if (!userId) return;
        const res = await fetch(`/api/admin/teachers?userId=${userId}`);
        if (res.ok) {
            const data = await res.json();
            setTeachers(data || []);
        }
    }, [userId]);

    useEffect(() => {
        if (userId) {
            fetchClassrooms();
            fetchTeachers();
        }
    }, [userId, fetchClassrooms, fetchTeachers]);

    const handleAddClass = async () => {
        if (!newClassName.trim()) { setError("Class name is required"); return; }
        setIsSaving(true); setError("");
        const res = await fetch(`/api/admin/classrooms?userId=${userId}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                name: newClassName.trim(),
                teacherId: selectedTeacherId || null,
                capacity: parseInt(newCapacity) || 30,
            }),
        });
        const data = await res.json();
        setIsSaving(false);
        if (!res.ok) { setError(data.error || "Failed to create class"); return; }
        setIsAddOpen(false);
        setNewClassName(""); setNewCapacity("30"); setSelectedTeacherId("");
        fetchClassrooms();
    };

    const handleDelete = async (classroomId: string) => {
        if (!confirm("Delete this classroom? All students in it will be unenrolled.")) return;
        const res = await fetch(`/api/admin/classrooms?userId=${userId}`, {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ classroomId }),
        });
        if (res.ok) fetchClassrooms();
    };

    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-white mb-1">Classes</h1>
                    <p className="text-muted-foreground">{classrooms.length} active classrooms</p>
                </div>
                <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
                    <DialogTrigger >
                        <Button className="bg-neon-cyan text-black hover:bg-neon-cyan/90">
                            <Plus className="h-4 w-4 mr-2" /> Add Class
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="glass border-white/10 text-white">
                        <DialogHeader>
                            <DialogTitle>Create New Class</DialogTitle>
                            <DialogDescription className="text-gray-400">Set up a new classroom and optionally assign a teacher.</DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4 py-2">
                            <div className="space-y-2">
                                <Label>Class Name</Label>
                                <Input value={newClassName} onChange={e => setNewClassName(e.target.value)} placeholder="e.g. Math 101" className="bg-white/5 border-white/10 text-white" />
                            </div>
                            <div className="space-y-2">
                                <Label>Capacity</Label>
                                <Input type="number" value={newCapacity} onChange={e => setNewCapacity(e.target.value)} className="bg-white/5 border-white/10 text-white" />
                            </div>
                            <div className="space-y-2">
                                <Label>Assign Teacher (optional)</Label>
                                <select
                                    value={selectedTeacherId}
                                    onChange={e => setSelectedTeacherId(e.target.value)}
                                    className="w-full rounded-md bg-white/5 border border-white/10 text-white px-3 py-2 text-sm"
                                >
                                    <option value="">No teacher</option>
                                    {teachers.map((t: any) => (
                                        <option key={t.id} value={t.id}>{t.full_name || t.email}</option>
                                    ))}
                                </select>
                            </div>
                            {error && <p className="text-red-400 text-sm">{error}</p>}
                        </div>
                        <DialogFooter>
                            <Button variant="outline" onClick={() => setIsAddOpen(false)} className="border-white/10">Cancel</Button>
                            <Button onClick={handleAddClass} disabled={isSaving} className="bg-neon-cyan text-black hover:bg-neon-cyan/90">
                                {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null} Create
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </div>

            <div className="glass rounded-xl border border-white/10 overflow-hidden">
                <Table>
                    <TableHeader>
                        <TableRow className="border-white/10 hover:bg-transparent">
                            <TableHead className="text-gray-400">Class Name</TableHead>
                            <TableHead className="text-gray-400">Teacher</TableHead>
                            <TableHead className="text-gray-400">Students</TableHead>
                            <TableHead className="text-gray-400">Capacity</TableHead>
                            <TableHead className="text-gray-400 text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {isLoading ? (
                            <TableRow>
                                <TableCell colSpan={5} className="text-center py-12 text-muted-foreground">
                                    <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2" />
                                    Loading classes...
                                </TableCell>
                            </TableRow>
                        ) : classrooms.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={5} className="text-center py-12 text-muted-foreground">No classes found.</TableCell>
                            </TableRow>
                        ) : classrooms.map((c: any) => (
                            <TableRow key={c.id} className="border-white/5 hover:bg-white/5">
                                <TableCell className="font-medium text-white">{c.name}</TableCell>
                                <TableCell className="text-muted-foreground">{c.profiles?.full_name || "Unassigned"}</TableCell>
                                <TableCell className="text-muted-foreground">
                                    {Array.isArray(c.students)
                                        ? c.students[0]?.count ?? 0
                                        : 0}
                                </TableCell>
                                <TableCell className="text-muted-foreground">{c.capacity}</TableCell>
                                <TableCell className="text-right">
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        onClick={() => handleDelete(c.id)}
                                        className="h-8 w-8 text-red-400 hover:text-red-300 hover:bg-red-400/10"
                                    >
                                        <Trash className="h-4 w-4" />
                                    </Button>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
        </div>
    );
}
