"use client";

import { useState, useRef, useEffect, memo } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Hint } from "@/components/ui/hint";
import { FileExplorer } from "@/components/file-explorer";
import { ExternalLink, Eye, Code, Maximize2, Minimize2, RefreshCw, Globe } from "lucide-react";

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
}

export const FragmentPreview = memo(({ fragment, compact = false, isActive = true }: FragmentPreviewProps) => {
  const [isExpanded, setIsExpanded] = useState(!compact);
  const [activeTab, setActiveTab] = useState("preview");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [iframeLoaded, setIframeLoaded] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const previousFragmentId = useRef<string | null>(null);

  // Parse files from JSON if needed
  let parsedFiles: Record<string, string> = {};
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
      console.log('Is fragmentData array?', Array.isArray(fragmentData));
      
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
    }
  } catch (error) {
    console.error('Error parsing fragment files:', error);
    parsedFiles = {};
  }

  const fileCount = Object.keys(parsedFiles).length;
  const files = parsedFiles;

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

  const formatUrl = (url: string) => {
    try {
      const urlObj = new URL(url);
      return urlObj.hostname + urlObj.pathname;
    } catch {
      return url;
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
              {fileCount} files
            </Badge>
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
    <div className="h-full flex flex-col overflow-hidden">
      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col overflow-hidden">
        <div className="flex-shrink-0 px-4 pt-4 pb-2">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Eye className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              <h3 className="font-semibold text-gray-800 dark:text-gray-200">{fragment.title}</h3>
              <Badge variant="secondary">Live Preview</Badge>
            </div>
            <div className="flex gap-2">
              {compact && (
                <Hint hint="Minimize preview">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setIsExpanded(false)}
                  >
                    <Minimize2 className="h-4 w-4" />
                  </Button>
                </Hint>
              )}
              <Hint hint="Refresh preview">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleRefresh}
                  disabled={isRefreshing}
                >
                  <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
                  Refresh
                </Button>
              </Hint>
              <Hint hint="Open in new tab">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => window.open(fragment.sandboxUrl, '_blank')}
                >
                  <ExternalLink className="h-4 w-4 mr-2" />
                  Open in New Tab
                </Button>
              </Hint>
            </div>
          </div>
          
          {/* Address Bar */}
          <div className="mb-4 p-2 bg-gray-50 dark:bg-gray-800/50 rounded-md border border-gray-200 dark:border-gray-700">
            <div className="flex items-center gap-2 text-sm">
              <Globe className="h-4 w-4 text-gray-500 dark:text-gray-400 flex-shrink-0" />
              <span className="text-gray-600 dark:text-gray-300 font-mono truncate">
                {formatUrl(fragment.sandboxUrl)}
              </span>
              <Hint hint="Copy URL">
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-6 px-2 ml-auto"
                  onClick={() => navigator.clipboard.writeText(fragment.sandboxUrl)}
                >
                  <Code className="h-3 w-3" />
                </Button>
              </Hint>
            </div>
          </div>

          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="preview" className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm">
              <span>Preview</span>
            </TabsTrigger>
            <TabsTrigger value="files" className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm">
              <span>Files ({fileCount})</span>
            </TabsTrigger>
          </TabsList>
        </div>
        
        <TabsContent value="preview" className="flex-1 p-4 pt-2 overflow-hidden">
          <div className="relative h-full">
            <iframe
              ref={iframeRef}
              src={fragment.sandboxUrl}
              className="w-full h-full rounded border bg-white dark:bg-gray-900 shadow-sm"
              title={`Preview: ${fragment.title}`}
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
              onLoad={() => setIframeLoaded(true)}
            />
            {!iframeLoaded && (
              <div className="absolute inset-0 flex items-center justify-center bg-gray-50 dark:bg-gray-800 rounded border">
                <div className="flex flex-col items-center gap-2">
                  <RefreshCw className="h-6 w-6 animate-spin text-gray-400" />
                  <span className="text-sm text-gray-500">Loading preview...</span>
                </div>
              </div>
            )}
            <div className="absolute top-2 right-2 opacity-0 hover:opacity-100 transition-opacity">
              <Hint hint="Open in full screen">
                <Button
                  size="sm"
                  className="h-8 px-3 text-xs bg-black/80 hover:bg-black text-white"
                  onClick={() => window.open(fragment.sandboxUrl, '_blank')}
                >
                  <ExternalLink className="h-3 w-3 mr-1" />
                  Full Screen
                </Button>
              </Hint>
            </div>
          </div>
        </TabsContent>
        
        <TabsContent value="files" className="flex-1 m-0 overflow-hidden">
          <FileExplorer
            files={files}
            onFileSelect={(filePath, content) => {
              console.log('Selected file:', filePath, 'Content:', content);
            }}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
});

FragmentPreview.displayName = "FragmentPreview";