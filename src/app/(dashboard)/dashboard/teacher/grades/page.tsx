"use client";

import { useState, useEffect } from "react";
import { 
    Search, 
    TrendingUp, 
    Award, 
    Users, 
    Filter,
    ArrowUpRight,
    Loader2,
    BookOpen
} from "lucide-react";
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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/client";

export default function TeacherGradesPage() {
    const [searchTerm, setSearchTerm] = useState("");
    const [classes, setClasses] = useState<any[]>([]);
    const [selectedClass, setSelectedClass] = useState<string>("");
    const [studentGrades, setStudentGrades] = useState<any[]>([]);
    
    const [isLoadingClasses, setIsLoadingClasses] = useState(true);
    const [isLoadingGrades, setIsLoadingGrades] = useState(false);

    const supabase = createClient();

    useEffect(() => {
        async function fetchMyClasses() {
            setIsLoadingClasses(true);
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return;

            // Get teacher internal ID
            const { data: teacher } = await supabase
                .from("teachers")
                .select("id")
                .eq("profile_id", user.id)
                .single();

            if (!teacher) {
                setIsLoadingClasses(false);
                return;
            }

            // Fetch classrooms
            const { data, error } = await supabase
                .from("classrooms")
                .select(`id, name`)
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
        async function fetchGradebook() {
            if (!selectedClass) return;
            setIsLoadingGrades(true);

            // Fetch students and their grades for this class
            const { data, error } = await supabase
                .from("students")
                .select(`
                    id,
                    full_name,
                    email,
                    grades ( 
                        score,
                        lessons ( title )
                    )
                `)
                .eq('classroom_id', selectedClass);

            if (!error && data) {
                // Process data to get overall average and performance
                const processed = (data as any[]).map(student => {
                    const scores = student.grades?.map((g: any) => g.score) || [];
                    const average = scores.length > 0 
                        ? scores.reduce((a: number, b: number) => a + b, 0) / scores.length 
                        : 0;
                    
                    return {
                        ...student,
                        average: Math.round(average),
                        submissionCount: scores.length
                    };
                });
                setStudentGrades(processed);
            }
            setIsLoadingGrades(false);
        }
        fetchGradebook();
    }, [selectedClass, supabase]);

    const filteredStudents = studentGrades.filter(s => 
        s.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.email.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const getLetterGrade = (score: number) => {
        if (score >= 90) return "A";
        if (score >= 80) return "B";
        if (score >= 70) return "C";
        if (score >= 60) return "D";
        return "F";
    };

    const getStatus = (score: number) => {
        if (score >= 85) return { label: "Excellent", color: "bg-neon-green/20 text-neon-green border-neon-green/30" };
        if (score >= 70) return { label: "Satisfactory", color: "bg-neon-cyan/20 text-neon-cyan border-neon-cyan/30" };
        return { label: "At Risk", color: "bg-neon-pink/20 text-neon-pink border-neon-pink/30" };
    };

    // Calculate class stats
    const classAvg = studentGrades.length > 0
        ? Math.round(studentGrades.reduce((acc, s) => acc + s.average, 0) / studentGrades.length)
        : 0;
    
    const topPerformer = studentGrades.length > 0
        ? studentGrades.reduce((prev, current) => (prev.average > current.average) ? prev : current)
        : null;

    const passingRate = studentGrades.length > 0
        ? Math.round((studentGrades.filter(s => s.average >= 60).length / studentGrades.length) * 100)
        : 0;

    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-white mb-1">Gradebook</h1>
                    <p className="text-muted-foreground">Comprehensive overview of student performance and grade analytics.</p>
                </div>

                <div className="flex items-center gap-3">
                    <Select value={selectedClass} onValueChange={(val) => val && setSelectedClass(val)} disabled={isLoadingClasses}>
                        <SelectTrigger className="w-[220px] bg-black/20 border-white/10 text-white focus:ring-neon-green shadow-[0_0_10px_rgba(34,197,94,0.1)]">
                            <SelectValue placeholder={isLoadingClasses ? "Loading classes..." : "Select Classroom"} />
                        </SelectTrigger>
                        <SelectContent className="glass border-white/10 bg-black/80 text-white">
                            {classes.map((cls) => (
                                <SelectItem key={cls.id} value={cls.id}>{cls.name}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    <Button variant="outline" className="border-white/10 text-white hover:bg-white/5">
                        <Filter className="mr-2 h-4 w-4" /> Export
                    </Button>
                </div>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card className="glass border-white/5 bg-black/20 relative overflow-hidden group">
                    <div className="absolute inset-0 bg-gradient-to-br from-neon-green/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                    <CardHeader className="pb-2">
                        <CardDescription className="flex justify-between items-center text-white/70">
                            Class Average <TrendingUp className="h-4 w-4 text-neon-green" />
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="text-4xl font-bold text-white mb-1 drop-shadow-[0_0_10px_rgba(34,197,94,0.5)]">
                            {classAvg}%
                        </div>
                        <p className="text-sm text-neon-green mt-2 flex items-center">
                            <ArrowUpRight className="mr-1 h-3 w-3" /> Updated live
                        </p>
                    </CardContent>
                </Card>

                <Card className="glass border-white/5 bg-black/20 relative overflow-hidden group">
                    <div className="absolute inset-0 bg-gradient-to-br from-neon-cyan/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                    <CardHeader className="pb-2">
                        <CardDescription className="flex justify-between items-center text-white/70">
                            Passing Rate <BookOpen className="h-4 w-4 text-neon-cyan" />
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="text-4xl font-bold text-white mb-1 drop-shadow-[0_0_10px_rgba(6,182,212,0.5)]">
                            {passingRate}%
                        </div>
                        <p className="text-sm text-white/50 mt-2">
                            Students with 60% or higher
                        </p>
                    </CardContent>
                </Card>

                <Card className="glass border-white/5 bg-black/20 relative overflow-hidden group">
                    <div className="absolute inset-0 bg-gradient-to-br from-neon-purple/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                    <CardHeader className="pb-2">
                        <CardDescription className="flex justify-between items-center text-white/70">
                            Top Student <Award className="h-4 w-4 text-neon-purple" />
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="text-xl font-bold text-white mb-1 truncate">
                            {topPerformer ? topPerformer.full_name : "N/A"}
                        </div>
                        <p className="text-sm text-neon-purple mt-2">
                            Average Score: {topPerformer ? topPerformer.average : 0}%
                        </p>
                    </CardContent>
                </Card>
            </div>

            {/* Gradebook Table */}
            <div className="glass rounded-xl border border-white/10 overflow-hidden shadow-[0_8px_32px_rgba(0,0,0,0.3)]">
                <div className="p-4 border-b border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 bg-white/5">
                    <div className="relative w-full max-w-sm">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder="Filter students by name or email..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="pl-9 bg-black/20 border-white/10 focus-visible:ring-neon-green text-white"
                        />
                    </div>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground bg-black/20 px-3 py-1.5 rounded-lg border border-white/5">
                        <Users className="h-4 w-4" />
                        <span>{filteredStudents.length} Students enrolled</span>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <Table>
                        <TableHeader className="bg-black/30">
                            <TableRow className="border-white/10 hover:bg-transparent">
                                <TableHead className="text-white">Student Name</TableHead>
                                <TableHead className="text-white hidden md:table-cell">Email</TableHead>
                                <TableHead className="text-center text-white">Assignments</TableHead>
                                <TableHead className="text-center text-white">Average Score</TableHead>
                                <TableHead className="text-center text-white">Grade</TableHead>
                                <TableHead className="text-right text-white">Standing</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {isLoadingGrades ? (
                                <TableRow>
                                    <TableCell colSpan={6} className="text-center py-20">
                                        <div className="flex flex-col items-center gap-2">
                                            <Loader2 className="h-8 w-8 animate-spin text-neon-green" />
                                            <p className="text-muted-foreground">Loading gradebook data...</p>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ) : filteredStudents.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={6} className="text-center py-20 text-muted-foreground">
                                        No students found in this classroom.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                filteredStudents.map((student) => {
                                    const status = getStatus(student.average);
                                    return (
                                        <TableRow key={student.id} className="border-white/5 hover:bg-white/5 group transition-colors">
                                            <TableCell className="font-bold text-white group-hover:text-neon-green transition-colors">
                                                {student.full_name}
                                            </TableCell>
                                            <TableCell className="text-muted-foreground hidden md:table-cell">
                                                {student.email}
                                            </TableCell>
                                            <TableCell className="text-center text-white/70">
                                                {student.submissionCount}
                                            </TableCell>
                                            <TableCell className="text-center">
                                                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-black/40 border border-white/5">
                                                    <div className={`w-2 h-2 rounded-full ${student.average >= 70 ? 'bg-neon-green' : 'bg-neon-pink'}`} />
                                                    <span className="font-mono text-white">{student.average}%</span>
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-center">
                                                <span className={`text-xl font-bold ${
                                                    student.average >= 90 ? 'text-neon-green' : 
                                                    student.average >= 80 ? 'text-neon-cyan' : 
                                                    'text-white'
                                                }`}>
                                                    {getLetterGrade(student.average)}
                                                </span>
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <Badge variant="outline" className={`font-semibold ${status.color}`}>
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
