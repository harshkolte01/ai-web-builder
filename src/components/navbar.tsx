import Link from "next/link";
import { UserControl } from "./user-control";
import { ThemeSwitcher } from "./theme-switcher";

export function Navbar() {
  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-14 items-center">
        <div className="mr-4 flex">
          <Link href="/" className="mr-6 flex items-center space-x-2">
            <div className="flex items-center space-x-2">
              {/* METHO Logo */}
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground font-bold text-sm">
                M
              </div>
              <span className="hidden font-bold sm:inline-block text-lg">
                METHO
              </span>
            </div>
          </Link>
        </div>
        
        {/* Navigation items can be added here */}
        <div className="flex flex-1 items-center justify-between space-x-2 md:justify-end">
          <div className="w-full flex-1 md:w-auto md:flex-none">
            {/* Search or other nav items can go here */}
          </div>
          <nav className="flex items-center space-x-2">
            <ThemeSwitcher />
            <UserControl />
          </nav>
        </div>
      </div>
    </header>
  );
}