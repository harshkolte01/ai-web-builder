"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sparkles, Zap, Rocket, Code, Palette, Globe, FolderOpen, PlusCircle } from "lucide-react";
import { ThemeSwitcher } from "@/components/theme-switcher";
import ProjectForm from "@/modules/home/ui/components/project-form";
import ProjectList from "@/modules/home/ui/components/project-list";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function HomePage() {
  const [activeTab, setActiveTab] = useState("create");

  const handleProjectCreated = (projectId: string) => {
    // Switch to projects tab after creation
    setActiveTab("projects");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20">
      {/* Header */}
      <header className="absolute top-0 right-0 p-6 z-10">
        <ThemeSwitcher />
      </header>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-12 max-w-6xl">
        {/* Hero Section */}
        <div className="text-center space-y-8 mb-16">
          <div className="space-y-4">
            <div className="inline-flex items-center space-x-2 bg-primary/10 text-primary px-6 py-3 rounded-full text-sm font-medium border border-primary/20">
              <Sparkles className="h-4 w-4 animate-pulse" />
              <span>AI-Powered Website Builder</span>
            </div>
            
            <h1 className="text-5xl md:text-7xl font-bold bg-gradient-to-r from-foreground via-primary to-foreground bg-clip-text text-transparent leading-tight">
              Build Anything
              <br />
              <span className="text-primary">Instantly</span>
            </h1>
            
            <p className="text-xl md:text-2xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
              Just describe your vision. Our AI will create a complete, functional website in minutes.
            </p>
          </div>

          {/* Stats */}
          <div className="flex justify-center items-center space-x-8 text-sm text-muted-foreground">
            <div className="flex items-center space-x-2">
              <Zap className="h-4 w-4 text-yellow-500" />
              <span>Lightning Fast</span>
            </div>
            <div className="flex items-center space-x-2">
              <Code className="h-4 w-4 text-blue-500" />
              <span>Production Ready</span>
            </div>
            <div className="flex items-center space-x-2">
              <Palette className="h-4 w-4 text-purple-500" />
              <span>Beautiful Design</span>
            </div>
          </div>
        </div>

        {/* Main Content Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2 max-w-md mx-auto mb-12">
            <TabsTrigger value="create" className="flex items-center space-x-2">
              <PlusCircle className="h-4 w-4" />
              <span>Create Project</span>
            </TabsTrigger>
            <TabsTrigger value="projects" className="flex items-center space-x-2">
              <FolderOpen className="h-4 w-4" />
              <span>My Projects</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="create" className="mt-8">
            <ProjectForm onProjectCreated={handleProjectCreated} />
          </TabsContent>

          <TabsContent value="projects" className="mt-8">
            <ProjectList maxItems={6} />
          </TabsContent>
        </Tabs>

        {/* Features Grid - Only show on create tab */}
        {activeTab === "create" && (
          <div className="grid md:grid-cols-3 gap-8 mt-20 max-w-5xl mx-auto">
            <div className="text-center space-y-4 p-6 rounded-2xl bg-gradient-to-br from-blue-500/10 to-blue-600/5 border border-blue-500/20">
              <div className="w-12 h-12 mx-auto bg-blue-500/20 rounded-full flex items-center justify-center">
                <Zap className="h-6 w-6 text-blue-500" />
              </div>
              <h3 className="text-xl font-semibold">Lightning Fast</h3>
              <p className="text-muted-foreground">
                Generate complete websites in minutes with our advanced AI technology
              </p>
            </div>
            
            <div className="text-center space-y-4 p-6 rounded-2xl bg-gradient-to-br from-purple-500/10 to-purple-600/5 border border-purple-500/20">
              <div className="w-12 h-12 mx-auto bg-purple-500/20 rounded-full flex items-center justify-center">
                <Palette className="h-6 w-6 text-purple-500" />
              </div>
              <h3 className="text-xl font-semibold">Beautiful Design</h3>
              <p className="text-muted-foreground">
                Modern, responsive designs that look stunning on all devices
              </p>
            </div>
            
            <div className="text-center space-y-4 p-6 rounded-2xl bg-gradient-to-br from-green-500/10 to-green-600/5 border border-green-500/20">
              <div className="w-12 h-12 mx-auto bg-green-500/20 rounded-full flex items-center justify-center">
                <Code className="h-6 w-6 text-green-500" />
              </div>
              <h3 className="text-xl font-semibold">Production Ready</h3>
              <p className="text-muted-foreground">
                Clean, optimized code that's ready to deploy and scale
              </p>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="text-center mt-20 text-sm text-muted-foreground">
          <p>Powered by advanced AI • Built with ❤️ for creators</p>
        </div>
      </div>
    </div>
  );
}