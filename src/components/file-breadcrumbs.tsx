"use client";

import { ChevronRight, Home } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { FileBreadcrumbsProps } from "@/types";

export const FileBreadcrumbs = ({ filePath, onPathClick }: FileBreadcrumbsProps) => {
  if (!filePath) {
    return (
      <div className="flex items-center gap-2 px-4 py-2 bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
        <Home className="h-4 w-4 text-gray-500" />
        <span className="text-sm text-gray-600 dark:text-gray-400">No file selected</span>
      </div>
    );
  }

  const pathParts = filePath.split('/').filter(Boolean);
  
  return (
    <div className="flex items-center gap-1 px-4 py-2 bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 overflow-x-auto">
      <Button
        variant="ghost"
        size="sm"
        className="h-6 px-2 text-xs text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100"
        onClick={() => onPathClick?.('')}
      >
        <Home className="h-3 w-3 mr-1" />
        Root
      </Button>
      
      {pathParts.map((part, index) => {
        const isLast = index === pathParts.length - 1;
        const currentPath = pathParts.slice(0, index + 1).join('/');
        
        return (
          <div key={index} className="flex items-center gap-1">
            <ChevronRight className="h-3 w-3 text-gray-400" />
            <Button
              variant="ghost"
              size="sm"
              className={cn(
                "h-6 px-2 text-xs hover:text-gray-900 dark:hover:text-gray-100",
                isLast 
                  ? "text-gray-900 dark:text-gray-100 font-medium" 
                  : "text-gray-600 dark:text-gray-400"
              )}
              onClick={() => onPathClick?.(currentPath)}
            >
              {part}
            </Button>
          </div>
        );
      })}
    </div>
  );
};