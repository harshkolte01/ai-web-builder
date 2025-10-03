"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Copy, Check, Hash, WrapText, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { CodeViewProps } from "@/types";

// Import Prism.js
import Prism from "prismjs";
import "prismjs/components/prism-javascript";
import "prismjs/components/prism-jsx";
import "prismjs/components/prism-tsx";
import "prismjs/components/prism-typescript";
import "prismjs/components/prism-css";
import "prismjs/components/prism-json";
import "prismjs/components/prism-markdown";
import "./code-theme.css";

export const CodeView = ({ code, lang, fileName }: CodeViewProps) => {
  const codeRef = useRef<HTMLElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);
  const [showLineNumbers, setShowLineNumbers] = useState(true);
  const [wordWrap, setWordWrap] = useState(false);
  const [highlightedLine, setHighlightedLine] = useState<number | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [showSearch, setShowSearch] = useState(false);

  // Map common file extensions to Prism language identifiers
  const getLanguage = (language: string): string => {
    const langMap: Record<string, string> = {
      js: "javascript",
      jsx: "jsx",
      ts: "typescript",
      tsx: "tsx",
      css: "css",
      json: "json",
      md: "markdown",
      html: "markup",
      xml: "markup",
    };
    return langMap[language.toLowerCase()] || language.toLowerCase();
  };

  const prismLanguage = getLanguage(lang);

  // Ensure code is a string
  const codeString = typeof code === 'string' ? code : JSON.stringify(code, null, 2);
  const lines = codeString.split('\n');

  useEffect(() => {
    if (codeRef.current) {
      // Highlight the code
      Prism.highlightElement(codeRef.current);
    }
  }, [codeString, prismLanguage]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(codeString);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy code:", err);
    }
  };

  const handleCopyLine = async (lineNumber: number) => {
    try {
      const line = lines[lineNumber - 1];
      await navigator.clipboard.writeText(line);
      // Brief visual feedback
      setHighlightedLine(lineNumber);
      setTimeout(() => setHighlightedLine(null), 1000);
    } catch (err) {
      console.error("Failed to copy line:", err);
    }
  };

  const handleLineClick = (lineNumber: number) => {
    setHighlightedLine(highlightedLine === lineNumber ? null : lineNumber);
  };

  const getHighlightedCode = () => {
    if (!searchTerm) return codeString;
    
    const regex = new RegExp(`(${searchTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    return codeString.replace(regex, '<mark class="bg-yellow-200 dark:bg-yellow-800">$1</mark>');
  };

  return (
    <div className="relative h-full flex flex-col bg-background">
      {/* Header with file name and controls */}
      <div className="flex items-center justify-between px-4 py-2 bg-card border-b border-border">
        <div className="flex items-center gap-2">
          {fileName && (
            <span className="text-sm font-medium text-card-foreground">
              {fileName}
            </span>
          )}
          <span className="text-xs text-muted-foreground bg-muted px-2 py-1 rounded">
            {lang.toUpperCase()}
          </span>
        </div>
        
        <div className="flex items-center gap-1">
          {/* Search toggle */}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowSearch(!showSearch)}
            className="h-8 w-8 p-0"
            title="Search in code"
          >
            <Search className="h-4 w-4" />
          </Button>
          
          {/* Line numbers toggle */}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowLineNumbers(!showLineNumbers)}
            className="h-8 w-8 p-0"
            title="Toggle line numbers"
          >
            <Hash className={cn("h-4 w-4", showLineNumbers && "text-primary")} />
          </Button>
          
          {/* Word wrap toggle */}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setWordWrap(!wordWrap)}
            className="h-8 w-8 p-0"
            title="Toggle word wrap"
          >
            <WrapText className={cn("h-4 w-4", wordWrap && "text-primary")} />
          </Button>
          
          {/* Copy button */}
          <Button
            variant="ghost"
            size="sm"
            onClick={handleCopy}
            className="h-8 w-8 p-0"
            title="Copy all code"
          >
            {copied ? (
              <Check className="h-4 w-4 text-green-600" />
            ) : (
              <Copy className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>

      {/* Search bar */}
      {showSearch && (
        <div className="px-4 py-2 bg-muted border-b border-border">
          <input
            type="text"
            placeholder="Search in code..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full px-3 py-1 text-sm bg-background border border-border rounded focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
      )}

      {/* Code content with synchronized line numbers */}
      <div className="flex-1 overflow-auto bg-background" ref={containerRef}>
        <div className="flex min-h-full">
          {/* Line numbers column */}
          {showLineNumbers && (
            <div className="flex-shrink-0 bg-muted/30 border-r border-border select-none sticky left-0 z-10">
              <div className="px-3 py-4 text-xs text-muted-foreground font-mono text-right min-w-[3rem]">
                {lines.map((_, index) => (
                  <div
                    key={index + 1}
                    className={cn(
                      "h-6 leading-6 cursor-pointer hover:bg-muted/80 px-1 flex items-center justify-end",
                      highlightedLine === index + 1 && "bg-primary/20 text-primary"
                    )}
                    onClick={() => handleLineClick(index + 1)}
                    onDoubleClick={() => handleCopyLine(index + 1)}
                    title="Click to highlight, double-click to copy line"
                    style={{ lineHeight: '1.5rem', height: '1.5rem' }}
                  >
                    {index + 1}
                  </div>
                ))}
              </div>
            </div>
          )}
          
          {/* Code content column */}
          <div className="flex-1 min-w-0">
            <pre
              className={cn(
                "m-0 p-4 text-sm font-mono bg-transparent",
                `language-${prismLanguage}`,
                wordWrap ? "whitespace-pre-wrap break-words" : "whitespace-pre overflow-x-auto"
              )}
              style={{
                lineHeight: '1.5rem',
                tabSize: 2,
                MozTabSize: 2
              } as React.CSSProperties}
            >
              <code
                ref={codeRef}
                className={cn(`language-${prismLanguage}`, "block")}
                style={{
                  lineHeight: '1.5rem',
                  fontFamily: 'ui-monospace, SFMono-Regular, "SF Mono", Consolas, "Liberation Mono", Menlo, monospace',
                  fontSize: '0.875rem'
                }}
              >
                {searchTerm ? (
                  <span dangerouslySetInnerHTML={{ __html: getHighlightedCode() }} />
                ) : (
                  codeString
                )}
              </code>
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};