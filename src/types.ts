// Tree structure for file explorer
export type TreeItem = string | [string, ...TreeItem[]];

// File explorer related types
export interface FileNode {
  name: string;
  path: string;
  type: 'file' | 'folder';
  children?: FileNode[];
}

export interface CodeViewProps {
  code: string;
  lang: string;
  fileName?: string;
}

export interface FileExplorerProps {
  files: Record<string, string>;
  onFileSelect?: (filePath: string, content: string) => void;
  selectedFile?: string;
}

export interface TreeViewProps {
  items: TreeItem[];
  onFileSelect?: (filePath: string) => void;
  selectedFile?: string;
  basePath?: string;
}

export interface FileBreadcrumbsProps {
  filePath: string;
  onPathClick?: (path: string) => void;
}