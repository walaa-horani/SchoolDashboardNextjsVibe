"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, Mail, User, ShieldCheck, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { signUp } from "@/lib/actions/auth";

export default function SignUpPage() {
    const router = useRouter();
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState("");
    const [formData, setFormData] = useState({
        name: "",
        email: "",
        password: "",
        role: "student" as const,
    });

    const handleSignUp = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError("");

        const submitData = new FormData();
        submitData.append("fullName", formData.name);
        submitData.append("email", formData.email);
        submitData.append("password", formData.password);
        submitData.append("role", formData.role);

        const result = await signUp(submitData);

        if (result?.error) {
            setError(result.error);
            setIsLoading(false);
        } else {
            // Sign up successful, result will redirect via server action
        }
    };

    return (
        <Card className="glass border-white/10 shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-neon-purple via-neon-cyan to-neon-green" />

            <CardHeader className="space-y-1 text-center pt-8">
                <CardTitle className="text-3xl font-bold tracking-tight">
                    Create an Account
                </CardTitle>
                <CardDescription className="text-muted-foreground">
                    Join the <span className="neon-text font-semibold">Neon Edu</span> network
                </CardDescription>
            </CardHeader>

            <form onSubmit={handleSignUp}>
                <CardContent className="space-y-4 pt-4">
                    <div className="space-y-2 relative">
                        <Label htmlFor="name" className="text-foreground/80">Full Name</Label>
                        <div className="relative">
                            <User className="absolute left-3 top-2.5 h-5 w-5 text-muted-foreground" />
                            <Input
                                id="name"
                                placeholder="John Doe"
                                required
                                disabled={isLoading}
                                className="pl-10 bg-background/50 border-white/10 focus-visible:ring-neon-purple transition-all"
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            />
                        </div>
                    </div>

                    <div className="space-y-2 relative">
                        <Label htmlFor="email" className="text-foreground/80">Email address</Label>
                        <div className="relative">
                            <Mail className="absolute left-3 top-2.5 h-5 w-5 text-muted-foreground" />
                            <Input
                                id="email"
                                type="email"
                                placeholder="john@school.edu"
                                required
                                disabled={isLoading}
                                className="pl-10 bg-background/50 border-white/10 focus-visible:ring-neon-cyan transition-all"
                                value={formData.email}
                                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                            />
                        </div>
                    </div>

                    <div className="space-y-2 relative">
                        <Label htmlFor="role" className="text-foreground/80">Select Role</Label>
                        <Select 
                            onValueChange={(val) => setFormData({ ...formData, role: val as any })} 
                            defaultValue={formData.role}
                            disabled={isLoading}
                            required
                        >
                            <SelectTrigger className="bg-background/50 border-white/10 focus:ring-neon-green">
                                <div className="flex items-center gap-2">
                                    <ShieldCheck className="h-4 w-4 text-muted-foreground" />
                                    <SelectValue placeholder="Choose your role..." />
                                </div>
                            </SelectTrigger>
                            <SelectContent className="bg-popover border-white/10 text-foreground">
                                <SelectItem value="student">Student</SelectItem>
                                <SelectItem value="teacher">Teacher</SelectItem>
                                <SelectItem value="admin">Administrator</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-2 relative">
                        <Label htmlFor="password" className="text-foreground/80">Password</Label>
                        <div className="relative">
                            <Lock className="absolute left-3 top-2.5 h-5 w-5 text-muted-foreground" />
                            <Input
                                id="password"
                                type="password"
                                placeholder="••••••••"
                                required
                                disabled={isLoading}
                                className="pl-10 bg-background/50 border-white/10 focus-visible:ring-neon-purple transition-all"
                                value={formData.password}
                                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                            />
                        </div>
                    </div>

                    {error && (
                        <div className="text-red-400 text-sm bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
                            {error}
                        </div>
                    )}
                </CardContent>

                <CardFooter className="flex flex-col space-y-4 pb-8">
                    <Button
                        type="submit"
                        disabled={isLoading}
                        className="w-full bg-neon-purple hover:bg-neon-purple/80 text-white font-bold shadow-[0_0_15px_rgba(168,85,247,0.4)] transition-all ease-out hover:shadow-[0_0_25px_rgba(168,85,247,0.6)] hover:-translate-y-0.5"
                    >
                        {isLoading ? (
                            <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Creating Account...</>
                        ) : (
                            "Create Account"
                        )}
                    </Button>

                    <div className="text-center text-sm text-muted-foreground">
                        Already have an account?{" "}
                        <Link
                            href="/auth/signin"
                            className="text-neon-cyan hover:text-neon-cyan/80 font-medium hover:underline transition-colors"
                        >
                            Sign In
                        </Link>
                    </div>
                </CardFooter>
            </form>
        </Card>
    );
}
