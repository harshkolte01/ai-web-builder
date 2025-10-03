import Link from "next/link";
import { UserControl } from "./user-control";
import { ThemeSwitcher } from "./theme-switcher";

export function Navbar() {
  return (
    <header className="fixed top-0 left-0 right-0 z-50 w-full border-b bg-background/95 backdrop-blur-md supports-[backdrop-filter]:bg-background/80 shadow-sm">
      <div className="container mx-auto">
        <div className="flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Logo Section */}
          <div className="flex items-center">
            <Link href="/" className="flex items-center space-x-3 transition-opacity hover:opacity-80">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-primary/80 text-primary-foreground font-bold text-base shadow-sm">
                M
              </div>
              <span className="font-semibold text-xl text-foreground tracking-tight">
                METHO
              </span>
            </Link>
          </div>

          {/* Navigation Menu - Can be expanded for main nav items */}
          <nav className="hidden md:flex items-center space-x-8">
            <Link href="/community" className="text-foreground hover:text-primary transition-colors">
              Community
            </Link>
            <Link href="/pricing" className="text-foreground hover:text-primary transition-colors">
              Pricing
            </Link>
          </nav>

          {/* Right Section - Theme & User Controls */}
          <div className="flex items-center space-x-3">
            <ThemeSwitcher />
            <div className="w-px h-6 bg-border" />
            <UserControl />
          </div>
        </div>
      </div>
    </header>
  );
}