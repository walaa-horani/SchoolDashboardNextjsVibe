"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
    LayoutDashboard,
    Users,
    BookOpen,
    GraduationCap,
    BarChart3,
    Calendar,
    FileText,
    UserCircle
} from "lucide-react";
import { cn } from "@/lib/utils";

const adminLinks = [
    { name: "Overview", href: "/dashboard/admin", icon: LayoutDashboard },
    { name: "Students", href: "/dashboard/admin/students", icon: GraduationCap },
    { name: "Teachers", href: "/dashboard/admin/teachers", icon: Users },
    { name: "Classes", href: "/dashboard/admin/classes", icon: BookOpen },
    { name: "Analytics", href: "/dashboard/admin/analytics", icon: BarChart3 },
];

const teacherLinks = [
    { name: "Overview", href: "/dashboard/teacher", icon: LayoutDashboard },
    { name: "My Classes", href: "/dashboard/teacher/classes", icon: BookOpen },
    { name: "Grades", href: "/dashboard/teacher/grades", icon: FileText },
    { name: "Schedule", href: "/dashboard/teacher/schedule", icon: Calendar },
];

const studentLinks = [
    { name: "Overview", href: "/dashboard/student", icon: LayoutDashboard },
    { name: "My Grades", href: "/dashboard/student/grades", icon: FileText },
    { name: "My Schedule", href: "/dashboard/student/schedule", icon: Calendar },
    { name: "Profile", href: "/dashboard/student/profile", icon: UserCircle },
];

export function Sidebar() {
    const pathname = usePathname();

    // Determine role based on URL for mock purposes
    let links = studentLinks;
    let roleColor = "neon-cyan";
    let roleName = "Student";

    if (pathname.includes("/admin")) {
        links = adminLinks;
        roleColor = "neon-purple";
        roleName = "Admin";
    } else if (pathname.includes("/teacher")) {
        links = teacherLinks;
        roleColor = "neon-green";
        roleName = "Teacher";
    }

    return (
        <aside className="w-64 border-r border-white/10 glass hidden md:flex flex-col h-full bg-background/80 relative z-20">
            <div className="h-16 flex items-center px-6 border-b border-white/10">
                <div className="flex items-center gap-2 font-bold text-xl tracking-tight">
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-neon-cyan to-neon-purple flex items-center justify-center text-white shadow-[0_0_15px_rgba(0,245,255,0.5)]">
                        N
                    </div>
                    <span className="neon-text">Neon Edu</span>
                </div>
            </div>

            <div className="px-4 py-6 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                {roleName} Menu
            </div>

            <nav className="flex-1 px-4 flex flex-col gap-2">
                {links.map((link) => {
                    const isActive = pathname === link.href;
                    return (
                        <Link
                            key={link.name}
                            href={link.href}
                            className={cn(
                                "flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all font-medium text-sm group relative overflow-hidden",
                                isActive
                                    ? `text-white bg-white/5`
                                    : "text-muted-foreground hover:text-white hover:bg-white/5"
                            )}
                        >
                            {isActive && (
                                <div className={cn(
                                    "absolute left-0 top-0 bottom-0 w-1",
                                    roleName === "Admin" ? "bg-neon-purple shadow-[0_0_10px_var(--neon-purple)]" :
                                        roleName === "Teacher" ? "bg-neon-green shadow-[0_0_10px_var(--neon-green)]" :
                                            "bg-neon-cyan shadow-[0_0_10px_var(--neon-cyan)]"
                                )} />
                            )}
                            <link.icon className={cn(
                                "w-5 h-5 transition-colors",
                                isActive ? (
                                    roleName === "Admin" ? "text-neon-purple" :
                                        roleName === "Teacher" ? "text-neon-green" :
                                            "text-neon-cyan"
                                ) : "group-hover:text-foreground"
                            )} />
                            {link.name}
                        </Link>
                    );
                })}
            </nav>

            <div className="p-4 border-t border-white/10">
                <div className="glass rounded-xl p-4 text-xs text-center border border-white/5">
                    <span className="opacity-50">Logged in as</span>
                    <div className={cn("font-bold mt-1", `text-${roleColor}`)}>{roleName}</div>
                </div>
            </div>
        </aside>
    );
}
