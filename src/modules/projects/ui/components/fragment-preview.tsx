"use client";

import { useState, useRef, useEffect, memo } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsTrigger, TabsList } from "@/components/ui/tabs";
import { Hint } from "@/components/ui/hint";
import { FileExplorer } from "@/components/file-explorer";
import { ExternalLink, Eye, Code, Maximize2, Minimize2, RefreshCw } from "lucide-react";

interface FragmentPreviewProps {
  fragment: {
    id: string;
    sandboxUrl: string;
    title: string;
    files: any;
    createdAt: Date | string;
    updatedAt: Date | string;
  };
  compact?: boolean;
  isActive?: boolean;
  projectName?: string;
}

export const FragmentPreview = memo(({ fragment, compact = false, isActive = true, projectName }: FragmentPreviewProps) => {
  const [isExpanded, setIsExpanded] = useState(!compact);
  const [activeTab, setActiveTab] = useState("preview");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [iframeLoaded, setIframeLoaded] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const previousFragmentId = useRef<string | null>(null);

  // Parse files and project structure from JSON if needed
  let parsedFiles: Record<string, string> = {};
  let projectStructure: {
    allFiles: Record<string, string>;
    dependencies: Record<string, string>;
    configs: Record<string, any>;
    fileTree: string[];
  } | null = null;
  
  try {
    console.log('Fragment files raw:', fragment.files);
    console.log('Fragment files type:', typeof fragment.files);
    
    if (fragment.files) {
      let fragmentData: any;
      
      if (typeof fragment.files === 'string') {
        fragmentData = JSON.parse(fragment.files);
      } else if (typeof fragment.files === 'object') {
        fragmentData = fragment.files;
      }
      
      console.log('Fragment data after parsing:', fragmentData);
      
      // Extract project structure if available
      if (fragmentData?.agentState?.projectStructure) {
        projectStructure = fragmentData.agentState.projectStructure;
        console.log('Found project structure:', {
          allFiles: Object.keys(projectStructure?.allFiles || {}).length,
          dependencies: Object.keys(projectStructure?.dependencies || {}).length,
          fileTree: projectStructure?.fileTree?.length || 0
        });
      }
      
      // Check if the data has a 'files' property (nested structure)
      if (fragmentData && fragmentData.files) {
        console.log('Found nested files property');
        if (Array.isArray(fragmentData.files)) {
          console.log('Files is array, processing...');
          // Handle array format: [{path: "...", content: "..."}, ...]
          fragmentData.files.forEach((file: any) => {
            if (file.path && file.content) {
              parsedFiles[file.path] = file.content;
            }
          });
        } else if (typeof fragmentData.files === 'object') {
          console.log('Files is object, using directly');
          // Handle object format: {"file.js": "content", ...}
          parsedFiles = fragmentData.files;
        }
      } else if (Array.isArray(fragmentData)) {
        console.log('Direct array format, processing...');
        // Handle direct array format: [{path: "...", content: "..."}, ...]
        fragmentData.forEach((file: any) => {
          if (file.path && file.content) {
            parsedFiles[file.path] = file.content;
          }
        });
      } else if (fragmentData && typeof fragmentData === 'object') {
        console.log('Direct object format, using as is');
        // If it's a direct object with file paths as keys
        parsedFiles = fragmentData;
      }
      
      console.log('Final parsed files:', parsedFiles);
      console.log('Project structure available:', !!projectStructure);
    }
  } catch (error) {
    console.error('Error parsing fragment files:', error);
    parsedFiles = {};
  }

  // Combine AI-generated files with project structure files for complete view
  const allProjectFiles = projectStructure ? {
    ...projectStructure.allFiles,
    ...parsedFiles // AI-generated files take precedence
  } : parsedFiles;

  const fileCount = Object.keys(parsedFiles).length;
  const totalProjectFiles = Object.keys(allProjectFiles).length;
  const files = allProjectFiles; // Show complete file structure

  // Prevent unnecessary iframe reloads when fragment data hasn't changed
  useEffect(() => {
    if (previousFragmentId.current !== fragment.id) {
      previousFragmentId.current = fragment.id;
      setIframeLoaded(false);
    }
  }, [fragment.id]);

  // Only render if fragment is active
  if (!isActive) {
    return null;
  }

  const handleRefresh = () => {
    if (iframeRef.current) {
      setIsRefreshing(true);
      
      // Force iframe refresh by adding a timestamp parameter to bypass cache
      const originalUrl = fragment.sandboxUrl;
      const separator = originalUrl.includes('?') ? '&' : '?';
      const refreshUrl = `${originalUrl}${separator}_refresh=${Date.now()}`;
      
      // First set to about:blank to ensure a clean reload
      iframeRef.current.src = 'about:blank';
      
      // Then set to the refresh URL after a brief delay
      setTimeout(() => {
        if (iframeRef.current) {
          iframeRef.current.src = refreshUrl;
        }
      }, 100);
      
      // Reset refreshing state after iframe loads
      setTimeout(() => setIsRefreshing(false), 2000);
    }
  };


  if (compact && !isExpanded) {
    return (
      <div className="mt-3 p-3 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-lg border border-blue-200 dark:border-blue-700 overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <Eye className="h-4 w-4 text-blue-600 dark:text-blue-400 flex-shrink-0" />
            <span className="font-medium text-sm text-blue-800 dark:text-blue-200 truncate">
              {fragment.title}
            </span>
            <Badge variant="secondary" className="text-xs flex-shrink-0">
              {fileCount} generated
            </Badge>
            {totalProjectFiles > fileCount && (
              <Badge variant="outline" className="text-xs flex-shrink-0">
                {totalProjectFiles} total
              </Badge>
            )}
          </div>
          <div className="flex gap-2 flex-shrink-0 w-full sm:w-auto">
            <Hint hint="Open in new tab">
              <Button
                size="sm"
                variant="outline"
                className="h-7 px-2 text-xs flex-1 sm:flex-none"
                onClick={() => window.open(fragment.sandboxUrl, '_blank')}
              >
                <ExternalLink className="h-3 w-3 mr-1" />
                <span className="hidden xs:inline">Open</span>
              </Button>
            </Hint>
            <Hint hint="Expand preview">
              <Button
                size="sm"
                variant="outline"
                className="h-7 px-2 text-xs flex-1 sm:flex-none"
                onClick={() => setIsExpanded(true)}
              >
                <Maximize2 className="h-3 w-3 mr-1" />
                <span className="hidden xs:inline">Preview</span>
              </Button>
            </Hint>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col overflow-hidden bg-background">
      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col overflow-hidden">
        {/* Perfect Header Design */}
        <div className="flex-shrink-0 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
          <div className="flex items-center justify-between px-3 sm:px-6 py-3 sm:py-4">
            {/* Left: Navigation Tabs */}
            <div className="flex items-center">
              <TabsList className="bg-muted/30 p-1 rounded-lg border border-border/50">
                <TabsTrigger
                  value="files"
                  className="flex items-center gap-1 sm:gap-2 px-2 sm:px-3 py-2 text-xs sm:text-sm font-medium rounded-md transition-all duration-200 hover:bg-muted/50 data-[state=active]:bg-background data-[state=active]:shadow-sm data-[state=active]:border data-[state=active]:border-border/50"
                >
                  <Code className="h-3 w-3 sm:h-4 sm:w-4" />
                  <span className="hidden xs:inline">Files</span>
                  <span className="ml-1 text-xs bg-primary/10 text-primary px-1 sm:px-1.5 py-0.5 rounded-full font-medium">
                    {totalProjectFiles}
                  </span>
                </TabsTrigger>
                <TabsTrigger
                  value="preview"
                  className="flex items-center gap-1 sm:gap-2 px-2 sm:px-3 py-2 text-xs sm:text-sm font-medium rounded-md transition-all duration-200 hover:bg-muted/50 data-[state=active]:bg-background data-[state=active]:shadow-sm data-[state=active]:border data-[state=active]:border-border/50"
                >
                  <Eye className="h-3 w-3 sm:h-4 sm:w-4" />
                  <span className="hidden xs:inline">Preview</span>
                </TabsTrigger>
              </TabsList>
            </div>

            {/* Center: Project Name */}
            <div className="flex-1 flex justify-center px-2 sm:px-8">
              <div className="text-center">
                <h1 className="text-sm sm:text-xl font-semibold text-foreground tracking-tight truncate max-w-md">
                  {projectName || fragment.title}
                </h1>
              </div>
            </div>

            {/* Right: Action Buttons */}
            <div className="flex items-center gap-1 sm:gap-2">
              {compact && (
                <Hint hint="Minimize preview">
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-8 w-8 sm:h-9 sm:w-9 p-0 hover:bg-muted transition-colors duration-200"
                    onClick={() => setIsExpanded(false)}
                  >
                    <Minimize2 className="h-3 w-3 sm:h-4 sm:w-4" />
                  </Button>
                </Hint>
              )}
              <Hint hint="Refresh preview">
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 sm:h-9 px-2 sm:px-3 hover:bg-muted transition-all duration-200"
                  onClick={handleRefresh}
                  disabled={isRefreshing}
                >
                  <RefreshCw className={`h-3 w-3 sm:h-4 sm:w-4 transition-transform duration-500 ${isRefreshing ? 'animate-spin' : ''}`} />
                </Button>
              </Hint>
              <Hint hint="Open in new tab">
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 sm:h-9 px-2 sm:px-3 hover:bg-muted transition-all duration-200"
                  onClick={() => window.open(fragment.sandboxUrl, '_blank')}
                >
                  <ExternalLink className="h-3 w-3 sm:h-4 sm:w-4" />
                </Button>
              </Hint>
            </div>
          </div>
        </div>
        
        <TabsContent value="preview" className="flex-1 p-3 sm:p-6 overflow-hidden animate-in fade-in-50 duration-200">
          <div className="relative h-full">
            <iframe
              ref={iframeRef}
              src={fragment.sandboxUrl}
              className="w-full h-full rounded-lg border border-border bg-background shadow-lg transition-all duration-300 hover:shadow-xl"
              title={`Preview: ${fragment.title}`}
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
              onLoad={() => setIframeLoaded(true)}
            />
            {!iframeLoaded && (
              <div className="absolute inset-0 flex items-center justify-center bg-muted/50 rounded-lg border border-border backdrop-blur-sm">
                <div className="flex flex-col items-center gap-3 p-6">
                  <div className="relative">
                    <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
                    <div className="absolute inset-0 h-8 w-8 rounded-full border-2 border-primary/20 animate-pulse" />
                  </div>
                  <span className="text-sm font-medium text-muted-foreground">Loading preview...</span>
                </div>
              </div>
            )}
            <div className="absolute top-4 right-4 opacity-0 hover:opacity-100 transition-all duration-300 transform hover:scale-105">
              <Hint hint="Open in full screen">
                <Button
                  size="sm"
                  className="h-8 px-3 text-xs bg-background/90 hover:bg-background border border-border shadow-lg backdrop-blur-sm transition-all duration-200"
                  onClick={() => window.open(fragment.sandboxUrl, '_blank')}
                >
                  <ExternalLink className="h-3 w-3 mr-1.5" />
                  Full Screen
                </Button>
              </Hint>
            </div>
          </div>
        </TabsContent>
        
        <TabsContent value="files" className="flex-1 m-0 overflow-hidden animate-in fade-in-50 duration-200">
          <div className="h-full bg-muted/30">
            <FileExplorer
              files={files}
              onFileSelect={(filePath, content) => {
                console.log('Selected file:', filePath, 'Content:', content);
              }}
            />
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
});

FragmentPreview.displayName = "FragmentPreview";