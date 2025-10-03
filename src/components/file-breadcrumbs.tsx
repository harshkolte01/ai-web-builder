"use client";

import { ChevronRight, Home, FileText } from "lucide-react";
import { FileBreadcrumbsProps } from "@/types";

export const FileBreadcrumbs = ({ filePath, onPathClick }: FileBreadcrumbsProps) => {
  if (!filePath) {
    return (
      <div className="flex items-center gap-2 px-4 py-2.5 bg-background">
        <Home className="h-3.5 w-3.5 text-muted-foreground" />
        <span className="text-xs text-muted-foreground">No file selected</span>
      </div>
    );
  }

  const pathParts = filePath.split('/').filter(Boolean);
  
  return (
    <div className="flex items-center gap-1 px-4 py-2 overflow-x-auto scrollbar-thin scrollbar-thumb-gray-600 bg-background">
      <button
        className="flex items-center gap-1 px-2 py-1 text-xs text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-all duration-150"
        onClick={() => onPathClick?.('')}
      >
        <Home className="h-3 w-3" />
        <span className="hidden sm:inline">Root</span>
      </button>
      
      {pathParts.map((part, index) => {
        const isLast = index === pathParts.length - 1;
        const currentPath = pathParts.slice(0, index + 1).join('/');
        
        return (
          <div key={index} className="flex items-center gap-1 animate-fade-in">
            <ChevronRight className="h-3 w-3 text-muted-foreground/50" />
            {isLast ? (
              <div className="flex items-center gap-1.5 px-2 py-1 bg-muted">
                <FileText className="h-3 w-3 text-muted-foreground" />
                <span className="text-xs font-medium text-foreground">
                  {part}
                </span>
              </div>
            ) : (
              <button
                className="px-2 py-1 text-xs text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-all duration-150"
                onClick={() => onPathClick?.(currentPath)}
              >
                {part}
              </button>
            )}
          </div>
        );
      })}
      
      <style jsx>{`
        @keyframes fade-in {
          from {
            opacity: 0;
            transform: translateX(-5px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }
        
        .animate-fade-in {
          animation: fade-in 0.3s ease-out;
        }
      `}</style>
    </div>
  );
};