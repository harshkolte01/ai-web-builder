import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { TRPCReactProvider } from "@/trpc/client";
import { Toaster } from "sonner";
import { ThemeProvider } from "@/components/theme-provider";
import { ClerkProvider } from "@clerk/nextjs";
import { Navbar } from "@/components/navbar";
import { ErrorBoundary } from "@/components/error-boundary";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "AI Website Builder - Build Anything Instantly",
  description: "Transform your ideas into stunning websites with AI. Just describe your vision and watch as our AI creates a complete, functional website in minutes.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider>
      <TRPCReactProvider>
        <html lang="en" suppressHydrationWarning>
          <head>
            <script
              dangerouslySetInnerHTML={{
                __html: `
                  (function() {
                    try {
                      const theme = localStorage.getItem('ui-theme') || 'dark';
                      const isDark = theme === 'dark' ||
                        (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
                      document.documentElement.classList.toggle('dark', isDark);
                    } catch (e) {
                      // Fallback to dark theme if localStorage is not available
                      document.documentElement.classList.add('dark');
                    }
                  })();
                `,
              }}
            />
          </head>
          <body
            className={`${geistSans.variable} ${geistMono.variable} antialiased`}
          >
            <ErrorBoundary>
              <ThemeProvider
                defaultTheme="dark"
                storageKey="ui-theme"
              >
                <Navbar />
                <main className="pt-16 min-h-screen bg-gradient-to-br from-background via-background to-muted/20 background-dots">
                  <Toaster/>
                  {children}
                </main>
              </ThemeProvider>
            </ErrorBoundary>
          </body>
        </html>
      </TRPCReactProvider>
    </ClerkProvider>
  );
}
