"use client";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useTRPC } from "@/trpc/client";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { Sparkles } from "lucide-react";
import { ProjectCreationLoading } from "@/components/project-creation-loading";

// Function to generate project name from prompt
function generateProjectName(prompt: string): string {
  const words = prompt.trim().split(/\s+/).filter(word => word.length > 2);
  const meaningfulWords = words.filter(word =>
    !['the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'a', 'an', 'build', 'create', 'make'].includes(word.toLowerCase())
  );

  if (meaningfulWords.length === 0) return "My Project";

  // Take first 2-3 meaningful words and capitalize them
  const selectedWords = meaningfulWords.slice(0, Math.min(3, meaningfulWords.length));
  return selectedWords
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

interface ProjectFormProps {
  className?: string;
  onProjectCreated?: (projectId: string) => void;
}


export default function ProjectForm({ className = "", onProjectCreated }: ProjectFormProps) {
  const [prompt, setPrompt] = useState("");
  const [showLoading, setShowLoading] = useState(false);
  const [createdProjectName, setCreatedProjectName] = useState("");
  const trpc = useTRPC();
  const router = useRouter();

  const createProject = useMutation(
    trpc.projects.create.mutationOptions({
      onSuccess: (data) => {
        // Clear form immediately
        setPrompt("");
        
        // Navigate to project page directly
        const projectId = data?.project?.id;
        if (projectId) {
          onProjectCreated?.(projectId);
          router.push(`/projects/${projectId}`);
        }
      },
      onError: (error) => {
        setShowLoading(false);
        toast.error(`Failed to create project: ${error.message}`);
      },
    })
  );

  const handleSubmit = () => {
    if (!prompt.trim()) {
      toast.error("Please describe what you want to build");
      return;
    }
    if (prompt.length > 10000) {
      toast.error("Description is too long. Maximum 10,000 characters allowed.");
      return;
    }

    const projectName = generateProjectName(prompt);
    setCreatedProjectName(projectName);
    setShowLoading(true);

    createProject.mutate({
      name: projectName,
      message: prompt.trim(),
      role: "USER",
      type: "RESULT",
    });
  };

  return (
    <>
      {showLoading && (
        <ProjectCreationLoading 
          projectName={createdProjectName}
          onComplete={() => setShowLoading(false)}
        />
      )}
      
      <div className={`w-full max-w-4xl mx-auto animate-in fade-in-0 slide-in-from-bottom-4 duration-700 ${className}`}>
      <div className="p-2 sm:p-4">
        {/* Main Prompt Input */}
        <div className="relative group">
          <Textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => {
              // Submit with Ctrl+Enter or Cmd+Enter
              if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !createProject.isPending && !showLoading && prompt.trim()) {
                e.preventDefault();
                handleSubmit();
              }
            }}
            placeholder="Describe what you want to build...

💡 Tip: Press Ctrl+Enter to create instantly"
            className="min-h-[120px] sm:min-h-[140px] text-base sm:text-lg resize-none border-2 border-border/50 focus:border-primary/70 transition-all duration-300 hover:border-primary/50 focus:shadow-lg focus:shadow-primary/10 bg-background/50 backdrop-blur-sm rounded-xl p-4 sm:p-6 pr-14 sm:pr-16"
            maxLength={10000}
            disabled={showLoading}
          />

          {/* Floating Action Button inside textarea */}
          <Button
            onClick={handleSubmit}
            disabled={createProject.isPending || !prompt.trim() || showLoading}
            size="sm"
            className="absolute bottom-3 sm:bottom-4 right-3 sm:right-4 h-10 w-10 sm:h-12 sm:w-12 rounded-full bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 transition-all duration-300 hover:scale-110 shadow-lg hover:shadow-xl group touch-manipulation"
          >
            {createProject.isPending || showLoading ? (
              <div className="animate-spin rounded-full h-4 w-4 sm:h-5 sm:w-5 border-b-2 border-white"></div>
            ) : (
              <Sparkles className="h-4 w-4 sm:h-5 sm:w-5 group-hover:rotate-12 transition-transform duration-300" />
            )}
          </Button>
        </div>
      </div>
      </div>
    </>
  );
}