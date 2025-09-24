"use client";

import React from "react";
import { ErrorBoundary } from "@/components/error-boundary";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertTriangle, ArrowLeft, RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";

interface ProjectErrorFallbackProps {
  error?: Error;
  projectId?: string;
}

function ProjectErrorFallback({ error, projectId }: ProjectErrorFallbackProps) {
  const router = useRouter();

  const handleGoBack = () => {
    router.push("/home");
  };

  const handleRefresh = () => {
    window.location.reload();
  };

  const isProjectNotFound = error?.message?.includes("not found") || error?.message?.includes("404");
  const isUnauthorized = error?.message?.includes("UNAUTHORIZED") || error?.message?.includes("unauthorized");

  return (
    <div className="min-h-[60vh] flex items-center justify-center p-4">
      <Card className="w-full max-w-lg">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10">
            <AlertTriangle className="h-6 w-6 text-destructive" />
          </div>
          <CardTitle className="text-xl">
            {isProjectNotFound 
              ? "Project Not Found" 
              : isUnauthorized 
                ? "Access Denied" 
                : "Project Error"
            }
          </CardTitle>
          <CardDescription>
            {isProjectNotFound 
              ? "The project you're looking for doesn't exist or has been deleted."
              : isUnauthorized 
                ? "You don't have permission to access this project."
                : "There was an error loading this project."
            }
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {process.env.NODE_ENV === "development" && error && (
            <div className="rounded-lg bg-muted p-3">
              <h4 className="font-semibold text-sm mb-2">Error Details:</h4>
              <pre className="text-xs text-muted-foreground overflow-auto max-h-32">
                {error.message}
              </pre>
            </div>
          )}
          
          <div className="flex flex-col sm:flex-row gap-3">
            <Button onClick={handleGoBack} variant="default" className="flex items-center gap-2">
              <ArrowLeft className="h-4 w-4" />
              Back to Projects
            </Button>
            {!isProjectNotFound && (
              <Button onClick={handleRefresh} variant="outline" className="flex items-center gap-2">
                <RefreshCw className="h-4 w-4" />
                Try Again
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

interface ProjectErrorBoundaryProps {
  children: React.ReactNode;
  projectId?: string;
}

export function ProjectErrorBoundary({ children, projectId }: ProjectErrorBoundaryProps) {
  return (
    <ErrorBoundary
      fallback={<ProjectErrorFallback projectId={projectId} />}
      onError={(error, errorInfo) => {
        console.error(`Project Error (ID: ${projectId}):`, error, errorInfo);
        
        // Log project-specific errors
        if (process.env.NODE_ENV === "production") {
          // You can send project-specific error data to your logging service
          // Example: logProjectError(projectId, error, errorInfo);
        }
      }}
    >
      {children}
    </ErrorBoundary>
  );
}

export default ProjectErrorBoundary;