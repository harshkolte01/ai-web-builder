"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useTRPC } from "@/trpc/client";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { formatDistanceToNow } from "date-fns";
import { ExternalLink, Calendar, User } from "lucide-react";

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
  const { data: projects, isLoading, error } = useQuery(
    trpc.projects.getMany.queryOptions()
  );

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
    return (
      <div className={`text-center py-8 ${className}`}>
        <p className="text-muted-foreground">Failed to load projects</p>
        <Button 
          variant="outline" 
          onClick={() => window.location.reload()}
          className="mt-2"
        >
          Try Again
        </Button>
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
            onClick={() => router.push(`/projects/${project.id}`)}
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
                    router.push(`/projects/${project.id}`);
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
          <Button variant="outline" onClick={() => router.push('/projects')}>
            View All Projects ({projects.length})
          </Button>
        </div>
      )}
    </div>
  );
}