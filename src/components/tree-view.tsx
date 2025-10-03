"use client";

import { useState } from "react";
import { ChevronRight, Folder, FolderOpen, FileText, Code2, Image, FileJson, Hash, FileCode } from "lucide-react";
import { cn } from "@/lib/utils";
import { TreeItem, TreeViewProps } from "@/types";

// Simplified file type icons with better colors
const getFileIcon = (fileName: string) => {
  const extension = fileName.split('.').pop()?.toLowerCase();

  switch (extension) {
    case 'tsx':
    case 'jsx':
      return <Code2 className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />;
    case 'ts':
    case 'js':
      return <FileCode className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />;
    case 'css':
    case 'scss':
    case 'sass':
      return <Hash className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />;
    case 'json':
      return <FileJson className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />;
    case 'md':
    case 'mdx':
      return <FileText className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />;
    case 'html':
      return <FileCode className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />;
    case 'png':
    case 'jpg':
    case 'jpeg':
    case 'gif':
    case 'webp':
    case 'svg':
    case 'ico':
      return <Image className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />;
    default:
      return <FileText className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />;
  }
};

interface TreeNodeProps {
  item: TreeItem;
  level: number;
  basePath: string;
  onFileSelect?: (filePath: string) => void;
  selectedFile?: string;
}

const TreeNode = ({ item, level, basePath, onFileSelect, selectedFile }: TreeNodeProps) => {
  const [isExpanded, setIsExpanded] = useState(level < 2); // Auto-expand first two levels

  if (typeof item === 'string') {
    // It's a file
    const filePath = basePath ? `${basePath}/${item}` : item;
    const isSelected = selectedFile === filePath;

    return (
      <div
        className={cn(
          "flex items-center gap-2 py-1.5 px-2 cursor-pointer text-sm transition-all duration-150",
          "hover:bg-muted/50",
          isSelected && "bg-primary/10 text-primary font-medium"
        )}
        style={{
          paddingLeft: `${level * 20 + 8}px`,
          animation: 'slideIn 0.2s ease-out'
        }}
        onClick={() => onFileSelect?.(filePath)}
      >
        <span>
          {getFileIcon(item)}
        </span>
        <span className={cn(
          "truncate",
          !isSelected && "text-foreground"
        )}>
          {item}
        </span>
      </div>
    );
  }

  // It's a folder
  const [folderName, ...children] = item;
  const folderPath = basePath ? `${basePath}/${folderName}` : folderName;

  return (
    <div>
      <div
        className={cn(
          "flex items-center gap-2 py-1.5 px-2 cursor-pointer text-sm transition-all duration-150",
          "hover:bg-muted/50 text-foreground"
        )}
        style={{ paddingLeft: `${level * 20 + 8}px` }}
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <ChevronRight
          className={cn(
            "h-3.5 w-3.5 text-muted-foreground transition-transform duration-200 flex-shrink-0",
            isExpanded && "rotate-90"
          )}
        />
        {isExpanded ? (
          <FolderOpen className="h-3.5 w-3.5 text-primary flex-shrink-0" />
        ) : (
          <Folder className="h-3.5 w-3.5 text-primary flex-shrink-0" />
        )}
        <span className="font-medium">{folderName}</span>
      </div>

      <div
        className={cn(
          "overflow-hidden transition-all duration-300",
          isExpanded ? "max-h-[5000px] opacity-100" : "max-h-0 opacity-0"
        )}
      >
        {isExpanded && children.map((child, index) => (
          <TreeNode
            key={`${folderPath}-${index}`}
            item={child}
            level={level + 1}
            basePath={folderPath}
            onFileSelect={onFileSelect}
            selectedFile={selectedFile}
          />
        ))}
      </div>
    </div>
  );
};

export const TreeView = ({ items, onFileSelect, selectedFile, basePath = "" }: TreeViewProps) => {
  return (
    <div className="h-full overflow-auto scrollbar-thin scrollbar-thumb-gray-600 bg-background">
      <div className="p-3">
        <div className="flex items-center gap-2 mb-4 px-2 py-2 border-b border-border">
          <FolderOpen className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm font-semibold text-foreground">Explorer</span>
        </div>

        <div className="space-y-0">
          {items.map((item, index) => (
            <TreeNode
              key={index}
              item={item}
              level={0}
              basePath={basePath}
              onFileSelect={onFileSelect}
              selectedFile={selectedFile}
            />
          ))}
        </div>
      </div>

      <style jsx>{`
        @keyframes slideIn {
          from {
            opacity: 0;
            transform: translateX(-10px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }
      `}</style>
    </div>
  );
};