export default function AuthLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <div className="flex min-h-screen items-center justify-center p-4">
            <div className="w-full max-w-md relative z-10">
                {/* Neon decorative blob behind the auth form */}
                <div className="absolute -inset-1 rounded-2xl bg-gradient-to-r from-neon-cyan via-neon-purple to-neon-pink opacity-20 blur-xl animate-pulse" />
                <div className="relative z-20">
                    {children}
                </div>
            </div>
        </div>
    );
}
