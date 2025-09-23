"use client";

import { Suspense } from "react";
import { HydrationBoundary } from "@tanstack/react-query";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Home, ChevronRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useTRPC } from "@/trpc/client";
import { MessagesContainer } from "@/modules/projects/ui/components/messages-container";
import { ProjectPreview } from "@/modules/projects/ui/components/project-preview";

interface ProjectViewProps {
  projectId: string;
}

export const ProjectView = ({ projectId }: ProjectViewProps) => {
  const router = useRouter();
  const trpc = useTRPC();

  const { data: project } = useSuspenseQuery(
    trpc.projects.getOne.queryOptions({ id: projectId })
  );

  const handleBackClick = () => {
    router.push('/');
  };

  return (
    <div className="h-screen w-full overflow-hidden flex flex-col">
      {/* Header with Back Button and Breadcrumb */}
      <div className="flex-shrink-0 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700 px-4 sm:px-6 py-3 sm:py-4 shadow-sm">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 sm:gap-4 min-w-0 flex-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleBackClick}
              className="flex items-center gap-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 px-2 sm:px-3 py-2 rounded-lg transition-colors flex-shrink-0"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline">Back</span>
            </Button>
            
            {/* Breadcrumb */}
            <div className="flex items-center gap-1 sm:gap-2 text-sm text-gray-600 dark:text-gray-300 min-w-0">
              <button
                onClick={handleBackClick}
                className="hover:text-gray-900 dark:hover:text-gray-100 transition-colors hidden sm:inline"
              >
                Projects
              </button>
              <ChevronRight className="h-4 w-4 hidden sm:inline" />
              <span className="font-medium text-gray-900 dark:text-gray-100 truncate">
                {project?.name || "Untitled Project"}
              </span>
            </div>
          </div>
          
          <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
            <div className="text-xs text-gray-500 font-mono bg-gray-100 dark:bg-gray-800 dark:text-gray-400 px-2 py-1 rounded hidden sm:block">
              ID: {projectId.substring(0, 8)}...
            </div>
            <ThemeSwitcher />
            <Button
              variant="outline"
              size="sm"
              onClick={handleBackClick}
              className="flex items-center gap-2"
            >
              <Home className="h-4 w-4" />
              <span className="hidden sm:inline">Home</span>
            </Button>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-hidden">
        <ResizablePanelGroup direction="horizontal" className="h-full">
        {/* Messages Panel */}
        <ResizablePanel defaultSize={25} minSize={20}>
          <Suspense 
            fallback={
              <div className="p-4 h-full flex items-center justify-center">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
                  <p className="text-gray-500">Loading messages...</p>
                </div>
              </div>
            }
          >
            <MessagesContainer projectId={projectId} />
          </Suspense>
        </ResizablePanel>

        <ResizableHandle />

        {/* Preview Panel */}
        <ResizablePanel defaultSize={75} minSize={50}>
          <Suspense 
            fallback={
              <div className="p-4 h-full flex items-center justify-center">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
                  <p className="text-gray-500">Loading preview...</p>
                </div>
              </div>
            }
          >
            <ProjectPreview projectId={projectId} />
          </Suspense>
        </ResizablePanel>
      </ResizablePanelGroup>
      </div>
    </div>
  );
};