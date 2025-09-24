"use client";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useTRPC } from "@/trpc/client";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { PROJECT_TEMPLATES } from "../../constants";
import { Rocket, ArrowRight, Globe, Sparkles } from "lucide-react";

interface ProjectFormProps {
  className?: string;
  onProjectCreated?: (projectId: string) => void;
}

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

export default function ProjectForm({ className = "", onProjectCreated }: ProjectFormProps) {
  const [prompt, setPrompt] = useState("");
  const [selectedTemplate, setSelectedTemplate] = useState<number | null>(null);
  const trpc = useTRPC();
  const router = useRouter();

  const createProject = useMutation(
    trpc.projects.create.mutationOptions({
      onSuccess: (data) => {
        if ("taskHandle" in data && data.taskHandle) {
          toast.success("🚀 Project created! AI is building your website...");
        } else {
          toast.success("✨ Project created successfully!");
        }
        
        // Clear form
        setPrompt("");
        setSelectedTemplate(null);
        
        // Navigate to project page
        const projectId = data?.project?.id;
        if (projectId) {
          onProjectCreated?.(projectId);
          router.push(`/projects/${projectId}`);
        }
      },
      onError: (error) => {
        toast.error(`Failed to create project: ${error.message}`);
      },
    })
  );

  const handleTemplateSelect = (index: number) => {
    const template = PROJECT_TEMPLATES[index];
    setSelectedTemplate(index);
    setPrompt(template.prompt);
  };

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

    createProject.mutate({
      name: projectName,
      message: prompt.trim(),
      role: "USER",
      type: "RESULT",
    });
  };

  return (
    <Card className={`w-full max-w-4xl mx-auto shadow-2xl border-0 bg-card/50 backdrop-blur-sm ${className}`}>
      <CardContent className="p-8 space-y-8">
        {/* Quick Templates */}
        <div className="space-y-4">
          <div className="text-center space-y-2">
            <h3 className="text-lg font-semibold flex items-center justify-center space-x-2">
              <Sparkles className="h-5 w-5 text-primary" />
              <span>Quick Start Templates</span>
            </h3>
            <p className="text-sm text-muted-foreground">
              Choose a template to get started quickly, or describe your own project below
            </p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {PROJECT_TEMPLATES.slice(0, 8).map((template, index) => (
              <Button
                key={index}
                variant={selectedTemplate === index ? "default" : "outline"}
                className="h-auto p-4 flex flex-col items-center space-y-2 transition-all duration-200 hover:scale-105"
                onClick={() => handleTemplateSelect(index)}
              >
                <span className="text-2xl">{template.emoji}</span>
                <span className="text-xs font-medium text-center leading-tight">
                  {template.title.replace("Build ", "")}
                </span>
              </Button>
            ))}
          </div>
        </div>

        {/* Divider */}
        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-card px-2 text-muted-foreground">Or describe your own</span>
          </div>
        </div>

        {/* Main Prompt Input */}
        <div className="space-y-4">
          <div className="relative">
            <Textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Describe what you want to build... 

Examples:
• A modern portfolio website with dark theme and animations
• An e-commerce store for handmade jewelry with payment integration
• A blog platform with user authentication and comments
• A dashboard for tracking fitness goals with charts"
              className="min-h-[200px] text-lg resize-none border-2 focus:border-primary/50 transition-colors"
              maxLength={10000}
            />
            <div className="absolute bottom-3 right-3 text-xs text-muted-foreground">
              {prompt.length}/10,000
            </div>
          </div>

          {/* Generated Project Name Preview */}
          {prompt.trim() && (
            <div className="flex items-center justify-center space-x-2 text-sm text-muted-foreground bg-muted/50 rounded-lg p-3">
              <Globe className="h-4 w-4" />
              <span>Project will be named: </span>
              <Badge variant="secondary" className="font-medium">
                {generateProjectName(prompt)}
              </Badge>
            </div>
          )}
        </div>

        {/* Submit Button */}
        <Button
          onClick={handleSubmit}
          disabled={createProject.isPending || !prompt.trim()}
          className="w-full h-14 text-lg font-semibold bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 transition-all duration-200 group"
        >
          {createProject.isPending ? (
            <div className="flex items-center space-x-3">
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
              <span>Creating Your Website...</span>
            </div>
          ) : (
            <div className="flex items-center space-x-3">
              <Rocket className="h-5 w-5 group-hover:animate-pulse" />
              <span>Build My Website</span>
              <ArrowRight className="h-5 w-5 group-hover:translate-x-1 transition-transform" />
            </div>
          )}
        </Button>
      </CardContent>
    </Card>
  );
}