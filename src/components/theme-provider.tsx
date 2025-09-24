"use client";

import * as React from "react";
import { useUser } from "@clerk/nextjs";

type Theme = "dark" | "light" | "system";

type ThemeProviderProps = {
  children: React.ReactNode;
  defaultTheme?: Theme;
  storageKey?: string;
};

type ThemeProviderState = {
  theme: Theme;
  setTheme: (theme: Theme) => void;
};

const initialState: ThemeProviderState = {
  theme: "system",
  setTheme: () => null,
};

const ThemeProviderContext = React.createContext<ThemeProviderState>(initialState);

export function ThemeProvider({
  children,
  defaultTheme = "system",
  storageKey = "ui-theme",
  ...props
}: ThemeProviderProps) {
  const [theme, setTheme] = React.useState<Theme>(defaultTheme);
  const [mounted, setMounted] = React.useState(false);
  const { isLoaded: isUserLoaded } = useUser();

  // Hydrate theme from localStorage after component mounts and user is loaded
  React.useEffect(() => {
    setMounted(true);
    const storedTheme = localStorage?.getItem(storageKey) as Theme;
    if (storedTheme) {
      setTheme(storedTheme);
    }
  }, [storageKey]);

  // Re-apply theme when Clerk authentication state changes
  React.useEffect(() => {
    if (!mounted || !isUserLoaded) return;
    
    // Re-read theme from localStorage when user authentication state is loaded
    const storedTheme = localStorage?.getItem(storageKey) as Theme;
    if (storedTheme && storedTheme !== theme) {
      setTheme(storedTheme);
    }
  }, [isUserLoaded, mounted, storageKey, theme]);

  React.useEffect(() => {
    if (!mounted) return;
    
    const root = window.document.documentElement;

    root.classList.remove("light", "dark");

    if (theme === "system") {
      const systemTheme = window.matchMedia("(prefers-color-scheme: dark)")
        .matches
        ? "dark"
        : "light";

      root.classList.add(systemTheme);
      return;
    }

    root.classList.add(theme);
  }, [theme, mounted]);

  // Force theme reapplication when user authentication completes
  React.useEffect(() => {
    if (!mounted || !isUserLoaded) return;
    
    // Small delay to ensure DOM is ready after authentication
    const timeoutId = setTimeout(() => {
      const root = window.document.documentElement;
      const currentTheme = localStorage?.getItem(storageKey) as Theme || theme;
      
      root.classList.remove("light", "dark");
      
      if (currentTheme === "system") {
        const systemTheme = window.matchMedia("(prefers-color-scheme: dark)")
          .matches
          ? "dark"
          : "light";
        root.classList.add(systemTheme);
      } else {
        root.classList.add(currentTheme);
      }
    }, 100);

    return () => clearTimeout(timeoutId);
  }, [isUserLoaded, mounted, storageKey, theme]);

  const value = {
    theme,
    setTheme: (theme: Theme) => {
      localStorage?.setItem(storageKey, theme);
      setTheme(theme);
    },
  };

  return (
    <ThemeProviderContext.Provider {...props} value={value}>
      {children}
    </ThemeProviderContext.Provider>
  );
}

export const useTheme = () => {
  const context = React.useContext(ThemeProviderContext);

  if (context === undefined)
    throw new Error("useTheme must be used within a ThemeProvider");

  return context;
};