"use client";

import Link from "next/link";
import { Mail, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

export default function ForgotPasswordPage() {
    const handleReset = (e: React.FormEvent) => {
        e.preventDefault();
        alert("Reset link sent (mock)");
    };

    return (
        <Card className="glass border-white/10 shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-neon-pink via-neon-purple to-neon-cyan" />

            <CardHeader className="space-y-1 text-center pt-8">
                <CardTitle className="text-3xl font-bold tracking-tight">
                    Forgot Password
                </CardTitle>
                <CardDescription className="text-muted-foreground">
                    Enter your email to receive a password reset link
                </CardDescription>
            </CardHeader>

            <form onSubmit={handleReset}>
                <CardContent className="space-y-4 pt-4">
                    <div className="space-y-2 relative">
                        <Label htmlFor="email" className="text-foreground/80">Email address</Label>
                        <div className="relative">
                            <Mail className="absolute left-3 top-2.5 h-5 w-5 text-muted-foreground" />
                            <Input
                                id="email"
                                type="email"
                                placeholder="user@school.edu"
                                required
                                className="pl-10 bg-background/50 border-white/10 focus-visible:ring-neon-pink transition-all"
                            />
                        </div>
                    </div>
                </CardContent>

                <CardFooter className="flex flex-col space-y-4 pb-8">
                    <Button
                        type="submit"
                        className="w-full bg-neon-pink hover:bg-neon-pink/80 text-white font-bold shadow-[0_0_15px_rgba(236,72,153,0.4)] transition-all ease-out hover:shadow-[0_0_25px_rgba(236,72,153,0.6)] hover:-translate-y-0.5"
                    >
                        Send Reset Link
                    </Button>

                    <div className="text-center text-sm text-muted-foreground pt-4">
                        <Link
                            href="/auth/signin"
                            className="flex items-center justify-center gap-2 hover:text-foreground transition-colors"
                        >
                            <ArrowLeft className="h-4 w-4" />
                            Back to Sign In
                        </Link>
                    </div>
                </CardFooter>
            </form>
        </Card>
    );
}
