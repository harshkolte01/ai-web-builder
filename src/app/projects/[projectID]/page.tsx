import { Suspense } from "react";
import { HydrationBoundary, dehydrate } from "@tanstack/react-query";
import { caller, getQueryClient } from "@/trpc/server";
import { ProjectView } from "@/modules/projects/ui/views/project-view";
import { ProjectErrorBoundary } from "@/components/project-error-boundary";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

interface ProjectPageProps {
  params: Promise<{
    projectID: string;
  }>;
}

export default async function ProjectPage({ params }: ProjectPageProps) {
  const { projectID } = await params;
  
  // Check authentication
  const { userId } = await auth();
  
  if (!userId) {
    redirect("/");
  }

  const queryClient = getQueryClient();

  try {
    const serverCaller = await caller();
    
    // Prefetch project data
    await queryClient.prefetchQuery({
      queryKey: ["projects", "getOne", { id: projectID }],
      queryFn: () => serverCaller.projects.getOne({ id: projectID }),
    });

    // Prefetch messages data
    await queryClient.prefetchQuery({
      queryKey: ["messages", "getMany", { projectId: projectID }],
      queryFn: () => serverCaller.messages.getMany({ projectId: projectID }),
    });
  } catch (error) {
    console.error("Error prefetching data:", error);
  }

  return (
    <ProjectErrorBoundary projectId={projectID}>
      <HydrationBoundary state={dehydrate(queryClient)}>
        <Suspense fallback={
          <div className="h-screen w-full flex flex-col bg-gradient-to-br from-background via-background to-muted/20 background-dots">
            <div className="flex-shrink-0 bg-card/80 backdrop-blur-sm border-b border-border px-6 py-4 shadow-sm">
              <div className="flex items-center gap-4">
                <div className="h-8 w-24 bg-muted rounded animate-pulse"></div>
                <div className="h-4 w-px bg-border"></div>
                <div className="h-4 w-32 bg-muted rounded animate-pulse"></div>
              </div>
            </div>
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
                <p className="text-muted-foreground">Loading project...</p>
              </div>
            </div>
          </div>
        }>
          <ProjectView projectId={projectID} />
        </Suspense>
      </HydrationBoundary>
    </ProjectErrorBoundary>
  );
}