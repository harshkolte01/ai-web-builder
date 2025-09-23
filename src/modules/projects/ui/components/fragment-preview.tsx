"use client";

import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ExternalLink, Eye, Code, Maximize2, Minimize2 } from "lucide-react";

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
}

export const FragmentPreview = ({ fragment, compact = false }: FragmentPreviewProps) => {
  const [isExpanded, setIsExpanded] = useState(!compact);
  const [activeTab, setActiveTab] = useState("preview");

  const fileCount = fragment.files && typeof fragment.files === 'object' 
    ? Object.keys(fragment.files).length 
    : 0;

  const files = fragment.files && typeof fragment.files === 'object' 
    ? fragment.files 
    : {};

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
            <Button
              size="sm"
              variant="outline"
              className="h-7 px-2 text-xs flex-1 sm:flex-none"
              onClick={() => window.open(fragment.sandboxUrl, '_blank')}
            >
              <ExternalLink className="h-3 w-3 mr-1" />
              <span className="hidden xs:inline">Open</span>
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="h-7 px-2 text-xs flex-1 sm:flex-none"
              onClick={() => setIsExpanded(true)}
            >
              <Maximize2 className="h-3 w-3 mr-1" />
              <span className="hidden xs:inline">Preview</span>
            </Button>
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
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setIsExpanded(false)}
                >
                  <Minimize2 className="h-4 w-4" />
                </Button>
              )}
              <Button
                size="sm"
                variant="outline"
                onClick={() => window.open(fragment.sandboxUrl, '_blank')}
              >
                <ExternalLink className="h-4 w-4 mr-2" />
                Open in New Tab
              </Button>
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
              src={fragment.sandboxUrl}
              className="w-full h-full rounded border bg-white dark:bg-gray-900 shadow-sm"
              title={`Preview: ${fragment.title}`}
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
            />
            <div className="absolute top-2 right-2 opacity-0 hover:opacity-100 transition-opacity">
              <Button
                size="sm"
                className="h-8 px-3 text-xs bg-black/80 hover:bg-black text-white"
                onClick={() => window.open(fragment.sandboxUrl, '_blank')}
              >
                <ExternalLink className="h-3 w-3 mr-1" />
                Full Screen
              </Button>
            </div>
          </div>
        </TabsContent>
        
        <TabsContent value="files" className="flex-1 p-2 sm:p-4 overflow-hidden">
          <div className="h-full overflow-y-auto space-y-2 scrollbar-thin scrollbar-thumb-gray-400 scrollbar-track-gray-100 dark:scrollbar-thumb-gray-600 dark:scrollbar-track-gray-800">
            {Object.entries(files).map(([fileName, content]) => (
              <div key={fileName} className="bg-gray-50 dark:bg-gray-800 rounded p-2 sm:p-3">
                <div className="flex items-center gap-2 mb-2">
                  <Code className="h-3 w-3 sm:h-4 sm:w-4 text-gray-600 dark:text-gray-400 flex-shrink-0" />
                  <span className="font-mono text-xs sm:text-sm font-medium text-gray-900 dark:text-gray-100 truncate">{fileName}</span>
                </div>
                <pre className="text-xs text-gray-600 dark:text-gray-300 whitespace-pre-wrap max-h-24 sm:max-h-32 overflow-y-auto bg-white dark:bg-gray-900 p-2 rounded break-words scrollbar-thin scrollbar-thumb-gray-400 scrollbar-track-gray-100 dark:scrollbar-thumb-gray-600 dark:scrollbar-track-gray-800">
                  {typeof content === 'string' ? content.slice(0, 500) : JSON.stringify(content, null, 2).slice(0, 500)}
                  {(typeof content === 'string' ? content : JSON.stringify(content)).length > 500 && '...'}
                </pre>
              </div>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};