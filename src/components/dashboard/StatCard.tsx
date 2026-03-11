import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface StatCardProps {
    title: string;
    value: string;
    icon: React.ElementType;
    description?: string;
    trend?: "up" | "down" | "neutral";
    color?: "cyan" | "purple" | "green" | "pink";
}

export function StatCard({
    title,
    value,
    icon: Icon,
    description,
    trend,
    color = "cyan"
}: StatCardProps) {

    const colorMap = {
        cyan: "text-neon-cyan shadow-[0_0_15px_rgba(0,245,255,0.2)]",
        purple: "text-neon-purple shadow-[0_0_15px_rgba(168,85,247,0.2)]",
        green: "text-neon-green shadow-[0_0_15px_rgba(34,197,94,0.2)]",
        pink: "text-neon-pink shadow-[0_0_15px_rgba(236,72,153,0.2)]",
    };

    const borderMap = {
        cyan: "border-neon-cyan/30",
        purple: "border-neon-purple/30",
        green: "border-neon-green/30",
        pink: "border-neon-pink/30",
    };

    return (
        <Card className={cn(
            "glass overflow-hidden relative group transition-all duration-300 hover:-translate-y-1 hover:shadow-xl",
            borderMap[color]
        )}>
            <div className={cn(
                "absolute -right-6 -top-6 w-24 h-24 rounded-full blur-[40px] opacity-20 group-hover:opacity-40 transition-opacity",
                color === "cyan" ? "bg-neon-cyan" :
                    color === "purple" ? "bg-neon-purple" :
                        color === "green" ? "bg-neon-green" : "bg-neon-pink"
            )} />

            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0 text-muted-foreground">
                <CardTitle className="text-sm font-medium">
                    {title}
                </CardTitle>
                <Icon className={cn("h-5 w-5", colorMap[color].split(' ')[0])} />
            </CardHeader>
            <CardContent>
                <div className="text-3xl font-bold text-white tracking-tight">
                    {value}
                </div>
                {description && (
                    <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                        {trend === "up" && <span className="text-neon-green leading-none">↑</span>}
                        {trend === "down" && <span className="text-neon-pink leading-none">↓</span>}
                        {description}
                    </p>
                )}
            </CardContent>
        </Card>
    );
}
