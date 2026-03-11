import type { Metadata } from "next";
import { Outfit } from "next/font/google";
import "./globals.css";

const outfit = Outfit({
  variable: "--font-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Neon Edu - School Dashboard",
  description: "Next-gen school management dashboard",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className={`${outfit.variable} font-sans antialiased min-h-screen relative`}>
        {/* Subtle decorative background glow that spans all pages */}
        <div className="pointer-events-none fixed inset-0 flex place-content-center">
          <div className="absolute top-[-20%] left-[-10%] h-[500px] w-[500px] rounded-full bg-neon-purple/20 blur-[120px]" />
          <div className="absolute bottom-[-20%] right-[-10%] h-[600px] w-[600px] rounded-full bg-neon-cyan/15 blur-[120px]" />
        </div>
        <div className="relative z-10 flex min-h-screen flex-col">
          {children}
        </div>
      </body>
    </html>
  );
}
