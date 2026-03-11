"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

export default function ResetPasswordPage() {
    const router = useRouter();
    const [showPassword, setShowPassword] = useState(false);

    const handleReset = (e: React.FormEvent) => {
        e.preventDefault();
        alert("Password updated (mock)");
        router.push("/auth/signin");
    };

    return (
        <Card className="glass border-white/10 shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-neon-green via-neon-cyan to-neon-purple" />

            <CardHeader className="space-y-1 text-center pt-8">
                <CardTitle className="text-3xl font-bold tracking-tight">
                    Reset Password
                </CardTitle>
                <CardDescription className="text-muted-foreground">
                    Enter your new password below
                </CardDescription>
            </CardHeader>

            <form onSubmit={handleReset}>
                <CardContent className="space-y-4 pt-4">
                    <div className="space-y-2 relative">
                        <Label htmlFor="password" className="text-foreground/80">New Password</Label>
                        <div className="relative">
                            <Lock className="absolute left-3 top-2.5 h-5 w-5 text-muted-foreground" />
                            <Input
                                id="password"
                                type={showPassword ? "text" : "password"}
                                placeholder="••••••••"
                                required
                                className="pl-10 pr-10 bg-background/50 border-white/10 focus-visible:ring-neon-green transition-all"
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

                    <div className="space-y-2 relative">
                        <Label htmlFor="confirm" className="text-foreground/80">Confirm Password</Label>
                        <div className="relative">
                            <Lock className="absolute left-3 top-2.5 h-5 w-5 text-muted-foreground" />
                            <Input
                                id="confirm"
                                type={showPassword ? "text" : "password"}
                                placeholder="••••••••"
                                required
                                className="pl-10 pr-10 bg-background/50 border-white/10 focus-visible:ring-neon-cyan transition-all"
                            />
                        </div>
                    </div>
                </CardContent>

                <CardFooter className="flex flex-col space-y-4 pb-8">
                    <Button
                        type="submit"
                        className="w-full bg-neon-green hover:bg-neon-green/80 text-background font-bold shadow-[0_0_15px_rgba(34,197,94,0.4)] transition-all ease-out hover:shadow-[0_0_25px_rgba(34,197,94,0.6)] hover:-translate-y-0.5"
                    >
                        Update Password
                    </Button>
                </CardFooter>
            </form>
        </Card>
    );
}
