"use client";

import { useState, useMemo } from "react";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable";
import { TreeView } from "@/components/tree-view";
import { CodeView } from "@/components/code-view";
import { FileBreadcrumbs } from "@/components/file-breadcrumbs";
import { convertFilesToTreeItems } from "@/lib/utils";
import { FileExplorerProps } from "@/types";
import { Files } from "lucide-react";

export const FileExplorer = ({ files, onFileSelect }: FileExplorerProps) => {
  const [currentFile, setCurrentFile] = useState<string>("");
  const [currentContent, setCurrentContent] = useState<string>("");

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
    };
    return langMap[extension] || 'text';
  };

  const handleFileSelect = (filePath: string) => {
    const content = files[filePath] || '';
    setCurrentFile(filePath);
    setCurrentContent(content);
    onFileSelect?.(filePath, content);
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
      <div className="h-full flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-center">
          <Files className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-500 dark:text-gray-400">
            No files available in this project
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-white dark:bg-gray-900">
      {/* Breadcrumbs */}
      <FileBreadcrumbs
        filePath={currentFile}
        onPathClick={handleBreadcrumbClick}
      />
      
      {/* Main content area */}
      <div className="flex-1 overflow-hidden">
        <ResizablePanelGroup direction="horizontal" className="h-full">
          {/* File Tree Panel */}
          <ResizablePanel defaultSize={35} minSize={25} maxSize={50}>
            <TreeView
              items={treeItems}
              onFileSelect={handleFileSelect}
              selectedFile={currentFile}
            />
          </ResizablePanel>

          <ResizableHandle />

          {/* Code View Panel */}
          <ResizablePanel defaultSize={65} minSize={50}>
            {currentFile && currentContent ? (
              <CodeView
                code={currentContent}
                lang={getFileLanguage(currentFile)}
                fileName={currentFile.split('/').pop()}
              />
            ) : (
              <div className="h-full flex items-center justify-center bg-gray-50 dark:bg-gray-900">
                <div className="text-center">
                  <Files className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500 dark:text-gray-400">
                    Select a file to view its contents
                  </p>
                </div>
              </div>
            )}
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>
    </div>
  );
};