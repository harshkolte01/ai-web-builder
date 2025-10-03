"use client";

import { useState, useMemo } from "react";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable";
import { TreeView } from "@/components/tree-view";
import { CodeView } from "@/components/code-view";
import { FileBreadcrumbs } from "@/components/file-breadcrumbs";
import { convertFilesToTreeItems } from "@/lib/utils";
import { FileExplorerProps } from "@/types";
import { FileText, FolderOpen } from "lucide-react";

export const FileExplorer = ({ files, onFileSelect }: FileExplorerProps) => {
  const [currentFile, setCurrentFile] = useState<string>("");
  const [currentContent, setCurrentContent] = useState<string>("");
  const [isTransitioning, setIsTransitioning] = useState(false);

  // Convert files to tree structure
  const treeItems = useMemo(() => {
    return convertFilesToTreeItems(files);
  }, [files]);

  // Get file extension for syntax highlighting
  const getFileLanguage = (fileName: string): string => {
    const extension = fileName.split('.').pop()?.toLowerCase() || '';
    const langMap: Record<string, string> = {
      'tsx': 'tsx',
      'jsx': 'jsx',
      'ts': 'typescript',
      'js': 'javascript',
      'css': 'css',
      'json': 'json',
      'md': 'markdown',
      'html': 'html',
      'py': 'python',
      'java': 'java',
      'cpp': 'cpp',
      'c': 'c',
      'go': 'go',
      'rs': 'rust',
      'php': 'php',
      'rb': 'ruby',
      'swift': 'swift',
      'kt': 'kotlin',
      'scala': 'scala',
      'sh': 'bash',
      'yaml': 'yaml',
      'yml': 'yaml',
      'xml': 'xml',
      'sql': 'sql',
    };
    return langMap[extension] || 'text';
  };

  const handleFileSelect = (filePath: string) => {
    setIsTransitioning(true);
    setTimeout(() => {
      const content = files[filePath] || '';
      setCurrentFile(filePath);
      setCurrentContent(content);
      onFileSelect?.(filePath, content);
      setIsTransitioning(false);
    }, 150);
  };

  const handleBreadcrumbClick = (path: string) => {
    if (path && files[path]) {
      handleFileSelect(path);
    }
  };

  // Check if there are any files
  const hasFiles = Object.keys(files).length > 0;

  if (!hasFiles) {
    return (
      <div className="h-full flex items-center justify-center bg-background">
        <div className="text-center animate-fade-in">
          <FolderOpen className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
          <p className="text-foreground font-medium">
            No files available
          </p>
          <p className="text-sm text-muted-foreground mt-1">
            This project is empty
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-background">
      {/* Breadcrumbs */}
      <div className="border-b border-border bg-background">
        <FileBreadcrumbs
          filePath={currentFile}
          onPathClick={handleBreadcrumbClick}
        />
      </div>
      
      {/* Main content area */}
      <div className="flex-1 overflow-hidden">
        <ResizablePanelGroup direction="horizontal" className="h-full">
          {/* File Tree Panel */}
          <ResizablePanel defaultSize={30} minSize={20} maxSize={45}>
            <div className="h-full border-r border-border">
              <TreeView
                items={treeItems}
                onFileSelect={handleFileSelect}
                selectedFile={currentFile}
              />
            </div>
          </ResizablePanel>

          <ResizableHandle className="w-1 bg-border hover:bg-primary transition-colors duration-200" />

          {/* Code View Panel */}
          <ResizablePanel defaultSize={70} minSize={50}>
            <div className={`h-full transition-opacity duration-300 ${isTransitioning ? 'opacity-0' : 'opacity-100'}`}>
              {currentFile && currentContent ? (
                <CodeView
                  code={currentContent}
                  lang={getFileLanguage(currentFile)}
                  fileName={currentFile.split('/').pop()}
                />
              ) : (
                <div className="h-full flex items-center justify-center bg-background">
                  <div className="text-center animate-fade-in">
                    <FileText className="h-14 w-14 text-muted-foreground mx-auto mb-4" />
                    <p className="text-foreground font-medium">
                      Select a file to view
                    </p>
                    <p className="text-sm text-muted-foreground mt-1">
                      Choose from the file tree on the left
                    </p>
                  </div>
                </div>
              )}
            </div>
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>
    </div>
  );
};