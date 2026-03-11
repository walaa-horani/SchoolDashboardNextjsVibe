"use client";

import { useState } from "react";
import { User, Mail, Phone, MapPin, Camera, Save, Shield, Key } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export default function ProfilePage() {
    const [isSaving, setIsSaving] = useState(false);

    const handleSave = () => {
        setIsSaving(true);
        setTimeout(() => setIsSaving(false), 1000);
    };

    return (
        <div className="space-y-6 max-w-5xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div>
                <h1 className="text-3xl font-bold tracking-tight text-white mb-1">Account Profile</h1>
                <p className="text-muted-foreground">Manage your personal information and security settings.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Left Column - Profile Card */}
                <div className="md:col-span-1 space-y-6">
                    <Card className="glass border-white/10 bg-black/40">
                        <CardContent className="pt-6 flex flex-col items-center">
                            <div className="relative group cursor-pointer">
                                <Avatar className="h-32 w-32 border-4 border-black ring-2 ring-neon-cyan shadow-[0_0_20px_rgba(6,182,212,0.4)] transition-all duration-300">
                                    <AvatarImage src="/avatars/01.png" alt="Profile" />
                                    <AvatarFallback className="bg-gradient-to-br from-neon-purple to-neon-cyan text-4xl text-white">AD</AvatarFallback>
                                </Avatar>
                                <div className="absolute inset-0 bg-black/60 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                    <Camera className="h-8 w-8 text-white" />
                                </div>
                            </div>
                            <h2 className="mt-4 text-xl font-bold text-white">Admin User</h2>
                            <p className="text-neon-cyan font-mono text-sm">Administrator</p>

                            <div className="w-full mt-6 space-y-3">
                                <div className="flex items-center text-sm text-white/70">
                                    <Mail className="h-4 w-4 mr-3 text-white/40" />
                                    admin@school.edu
                                </div>
                                <div className="flex items-center text-sm text-white/70">
                                    <Phone className="h-4 w-4 mr-3 text-white/40" />
                                    +1 (555) 123-4567
                                </div>
                                <div className="flex items-center text-sm text-white/70">
                                    <MapPin className="h-4 w-4 mr-3 text-white/40" />
                                    New York, USA
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Right Column - Settings Tabs */}
                <div className="md:col-span-2">
                    <Tabs defaultValue="personal" className="space-y-6">
                        <TabsList className="bg-black/40 border border-white/5 p-1 rounded-xl h-auto w-full justify-start overflow-x-auto gap-2">
                            <TabsTrigger value="personal" className="rounded-lg data-[state=active]:bg-white/10 data-[state=active]:text-white px-6 py-2">
                                <User className="h-4 w-4 mr-2" /> Personal Info
                            </TabsTrigger>
                            <TabsTrigger value="security" className="rounded-lg data-[state=active]:bg-white/10 data-[state=active]:text-white px-6 py-2">
                                <Shield className="h-4 w-4 mr-2" /> Security
                            </TabsTrigger>
                        </TabsList>

                        <TabsContent value="personal" className="mt-0">
                            <Card className="glass border-white/10 bg-black/20">
                                <CardHeader>
                                    <CardTitle className="text-white">Personal Information</CardTitle>
                                    <CardDescription>Update your profile details and contact information.</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-6">
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                            <Label htmlFor="firstName">First Name</Label>
                                            <Input id="firstName" defaultValue="Admin" className="bg-black/40 border-white/10 focus-visible:ring-neon-cyan text-white" />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="lastName">Last Name</Label>
                                            <Input id="lastName" defaultValue="User" className="bg-black/40 border-white/10 focus-visible:ring-neon-cyan text-white" />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="email">Email Address</Label>
                                            <Input id="email" type="email" defaultValue="admin@school.edu" className="bg-black/40 border-white/10 focus-visible:ring-neon-cyan text-white" />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="phone">Phone Number</Label>
                                            <Input id="phone" type="tel" defaultValue="+1 (555) 123-4567" className="bg-black/40 border-white/10 focus-visible:ring-neon-cyan text-white" />
                                        </div>
                                        <div className="space-y-2 sm:col-span-2">
                                            <Label htmlFor="bio">Bio</Label>
                                            <Input id="bio" defaultValue="System Administrator for the institution." className="bg-black/40 border-white/10 focus-visible:ring-neon-cyan text-white" />
                                        </div>
                                    </div>

                                    <div className="flex justify-end pt-4 border-t border-white/10">
                                        <Button onClick={handleSave} disabled={isSaving} className="bg-neon-cyan text-black hover:bg-neon-cyan/80 shadow-[0_0_15px_rgba(6,182,212,0.4)]">
                                            {isSaving ? "Saving..." : <><Save className="mr-2 h-4 w-4" /> Save Changes</>}
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        </TabsContent>

                        <TabsContent value="security" className="mt-0">
                            <Card className="glass border-white/10 bg-black/20">
                                <CardHeader>
                                    <CardTitle className="text-white">Security Settings</CardTitle>
                                    <CardDescription>Manage your password and authentication settings.</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-6">
                                    <div className="space-y-4">
                                        <div className="space-y-2">
                                            <Label htmlFor="currentPassword">Current Password</Label>
                                            <Input id="currentPassword" type="password" className="bg-black/40 border-white/10 focus-visible:ring-neon-purple text-white" />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="newPassword">New Password</Label>
                                            <Input id="newPassword" type="password" className="bg-black/40 border-white/10 focus-visible:ring-neon-purple text-white" />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="confirmPassword">Confirm New Password</Label>
                                            <Input id="confirmPassword" type="password" className="bg-black/40 border-white/10 focus-visible:ring-neon-purple text-white" />
                                        </div>
                                    </div>

                                    <div className="flex justify-end pt-4 border-t border-white/10">
                                        <Button onClick={handleSave} disabled={isSaving} className="bg-neon-purple text-white hover:bg-neon-purple/80 shadow-[0_0_15px_rgba(168,85,247,0.4)]">
                                            {isSaving ? "Updating..." : <><Key className="mr-2 h-4 w-4" /> Update Password</>}
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        </TabsContent>

                    </Tabs>
                </div>
            </div>
        </div>
    );
}
