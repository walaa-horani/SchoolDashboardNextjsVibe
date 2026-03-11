"use client";

import { useState, useEffect } from "react";
import { Search, Plus, Save, Users, GraduationCap, Check, X, Loader2, BookOpen, History } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { createClient } from "../../../../../../lib/supabase/client";

export default function TeacherClassesPage() {
    const [searchTerm, setSearchTerm] = useState("");
    const [classes, setClasses] = useState<any[]>([]);
    const [selectedClass, setSelectedClass] = useState<string>("");
    const [students, setStudents] = useState<any[]>([]);
    const [scores, setScores] = useState<Record<string, number>>({});

    const [isLoadingClasses, setIsLoadingClasses] = useState(true);
    const [isLoadingStudents, setIsLoadingStudents] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [saved, setSaved] = useState(false);

    const [enrollEmail, setEnrollEmail] = useState("");
    const [foundStudent, setFoundStudent] = useState<any>(null);
    const [isSearching, setIsSearching] = useState(false);
    const [isEnrolling, setIsEnrolling] = useState(false);

    const supabase = createClient();

    useEffect(() => {
        async function fetchMyClasses() {
            setIsLoadingClasses(true);
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return;

            // First, get the profile and its role
            const { data: profile } = await supabase
                .from("profiles")
                .select("role")
                .eq("id", user.id)
                .single();

            console.log("Current user role:", (profile as any)?.role);

            if ((profile as any)?.role === 'admin') {
                // If admin, fetch all classrooms
                const { data, error } = await supabase
                    .from("classrooms")
                    .select(`id, name, students(count)`);

                if (!error && data) {
                    setClasses(data as any[]);
                    if (data.length > 0) setSelectedClass((data[0] as any).id);
                }
                setIsLoadingClasses(false);
                return;
            }

            // Otherwise, get the teacher's internal ID
            const { data: teacher } = await supabase
                .from("teachers")
                .select("id")
                .eq("profile_id", user.id)
                .single();

            if (!teacher) {
                console.warn("Teacher record not found for profile:", user.id);
                // Last resort: if they are a teacher but missing record, 
                // we've already synced the DB so they should just refresh
                setIsLoadingClasses(false);
                return;
            }

            // Fetch classrooms using the teacher's internal ID
            const { data, error } = await supabase
                .from("classrooms")
                .select(`id, name, students(count)`)
                .eq('teacher_id', (teacher as any).id);

            if (!error && data) {
                setClasses(data as any[]);
                if (data.length > 0) setSelectedClass((data[0] as any).id);
            }
            setIsLoadingClasses(false);
        }
        fetchMyClasses();
    }, [supabase]);

    useEffect(() => {
        async function fetchStudents() {
            if (!selectedClass) return;
            setIsLoadingStudents(true);

            // Get students and their grades for this class
            const { data: studentData, error: studentError } = await supabase
                .from("students")
                .select(`
                    id,
                    full_name,
                    email,
                    profile_id,
                    grades ( score )
                `)
                .eq('classroom_id', selectedClass);

            if (!studentError && studentData) {
                const typedStudents = studentData as any[];
                setStudents(typedStudents);
                const initialScores: Record<string, number> = {};
                typedStudents.forEach((s) => {
                    const avg = s.grades && s.grades.length > 0
                        ? s.grades.reduce((a: number, g: any) => a + g.score, 0) / s.grades.length
                        : 0;
                    initialScores[s.id] = Math.round(avg);
                });
                setScores(initialScores);
            }
            setIsLoadingStudents(false);
        }
        fetchStudents();
    }, [selectedClass, supabase]);

    const handleScoreChange = (studentId: string, val: string) => {
        const num = Math.min(100, Math.max(0, parseInt(val, 10) || 0));
        setScores(prev => ({
            ...prev,
            [studentId]: num
        }));
    };

    const handleSaveGrades = async () => {
        setIsSaving(true);
        try {
            // Fetch the first lesson in this classroom to assign grades to
            // In a real app, you'd have a lesson selector
            const { data: lesson } = await supabase
                .from('lessons')
                .select('id')
                .eq('classroom_id', selectedClass)
                .limit(1)
                .single();

            if (!lesson) {
                alert("Please add a lesson to this class first before grading.");
                setIsSaving(false);
                return;
            }

            // Create upsert operations for each student
            const gradeUpserts = Object.entries(scores).map(([studentId, score]) => ({
                student_id: studentId,
                lesson_id: (lesson as any).id,
                score: score
            }));

            const { error } = await supabase
                .from('grades')
                .upsert(gradeUpserts as any, { onConflict: 'student_id,lesson_id' });

            if (error) throw error;

            setSaved(true);
            setTimeout(() => setSaved(false), 3000);
        } catch (error: any) {
            console.error("Error saving grades:", error);
            alert("Error saving grades: " + error.message);
        } finally {
            setIsSaving(false);
        }
    };

    const handleSearchStudent = async () => {
        if (!enrollEmail) return;
        setIsSearching(true);
        setFoundStudent(null);

        const { data: profile, error } = await supabase
            .from('profiles')
            .select('id, full_name, email')
            .eq('email', enrollEmail)
            .single();

        if (error) {
            alert("Student not found.");
        } else {
            setFoundStudent(profile);
        }
        setIsSearching(false);
    };

    const handleEnrollStudent = async () => {
        if (!foundStudent) return;
        if (!selectedClass) {
            alert("Please select a classroom from the dropdown first.");
            return;
        }
        setIsEnrolling(true);

        const { data: newStudent, error } = await supabase
            .from('students')
            .upsert({
                profile_id: foundStudent.id,
                classroom_id: selectedClass,
                full_name: foundStudent.full_name,
                email: foundStudent.email
            } as any, { 
                onConflict: 'profile_id',
                ignoreDuplicates: false 
            })
            .select()
            .single();

        if (error) {
            alert("Error adding student: " + error.message);
        } else {
            // Save info for alert before clearing state
            const studentName = foundStudent.full_name;
            
            setEnrollEmail("");
            setFoundStudent(null);

            // Add to local state if not already there, or update if it was elsewhere
            if (newStudent) {
                const studentId = (newStudent as any).id;
                setStudents(prev => {
                    const exists = prev.find((s: any) => s.id === studentId);
                    if (exists) return prev; // Already in this class list
                    return [...prev, newStudent as any];
                });
                setScores(prev => ({ ...prev, [studentId]: prev[studentId] || 0 }));
            }
            alert(`Student ${studentName} has been enrolled successfully!`);
        }
        setIsEnrolling(false);
    };

    const filteredStudents = students.filter((s: any) =>
        s.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.email?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const getLetterGrade = (score: number) => {
        if (score >= 90) return "A";
        if (score >= 80) return "B";
        if (score >= 70) return "C";
        if (score >= 60) return "D";
        return "F";
    };

    const getStatus = (score: number) => {
        if (score >= 90) return { label: "Excellent", color: "bg-neon-green/20 text-neon-green border-neon-green/30" };
        if (score >= 75) return { label: "Good", color: "bg-neon-cyan/20 text-neon-cyan border-neon-cyan/30" };
        return { label: "Warning", color: "bg-neon-pink/20 text-neon-pink border-neon-pink/30" };
    };

    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-white mb-1">My Classes & Grading</h1>
                    <p className="text-muted-foreground">Manage your assigned classes, input grades, and track performance.</p>
                </div>

                <div className="flex items-center gap-3">
                    <Select value={selectedClass} onValueChange={(val) => val && setSelectedClass(val)} disabled={isLoadingClasses}>
                        <SelectTrigger className="w-[200px] bg-black/20 border-white/10 text-white focus:ring-neon-purple shadow-[0_0_10px_rgba(168,85,247,0.1)]">
                            <SelectValue placeholder={isLoadingClasses ? "Loading..." : "Select Class"} />
                        </SelectTrigger>
                        <SelectContent className="glass border-white/10 bg-black/80 text-white">
                            {classes.map((cls) => (
                                <SelectItem key={cls.id} value={cls.id}>
                                    {cls.name} ({cls.students?.[0]?.count || 0})
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>

                    <Button
                        className={`min-w-[140px] font-bold transition-all ${saved
                            ? "bg-neon-green text-black hover:bg-neon-green/80 shadow-[0_0_15px_rgba(34,197,94,0.4)]"
                            : "bg-neon-purple text-white hover:bg-neon-purple/80 shadow-[0_0_15px_rgba(168,85,247,0.4)]"
                            }`}
                        onClick={handleSaveGrades}
                        disabled={isSaving || !selectedClass}
                    >
                        {isSaving ? (
                            <span className="animate-pulse">Saving...</span>
                        ) : saved ? (
                            <><Check className="mr-2 h-4 w-4" /> Saved</>
                        ) : (
                            <><Save className="mr-2 h-4 w-4" /> Save Grades</>
                        )}
                    </Button>
                </div>
            </div>

            {/* Student Enrollment Section */}
            <div className="glass p-6 rounded-xl border border-white/10 space-y-4 shadow-[0_8px_32px_rgba(0,0,0,0.3)]">
                <h3 className="text-xl font-bold text-white flex items-center gap-2">
                    <Users className="h-5 w-5 text-neon-cyan" /> Enroll New Student
                </h3>
                <div className="flex flex-col sm:flex-row gap-3">
                    <div className="flex-1 relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder="Find student by email (e.g. student1@school.com)..."
                            value={enrollEmail}
                            onChange={(e) => setEnrollEmail(e.target.value)}
                            className="pl-9 bg-black/40 border-white/10 text-white focus-visible:ring-neon-cyan"
                            onKeyDown={(e) => e.key === 'Enter' && handleSearchStudent()}
                        />
                    </div>
                    <Button
                        onClick={handleSearchStudent}
                        disabled={isSearching || !enrollEmail}
                        className="bg-neon-cyan text-black hover:bg-neon-cyan/80 font-bold"
                    >
                        {isSearching ? <Loader2 className="h-4 w-4 animate-spin" /> : "Search Student"}
                    </Button>
                </div>

                {foundStudent && (
                    <div className="animate-in fade-in slide-in-from-top-2 flex items-center justify-between p-4 rounded-lg bg-green-500/10 border border-green-500/20">
                        <div>
                            <p className="text-white font-bold">{foundStudent.full_name}</p>
                            <p className="text-sm text-muted-foreground">{foundStudent.email}</p>
                        </div>
                        <Button
                            onClick={handleEnrollStudent}
                            disabled={isEnrolling}
                            className="bg-neon-green text-black hover:bg-neon-green/80 font-bold min-w-[130px]"
                        >
                            {isEnrolling ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                                <><Plus className="mr-2 h-4 w-4" /> Add to Class</>
                            )}
                        </Button>
                    </div>
                )}
                <p className="text-xs text-muted-foreground">Search for a student profile by email to verify their identity before enrolling them.</p>
            </div>

            <div className="glass rounded-xl border border-white/10 overflow-hidden">
                <div className="p-4 border-b border-white/10 flex items-center justify-between bg-white/5">
                    <div className="relative w-full max-w-sm">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder="Search student..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="pl-9 bg-black/20 border-white/10 focus-visible:ring-neon-purple w-full text-white"
                        />
                    </div>
                    <Button variant="outline" size="sm" className="hidden sm:flex border-white/10 text-white hover:bg-white/10">
                        <History className="mr-2 h-4 w-4" /> History
                    </Button>
                </div>

                <div className="overflow-x-auto">
                    <Table>
                        <TableHeader className="bg-black/30">
                            <TableRow className="border-white/10 hover:bg-transparent">
                                <TableHead className="text-white w-[100px]">ID</TableHead>
                                <TableHead className="text-white">Student Name</TableHead>
                                <TableHead className="text-center text-white w-[120px]">Score (0-100)</TableHead>
                                <TableHead className="text-center text-white w-[100px]">Grade</TableHead>
                                <TableHead className="text-right text-white">Status</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {isLoadingStudents ? (
                                <TableRow>
                                    <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                                        Loading students...
                                    </TableCell>
                                </TableRow>
                            ) : filteredStudents.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                                        No students found in this class.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                filteredStudents.map((student: any) => {
                                    const score = scores[student.id] || 0;
                                    const status = getStatus(score);
                                    const mockAttendance = 90; // mock attendance for UI purposes

                                    return (
                                        <TableRow key={student.id} className="border-white/5 hover:bg-white/5 data-[state=selected]:bg-white/10">
                                            <TableCell className="font-mono text-neon-cyan/80">{student.id.split('-')[0]}</TableCell>
                                            <TableCell className="font-medium text-white">{student.full_name || 'Unnamed'}</TableCell>
                                            <TableCell className="text-center">
                                                <Input
                                                    type="number"
                                                    value={score}
                                                    onChange={(e) => handleScoreChange(student.id, e.target.value)}
                                                    className="w-20 text-center mx-auto bg-black/40 border-white/10 focus-visible:ring-neon-purple text-white [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                                    min={0} max={100}
                                                />
                                            </TableCell>
                                            <TableCell className="text-center font-bold text-white">
                                                {getLetterGrade(score)}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <Badge variant="outline" className={`font-medium border ${status.color}`}>
                                                    {status.label}
                                                </Badge>
                                            </TableCell>
                                        </TableRow>
                                    );
                                })
                            )}
                        </TableBody>
                    </Table>
                </div>
            </div>
        </div>
    );
}
