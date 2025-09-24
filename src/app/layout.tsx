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
          <body
            className={`${geistSans.variable} ${geistMono.variable} antialiased`}
          >
            <ErrorBoundary>
              <ThemeProvider
                defaultTheme="system"
                storageKey="ui-theme"
              >
                <Navbar />
                <Toaster/>
                {children}
              </ThemeProvider>
            </ErrorBoundary>
          </body>
        </html>
      </TRPCReactProvider>
    </ClerkProvider>
  );
}
