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
      <div className="mt-3 p-3 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border border-blue-200 overflow-hidden">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <Eye className="h-4 w-4 text-blue-600 flex-shrink-0" />
            <span className="font-medium text-sm text-blue-800 truncate">
              {fragment.title}
            </span>
            <Badge variant="secondary" className="text-xs flex-shrink-0">
              {fileCount} files
            </Badge>
          </div>
          <div className="flex gap-2 flex-shrink-0">
            <Button
              size="sm"
              variant="outline"
              className="h-7 px-2 text-xs"
              onClick={() => window.open(fragment.sandboxUrl, '_blank')}
            >
              <ExternalLink className="h-3 w-3 mr-1" />
              Open
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="h-7 px-2 text-xs"
              onClick={() => setIsExpanded(true)}
            >
              <Maximize2 className="h-3 w-3 mr-1" />
              Preview
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col overflow-hidden">
      <div className="flex-shrink-0 p-4 border-b bg-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Eye className="h-5 w-5 text-blue-600" />
            <h3 className="font-semibold text-gray-800">{fragment.title}</h3>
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
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col overflow-hidden">
        <div className="flex-shrink-0 px-4 pt-2">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="preview" className="flex items-center gap-2">
              <Eye className="h-4 w-4" />
              Preview
            </TabsTrigger>
            <TabsTrigger value="files" className="flex items-center gap-2">
              <Code className="h-4 w-4" />
              Files ({fileCount})
            </TabsTrigger>
          </TabsList>
        </div>
        
        <TabsContent value="preview" className="flex-1 p-4 overflow-hidden">
          <div className="relative h-full">
            <iframe
              src={fragment.sandboxUrl}
              className="w-full h-full rounded border bg-white shadow-sm"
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
        
        <TabsContent value="files" className="flex-1 p-4 overflow-hidden">
          <div className="h-full overflow-y-auto space-y-2">
            {Object.entries(files).map(([fileName, content]) => (
              <div key={fileName} className="bg-gray-50 rounded p-3">
                <div className="flex items-center gap-2 mb-2">
                  <Code className="h-4 w-4 text-gray-600 flex-shrink-0" />
                  <span className="font-mono text-sm font-medium truncate">{fileName}</span>
                </div>
                <pre className="text-xs text-gray-600 whitespace-pre-wrap max-h-32 overflow-y-auto bg-white p-2 rounded break-words">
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