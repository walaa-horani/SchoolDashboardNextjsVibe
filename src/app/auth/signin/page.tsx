"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Lock, Mail, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { signIn } from "@/lib/actions/auth";

export default function SignInPage() {
    const [showPassword, setShowPassword] = useState(false);
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState("");

    const handleSignIn = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError("");

        const formData = new FormData();
        formData.append("email", email);
        formData.append("password", password);

        const result = await signIn(formData);

        if (result?.error) {
            setError(result.error);
            setIsLoading(false);
        } else {
            // Sign in successful, result will redirect via server action
        }
    };

    return (
        <Card className="glass border-white/10 shadow-2xl relative overflow-hidden">
            {/* Top neon line accent */}
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-neon-cyan via-neon-purple to-neon-pink" />

            <CardHeader className="space-y-1 text-center pt-8">
                <CardTitle className="text-3xl font-bold tracking-tight">
                    Welcome back
                </CardTitle>
                <CardDescription className="text-muted-foreground">
                    Enter your credentials to access the <span className="neon-text font-semibold">Neon Edu</span> portal
                </CardDescription>
            </CardHeader>

            <form onSubmit={handleSignIn}>
                <CardContent className="space-y-4 pt-4">
                    <div className="space-y-2 relative">
                        <Label htmlFor="email" className="text-foreground/80">Email address</Label>
                        <div className="relative">
                            <Mail className="absolute left-3 top-2.5 h-5 w-5 text-muted-foreground" />
                            <Input
                                id="email"
                                type="email"
                                placeholder="teacher@school.edu"
                                required
                                className="pl-10 bg-background/50 border-white/10 focus-visible:ring-neon-cyan transition-all"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                disabled={isLoading}
                            />
                        </div>
                    </div>

                    <div className="space-y-2 relative">
                        <div className="flex items-center justify-between">
                            <Label htmlFor="password" className="text-foreground/80">Password</Label>
                            <Link
                                href="/auth/forgot-password"
                                className="text-xs text-neon-cyan hover:text-neon-cyan/80 hover:underline transition-colors"
                            >
                                Forgot password?
                            </Link>
                        </div>
                        <div className="relative">
                            <Lock className="absolute left-3 top-2.5 h-5 w-5 text-muted-foreground" />
                            <Input
                                id="password"
                                type={showPassword ? "text" : "password"}
                                placeholder="••••••••"
                                required
                                className="pl-10 pr-10 bg-background/50 border-white/10 focus-visible:ring-neon-purple transition-all"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                disabled={isLoading}
                            />
                            <button
                                type="button"
                                className="absolute right-3 top-2.5 text-muted-foreground hover:text-foreground transition-colors"
                                onClick={() => setShowPassword(!showPassword)}
                            >
                                {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                            </button>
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
                        className="w-full bg-neon-cyan hover:bg-neon-cyan/80 text-background font-bold shadow-[0_0_15px_rgba(0,245,255,0.4)] transition-all ease-out hover:shadow-[0_0_25px_rgba(0,245,255,0.6)] hover:-translate-y-0.5"
                    >
                        {isLoading ? (
                            <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Signing in...</>
                        ) : (
                            "Sign In"
                        )}
                    </Button>

                    <div className="text-center text-sm text-muted-foreground">
                        Don&apos;t have an account?{" "}
                        <Link
                            href="/auth/signup"
                            className="text-neon-purple hover:text-neon-purple/80 font-medium hover:underline transition-colors"
                        >
                            Sign Up
                        </Link>
                    </div>
                </CardFooter>
            </form>
        </Card>
    );
}
