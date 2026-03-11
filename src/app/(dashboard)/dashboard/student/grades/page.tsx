"use client";

import { useState, useEffect } from "react";
import { Download, Award, TrendingUp, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { createClient } from "@/lib/supabase/client";

export default function StudentGradesPage() {
    const [term, setTerm] = useState("Fall 2023");
    const [grades, setGrades] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);



    useEffect(() => {
        async function fetchGrades() {
            setIsLoading(true);
            try {
                const supabase = createClient();
                const { data: { user } } = await supabase.auth.getUser();
                if (!user) { setIsLoading(false); return; }

                const res = await fetch(`/api/student/grades?userId=${user.id}`);

                if (!res.ok) { setIsLoading(false); return; }
                const { grades: rawGrades } = await res.json();

                if (rawGrades && rawGrades.length > 0) {
                    // Group by lesson title (treating each unique lesson as a "course")
                    const lessonMap = new Map<string, { scores: number[]; title: string }>();
                    rawGrades.forEach((g: any) => {
                        const title = g.lessons?.title || "General";
                        if (!lessonMap.has(title)) lessonMap.set(title, { scores: [], title });
                        lessonMap.get(title)!.scores.push(Number(g.score));
                    });

                    const aggregatedGrades = Array.from(lessonMap.values()).map((c, i) => {
                        const avgScore = Math.round(c.scores.reduce((a, b) => a + b, 0) / c.scores.length);
                        let letterGrade = "F"; let points = 0.0;
                        if (avgScore >= 93) { letterGrade = "A";  points = 4.0; }
                        else if (avgScore >= 90) { letterGrade = "A-"; points = 3.7; }
                        else if (avgScore >= 87) { letterGrade = "B+"; points = 3.3; }
                        else if (avgScore >= 83) { letterGrade = "B";  points = 3.0; }
                        else if (avgScore >= 80) { letterGrade = "B-"; points = 2.7; }
                        else if (avgScore >= 77) { letterGrade = "C+"; points = 2.3; }
                        else if (avgScore >= 73) { letterGrade = "C";  points = 2.0; }
                        else if (avgScore >= 70) { letterGrade = "C-"; points = 1.7; }
                        else if (avgScore >= 60) { letterGrade = "D";  points = 1.0; }
                        return {
                            course: c.title,
                            code: `LES-${String(i + 1).padStart(3, "0")}`,
                            teacher: "Instructor",
                            credits: 3,
                            score: avgScore,
                            grade: letterGrade,
                            points,
                        };
                    });
                    setGrades(aggregatedGrades);
                }
            } catch (e) {
                console.error("Grades fetch error:", e);
            }
            setIsLoading(false);
        }
        fetchGrades();
    }, []);

    const totalCredits = grades.reduce((acc, curr) => acc + curr.credits, 0);
    const totalPoints = grades.reduce((acc, curr) => acc + (curr.points * curr.credits), 0);
    const gpa = totalCredits > 0 ? (totalPoints / totalCredits).toFixed(2) : "0.00";

    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-white mb-1">My Grades</h1>
                    <p className="text-muted-foreground">View your academic performance and unofficial transcript.</p>
                </div>

                <div className="flex items-center gap-3">
                    <Select value={term} onValueChange={(val) => val && setTerm(val)}>
                        <SelectTrigger className="w-[180px] bg-black/20 border-white/10 text-white focus:ring-neon-cyan shadow-[0_0_10px_rgba(6,182,212,0.1)]">
                            <SelectValue placeholder="Select Term" />
                        </SelectTrigger>
                        <SelectContent className="glass border-white/10 bg-black/80 text-white">
                            <SelectItem value="Fall 2023">Fall 2023</SelectItem>
                            <SelectItem value="Spring 2023">Spring 2023</SelectItem>
                            <SelectItem value="Fall 2022">Fall 2022</SelectItem>
                        </SelectContent>
                    </Select>

                    <Button variant="outline" className="border-neon-cyan/50 text-neon-cyan hover:bg-neon-cyan/20">
                        <Download className="mr-2 h-4 w-4" /> Transcript
                    </Button>
                </div>
            </div>

            {isLoading ? (
                <div className="flex justify-center items-center py-20 text-muted-foreground">
                    Loading grades...
                </div>
            ) : (
                <>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <Card className="glass border-white/5 bg-black/20 relative overflow-hidden group">
                            <div className="absolute inset-0 bg-gradient-to-br from-neon-purple/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                            <CardHeader className="pb-2">
                                <CardDescription className="flex justify-between items-center text-white/70">
                                    Term GPA <Award className="h-4 w-4 text-neon-purple" />
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <div className="text-4xl font-bold text-white mb-1 drop-shadow-[0_0_10px_rgba(168,85,247,0.5)]">
                                    {gpa}
                                </div>
                                <p className="text-sm text-neon-purple mt-2 flex items-center">
                                    <TrendingUp className="mr-1 h-3 w-3" /> Updated recently
                                </p>
                            </CardContent>
                        </Card>

                        <Card className="glass border-white/5 bg-black/20 relative overflow-hidden group">
                            <div className="absolute inset-0 bg-gradient-to-br from-neon-cyan/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                            <CardHeader className="pb-2">
                                <CardDescription className="flex justify-between items-center text-white/70">
                                    Total Credits <BookOpen className="h-4 w-4 text-neon-cyan" />
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <div className="text-4xl font-bold text-white mb-1 drop-shadow-[0_0_10px_rgba(6,182,212,0.5)]">
                                    {totalCredits}
                                </div>
                                <p className="text-sm text-white/50 mt-2">
                                    Credits earned this term
                                </p>
                            </CardContent>
                        </Card>

                        <Card className="glass border-white/5 bg-black/20 relative overflow-hidden group md:col-span-1 border-neon-green/30 shadow-[0_0_15px_rgba(34,197,94,0.1)]">
                            <div className="absolute inset-0 bg-gradient-to-br from-neon-green/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                            <CardHeader className="pb-2">
                                <CardDescription className="text-white">
                                    Academic Standing
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold text-neon-green mb-1 drop-shadow-[0_0_10px_rgba(34,197,94,0.5)]">
                                    {parseFloat(gpa) >= 3.5 ? 'Honor Roll' : 'Good Standing'}
                                </div>
                                <p className="text-sm text-white/70 mt-2">
                                    Based on current GPA
                                </p>
                            </CardContent>
                        </Card>
                    </div>

                    <div className="glass rounded-xl border border-white/10 overflow-hidden">
                        <div className="p-4 border-b border-white/10 bg-white/5">
                            <h3 className="font-semibold text-white">Course Grades - {term}</h3>
                        </div>

                        <div className="overflow-x-auto">
                            <Table>
                                <TableHeader className="bg-black/30">
                                    <TableRow className="border-white/10 hover:bg-transparent">
                                        <TableHead className="text-white w-[100px]">Code</TableHead>
                                        <TableHead className="text-white">Course Name</TableHead>
                                        <TableHead className="text-white hidden sm:table-cell">Instructor</TableHead>
                                        <TableHead className="text-center text-white">Credits</TableHead>
                                        <TableHead className="text-center text-white">Score</TableHead>
                                        <TableHead className="text-right text-white">Letter Grade</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {grades.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                                                No grades recorded for this term.
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        grades.map((grade, idx) => {
                                            let gradeColor = "text-white";
                                            if (grade.grade.startsWith("A")) gradeColor = "text-neon-green drop-shadow-[0_0_8px_rgba(34,197,94,0.8)]";
                                            else if (grade.grade.startsWith("B")) gradeColor = "text-neon-cyan drop-shadow-[0_0_8px_rgba(6,182,212,0.8)]";
                                            else if (grade.grade.startsWith("C")) gradeColor = "text-neon-purple drop-shadow-[0_0_8px_rgba(168,85,247,0.8)]";

                                            return (
                                                <TableRow key={idx} className="border-white/5 hover:bg-white/5">
                                                    <TableCell className="font-mono text-white/50">{grade.code}</TableCell>
                                                    <TableCell className="font-medium text-white">{grade.course}</TableCell>
                                                    <TableCell className="text-white/70 hidden sm:table-cell">{grade.teacher}</TableCell>
                                                    <TableCell className="text-center text-white/80">{grade.credits}</TableCell>
                                                    <TableCell className="text-center">
                                                        <span className="inline-block px-2 py-1 rounded bg-black/40 border border-white/10 text-white font-mono">
                                                            {grade.score}%
                                                        </span>
                                                    </TableCell>
                                                    <TableCell className={`text-right font-bold text-lg ${gradeColor}`}>
                                                        {grade.grade}
                                                    </TableCell>
                                                </TableRow>
                                            );
                                        })
                                    )}
                                </TableBody>
                            </Table>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}
