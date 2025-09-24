"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertTriangle, RefreshCw, Home } from "lucide-react";

interface GlobalErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ error, reset }: GlobalErrorProps) {
  React.useEffect(() => {
    // Log the error to the console and external services
    console.error("Global Error:", error);
    
    if (process.env.NODE_ENV === "production") {
      // Log to external error tracking service
      // Example: Sentry.captureException(error);
    }
  }, [error]);

  const handleGoHome = () => {
    window.location.href = "/";
  };

  const handleRefresh = () => {
    reset();
  };

  return (
    <html>
      <body>
        <div className="min-h-screen flex items-center justify-center p-4 bg-background">
          <Card className="w-full max-w-2xl">
            <CardHeader className="text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-destructive/10">
                <AlertTriangle className="h-8 w-8 text-destructive" />
              </div>
              <CardTitle className="text-3xl">Application Error</CardTitle>
              <CardDescription className="text-lg">
                Something went wrong with the application. We apologize for the inconvenience.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {process.env.NODE_ENV === "development" && (
                <div className="rounded-lg bg-muted p-4">
                  <h4 className="font-semibold text-sm mb-2">Error Details (Development Mode):</h4>
                  <pre className="text-xs text-muted-foreground overflow-auto max-h-48 whitespace-pre-wrap">
                    {error.message}
                    {error.digest && `\nError ID: ${error.digest}`}
                    {error.stack && `\n\nStack Trace:\n${error.stack}`}
                  </pre>
                </div>
              )}
              
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button onClick={handleRefresh} size="lg" className="flex items-center gap-2">
                  <RefreshCw className="h-5 w-5" />
                  Try Again
                </Button>
                <Button onClick={handleGoHome} variant="outline" size="lg" className="flex items-center gap-2">
                  <Home className="h-5 w-5" />
                  Go Home
                </Button>
              </div>

              <div className="text-center space-y-2">
                <p className="text-sm text-muted-foreground">
                  If this problem persists, please contact our support team.
                </p>
                {error.digest && (
                  <p className="text-xs text-muted-foreground font-mono">
                    Error ID: {error.digest}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </body>
    </html>
  );
}