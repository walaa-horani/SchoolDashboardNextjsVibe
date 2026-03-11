"use client";

import { Bell, Search, LogOut } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
    DropdownMenuGroup,
} from "@/components/ui/dropdown-menu";
import { useRouter } from "next/navigation";

export function Topbar() {
    const router = useRouter();

    return (
        <header className="h-16 border-b border-white/10 glass flex items-center justify-between px-6 sticky top-0 z-40 bg-background/80 backdrop-blur-xl">
            <div className="flex-1 flex items-center">
                <div className="relative w-full max-w-sm hidden md:flex">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder="Search students, classes..."
                        className="pl-9 bg-black/20 border-white/10 focus-visible:ring-neon-cyan rounded-full h-9"
                    />
                </div>
            </div>

            <div className="flex items-center gap-4">
                <Button variant="ghost" size="icon" className="relative text-muted-foreground hover:text-white rounded-full">
                    <Bell className="h-5 w-5" />
                    <span className="absolute top-2 right-2.5 w-2 h-2 rounded-full bg-neon-pink shadow-[0_0_8px_var(--neon-pink)]" />
                </Button>

                <DropdownMenu>
                    <DropdownMenuTrigger className="relative h-10 w-10 rounded-full border border-neon-cyan/50 p-0 overflow-hidden shadow-[0_0_10px_rgba(0,245,255,0.2)] hover:shadow-[0_0_15px_rgba(0,245,255,0.4)] transition-shadow outline-none focus:ring-2 focus:ring-neon-cyan/50">
                        <Avatar className="h-10 w-10">
                            <AvatarImage src="https://api.dicebear.com/7.x/notionists/svg?seed=Felix" alt="Avatar" />
                            <AvatarFallback>U</AvatarFallback>
                        </Avatar>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="w-56 glass border-white/10 bg-black/60 backdrop-blur-2xl" align="end">
                        <DropdownMenuGroup>
                            <DropdownMenuLabel className="font-normal">
                                <div className="flex flex-col space-y-1">
                                    <p className="text-sm font-medium leading-none text-white">John Doe</p>
                                    <p className="text-xs leading-none text-muted-foreground">john@school.edu</p>
                                </div>
                            </DropdownMenuLabel>
                            <DropdownMenuSeparator className="bg-white/10" />
                            <DropdownMenuItem className="focus:bg-white/10 cursor-pointer">
                                Profile Settings
                            </DropdownMenuItem>
                            <DropdownMenuItem
                                className="text-neon-pink focus:bg-white/10 focus:text-neon-pink cursor-pointer"
                                onClick={() => router.push("/auth/signin")}
                            >
                                <LogOut className="mr-2 h-4 w-4" />
                                <span>Log out</span>
                            </DropdownMenuItem>
                        </DropdownMenuGroup>
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>
        </header>
    );
}
