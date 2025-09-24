"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useTRPC } from "@/trpc/client";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { formatDistanceToNow } from "date-fns";
import { ExternalLink, Calendar, User, LogIn, AlertTriangle, RefreshCw } from "lucide-react";
import { useUser, SignInButton } from "@clerk/nextjs";
import { ErrorBoundary } from "@/components/error-boundary";
import { handleError, createAuthError, createNetworkError } from "@/lib/error-handler";

interface ProjectListProps {
  className?: string;
  maxItems?: number;
  showHeader?: boolean;
}

export default function ProjectList({
  className = "",
  maxItems,
  showHeader = true
}: ProjectListProps) {
  const trpc = useTRPC();
  const router = useRouter();
  const { isSignedIn, isLoaded } = useUser();
  
  const { data: projects, isLoading, error } = useQuery({
    ...trpc.projects.getMany.queryOptions(),
    enabled: isSignedIn, // Only fetch when user is signed in
  });

  // Show loading while Clerk is loading
  if (!isLoaded) {
    return (
      <div className={`space-y-4 ${className}`}>
        {showHeader && (
          <h2 className="text-2xl font-semibold">Your Projects</h2>
        )}
        <div className="grid gap-4">
          {[...Array(3)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-6">
                <div className="space-y-3">
                  <div className="h-4 bg-muted rounded w-3/4"></div>
                  <div className="h-3 bg-muted rounded w-1/2"></div>
                  <div className="h-3 bg-muted rounded w-1/4"></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  // Show login prompt for unauthenticated users
  if (!isSignedIn) {
    return (
      <div className={`text-center py-12 ${className}`}>
        {showHeader && (
          <h2 className="text-2xl font-semibold mb-4">Your Projects</h2>
        )}
        <div className="space-y-6">
          <div className="text-6xl">🔒</div>
          <div className="space-y-2">
            <h3 className="text-xl font-medium">Login to access your projects</h3>
            <p className="text-muted-foreground max-w-md mx-auto">
              Sign in to view and manage your AI website building projects. All your work is saved securely to your account.
            </p>
          </div>
          <SignInButton mode="modal">
            <Button size="lg" className="gap-2">
              <LogIn className="h-4 w-4" />
              Sign In to Continue
            </Button>
          </SignInButton>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className={`space-y-4 ${className}`}>
        {showHeader && (
          <h2 className="text-2xl font-semibold">Your Projects</h2>
        )}
        <div className="grid gap-4">
          {[...Array(3)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-6">
                <div className="space-y-3">
                  <div className="h-4 bg-muted rounded w-3/4"></div>
                  <div className="h-3 bg-muted rounded w-1/2"></div>
                  <div className="h-3 bg-muted rounded w-1/4"></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    // Handle different types of errors
    const isAuthError = error.message?.includes('UNAUTHORIZED') || error.message?.includes('logged in');
    const isNetworkError = error.message?.includes('fetch') || error.message?.includes('network');
    
    // Log the error using our centralized handler
    handleError(error, {
      showToast: false, // Don't show toast since we're showing inline error
      logError: true,
    });
    
    if (isAuthError) {
      return (
        <div className={`text-center py-8 ${className}`}>
          <div className="space-y-4">
            <div className="flex justify-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-900/20">
                <AlertTriangle className="h-6 w-6 text-amber-600 dark:text-amber-400" />
              </div>
            </div>
            <div>
              <h3 className="text-lg font-medium">Authentication Required</h3>
              <p className="text-muted-foreground">Please sign in to access your projects</p>
              <SignInButton mode="modal">
                <Button className="mt-4 gap-2">
                  <LogIn className="h-4 w-4" />
                  Sign In
                </Button>
              </SignInButton>
            </div>
          </div>
        </div>
      );
    }
    
    return (
      <div className={`text-center py-8 ${className}`}>
        <div className="space-y-4">
          <div className="flex justify-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10">
              <AlertTriangle className="h-6 w-6 text-destructive" />
            </div>
          </div>
          <div>
            <h3 className="text-lg font-medium">
              {isNetworkError ? "Connection Error" : "Failed to Load Projects"}
            </h3>
            <p className="text-muted-foreground">
              {isNetworkError
                ? "Please check your internet connection and try again."
                : "There was an error loading your projects. Please try again."
              }
            </p>
            <Button
              variant="outline"
              onClick={() => window.location.reload()}
              className="mt-4 gap-2"
            >
              <RefreshCw className="h-4 w-4" />
              Try Again
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (!projects || projects.length === 0) {
    return (
      <div className={`text-center py-12 ${className}`}>
        {showHeader && (
          <h2 className="text-2xl font-semibold mb-4">Your Projects</h2>
        )}
        <div className="space-y-4">
          <div className="text-6xl">🚀</div>
          <div>
            <h3 className="text-lg font-medium">No projects yet</h3>
            <p className="text-muted-foreground">
              Create your first project to get started with AI website building
            </p>
          </div>
        </div>
      </div>
    );
  }

  const displayProjects = maxItems ? projects.slice(0, maxItems) : projects;

  return (
    <ErrorBoundary>
      <div className={`space-y-6 ${className}`}>
        {showHeader && (
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-semibold">Your Projects</h2>
            <Badge variant="secondary" className="text-sm">
              {projects.length} project{projects.length !== 1 ? 's' : ''}
            </Badge>
          </div>
        )}
        
        <div className="grid gap-4">
          {displayProjects.map((project: any) => (
            <Card
              key={project.id}
              className="hover:shadow-md transition-shadow cursor-pointer group"
              onClick={() => {
                try {
                  router.push(`/projects/${project.id}`);
                } catch (error) {
                  handleError(error, {
                    toastMessage: "Failed to navigate to project",
                  });
                }
              }}
            >
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center space-x-2">
                      <h3 className="font-semibold text-lg group-hover:text-primary transition-colors">
                        {project.name}
                      </h3>
                      <ExternalLink className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                    
                    <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                      <div className="flex items-center space-x-1">
                        <User className="h-3 w-3" />
                        <span>ID: {project.id}</span>
                      </div>
                      {project.createdAt && (
                        <div className="flex items-center space-x-1">
                          <Calendar className="h-3 w-3" />
                          <span>
                            Created {formatDistanceToNow(new Date(project.createdAt), { addSuffix: true })}
                          </span>
                        </div>
                      )}
                    </div>

                    {project.description && (
                      <p className="text-sm text-muted-foreground line-clamp-2">
                        {project.description}
                      </p>
                    )}
                  </div>
                  
                  <Button
                    variant="ghost"
                    size="sm"
                    className="opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={(e) => {
                      e.stopPropagation();
                      try {
                        router.push(`/projects/${project.id}`);
                      } catch (error) {
                        handleError(error, {
                          toastMessage: "Failed to navigate to project",
                        });
                      }
                    }}
                  >
                    Open
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {maxItems && projects.length > maxItems && (
          <div className="text-center">
            <Button
              variant="outline"
              onClick={() => {
                try {
                  router.push('/projects');
                } catch (error) {
                  handleError(error, {
                    toastMessage: "Failed to navigate to projects page",
                  });
                }
              }}
            >
              View All Projects ({projects.length})
            </Button>
          </div>
        )}
      </div>
    </ErrorBoundary>
  );
}