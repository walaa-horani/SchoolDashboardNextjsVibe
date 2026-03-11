"use client";

import { useState, useEffect, useCallback } from "react";
import { Plus, Search, Trash, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
    Dialog, DialogContent, DialogDescription, DialogFooter,
    DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";
import { createStudent } from "@/lib/actions/admin";

export default function AdminStudentsPage() {
    const [searchTerm, setSearchTerm] = useState("");
    const [isAddOpen, setIsAddOpen] = useState(false);
    const [students, setStudents] = useState<any[]>([]);
    const [classrooms, setClassrooms] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState("");
    const [userId, setUserId] = useState<string | null>(null);
    const [selectedProfileId, setSelectedProfileId] = useState("");
    const [selectedClassroomId, setSelectedClassroomId] = useState("");
    const [profileEmail, setProfileEmail] = useState("");
    const [fullName, setFullName] = useState("");
    const [password, setPassword] = useState("");

    useEffect(() => {
        async function getUser() {
            const supabase = createClient();
            const { data: { user } } = await supabase.auth.getUser();
            if (user) setUserId(user.id);
        }
        getUser();
    }, []);

    const fetchStudents = useCallback(async () => {
        if (!userId) return;
        setIsLoading(true);
        const res = await fetch(`/api/admin/students?userId=${userId}`);
        const data = await res.json();
        if (!res.ok) { setError(data.error || "Failed to load students"); }
        else { setStudents(data); }
        setIsLoading(false);
    }, [userId]);

    const fetchFormData = useCallback(async () => {
        if (!userId) return;
        const res = await fetch(`/api/admin/classrooms?userId=${userId}`);
        const data = await res.json();
        if (res.ok) setClassrooms(data);
    }, [userId]);

    useEffect(() => {
        if (userId) {
            fetchStudents();
            fetchFormData();
        }
    }, [userId, fetchStudents, fetchFormData]);

    const handleAddStudent = async () => {
        if (!profileEmail || !fullName || !password || !selectedClassroomId) {
            setError("Please fill in all fields");
            return;
        }
        setIsSaving(true);
        setError("");

        const formData = new FormData();
        formData.append("email", profileEmail);
        formData.append("password", password);
        formData.append("fullName", fullName);
        formData.append("classroomId", selectedClassroomId);

        const res = await createStudent(formData);
        
        setIsSaving(false);
        if (res?.error) { 
            setError(res.error); 
            return; 
        }
        
        setIsAddOpen(false);
        setProfileEmail("");
        setFullName("");
        setPassword("");
        setSelectedClassroomId("");
        fetchStudents();
    };

    const handleDelete = async (studentId: string) => {
        if (!confirm("Remove this student enrollment?")) return;
        const res = await fetch(`/api/admin/students?userId=${userId}`, {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ studentId }),
        });
        if (res.ok) fetchStudents();
    };

    const filteredStudents = students.filter((s: any) =>
        s.profiles?.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.profiles?.email?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-white mb-1">Students</h1>
                    <p className="text-muted-foreground">Showing {filteredStudents.length} of {students.length} students</p>
                </div>
                <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
                    <DialogTrigger >
                        <Button className="bg-neon-cyan text-black hover:bg-neon-cyan/90">
                            <Plus className="h-4 w-4 mr-2" /> Enroll Student
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="glass border-white/10 text-white">
                        <DialogHeader>
                            <DialogTitle>Enroll Student</DialogTitle>
                            <DialogDescription className="text-gray-400">
                                Create a new student account and assign them to a class.
                            </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4 py-2">
                            <div className="space-y-2">
                                <Label>Full Name</Label>
                                <Input
                                    placeholder="John Doe"
                                    value={fullName}
                                    onChange={e => setFullName(e.target.value)}
                                    className="bg-white/5 border-white/10 text-white"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>Student Email</Label>
                                <Input
                                    type="email"
                                    placeholder="student@school.com"
                                    value={profileEmail}
                                    onChange={e => setProfileEmail(e.target.value)}
                                    className="bg-white/5 border-white/10 text-white"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>Password</Label>
                                <Input
                                    type="password"
                                    placeholder="••••••••"
                                    value={password}
                                    onChange={e => setPassword(e.target.value)}
                                    className="bg-white/5 border-white/10 text-white"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>Classroom</Label>
                                <select
                                    value={selectedClassroomId}
                                    onChange={e => setSelectedClassroomId(e.target.value)}
                                    className="w-full rounded-md bg-white/5 border border-white/10 text-white px-3 py-2 text-sm"
                                >
                                    <option value="">Select classroom</option>
                                    {classrooms.map((c: any) => (
                                        <option key={c.id} value={c.id}>{c.name}</option>
                                    ))}
                                </select>
                            </div>
                            {error && <p className="text-red-400 text-sm">{error}</p>}
                        </div>
                        <DialogFooter>
                            <Button variant="outline" onClick={() => setIsAddOpen(false)} className="border-white/10">Cancel</Button>
                            <Button onClick={handleAddStudent} disabled={isSaving} className="bg-neon-cyan text-black hover:bg-neon-cyan/90">
                                {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null} Enroll
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </div>

            <div className="relative max-w-sm">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                    placeholder="Search students..."
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                    className="pl-9 bg-white/5 border-white/10 text-white placeholder:text-muted-foreground"
                />
            </div>

            <div className="glass rounded-xl border border-white/10 overflow-hidden">
                <Table>
                    <TableHeader>
                        <TableRow className="border-white/10 hover:bg-transparent">
                            <TableHead className="text-gray-400">Name</TableHead>
                            <TableHead className="text-gray-400">Email</TableHead>
                            <TableHead className="text-gray-400">Class</TableHead>
                            <TableHead className="text-gray-400">Enrolled</TableHead>
                            <TableHead className="text-gray-400 text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {isLoading ? (
                            <TableRow>
                                <TableCell colSpan={5} className="text-center py-12 text-muted-foreground">
                                    <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2" />
                                    Loading students...
                                </TableCell>
                            </TableRow>
                        ) : filteredStudents.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={5} className="text-center py-12 text-muted-foreground">
                                    No students found.
                                </TableCell>
                            </TableRow>
                        ) : filteredStudents.map((s: any) => (
                            <TableRow key={s.id} className="border-white/5 hover:bg-white/5">
                                <TableCell className="font-medium text-white">{s.profiles?.full_name || "—"}</TableCell>
                                <TableCell className="text-muted-foreground">{s.profiles?.email || "—"}</TableCell>
                                <TableCell className="text-muted-foreground">{s.classrooms?.name || "Unassigned"}</TableCell>
                                <TableCell className="text-muted-foreground">
                                    {s.created_at ? new Date(s.created_at).toLocaleDateString() : "—"}
                                </TableCell>
                                <TableCell className="text-right">
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        onClick={() => handleDelete(s.id)}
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
