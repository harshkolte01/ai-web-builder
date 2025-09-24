"use client";

import { useState } from "react";
import { ChevronRight, ChevronDown, Folder, FolderOpen } from "lucide-react";
import { cn } from "@/lib/utils";
import { TreeItem, TreeViewProps } from "@/types";

// File type icons mapping using Lucide icons
const getFileIcon = (fileName: string) => {
  const extension = fileName.split('.').pop()?.toLowerCase();
  
  switch (extension) {
    case 'tsx':
    case 'jsx':
      return '⚛️';
    case 'ts':
      return '🔷';
    case 'js':
      return '🟨';
    case 'css':
      return '🎨';
    case 'json':
      return '📋';
    case 'md':
      return '📝';
    case 'html':
      return '🌐';
    case 'png':
    case 'jpg':
    case 'jpeg':
    case 'gif':
    case 'webp':
      return '🖼️';
    case 'svg':
      return '🎨';
    default:
      return '📄';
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
  const [isExpanded, setIsExpanded] = useState(true);
  
  if (typeof item === 'string') {
    // It's a file
    const filePath = basePath ? `${basePath}/${item}` : item;
    const isSelected = selectedFile === filePath;
    
    return (
      <div
        className={cn(
          "flex items-center gap-1 py-1 px-1 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors text-sm",
          isSelected && "bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300"
        )}
        style={{ paddingLeft: `${level * 12 + 8}px` }}
        onClick={() => onFileSelect?.(filePath)}
      >
        <span className="text-xs mr-1">{getFileIcon(item)}</span>
        <span className="text-sm truncate text-gray-700 dark:text-gray-300">{item}</span>
      </div>
    );
  }
  
  // It's a folder
  const [folderName, ...children] = item;
  const folderPath = basePath ? `${basePath}/${folderName}` : folderName;
  
  return (
    <div>
      <div
        className="flex items-center gap-1 py-1 px-1 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors text-sm"
        style={{ paddingLeft: `${level * 12 + 8}px` }}
        onClick={() => setIsExpanded(!isExpanded)}
      >
        {isExpanded ? (
          <ChevronDown className="h-3 w-3 text-gray-500 dark:text-gray-400" />
        ) : (
          <ChevronRight className="h-3 w-3 text-gray-500 dark:text-gray-400" />
        )}
        {isExpanded ? (
          <FolderOpen className="h-4 w-4 text-blue-500 dark:text-blue-400" />
        ) : (
          <Folder className="h-4 w-4 text-blue-500 dark:text-blue-400" />
        )}
        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
          {folderName}
        </span>
      </div>
      
      {isExpanded && (
        <div>
          {children.map((child, index) => (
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
      )}
    </div>
  );
};

export const TreeView = ({ items, onFileSelect, selectedFile, basePath = "" }: TreeViewProps) => {
  return (
    <div className="h-full overflow-auto bg-gray-50 dark:bg-gray-900 border-r border-gray-200 dark:border-gray-700">
      <div className="p-1">
        <div className="flex items-center gap-2 mb-2 px-2 py-1">
          <Folder className="h-4 w-4 text-blue-500 dark:text-blue-400" />
          <span className="text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wide">
            Files
          </span>
        </div>
        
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
  );
};