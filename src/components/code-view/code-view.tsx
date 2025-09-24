"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Copy, Check } from "lucide-react";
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
  const [copied, setCopied] = useState(false);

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

  return (
    <div className="relative h-full flex flex-col bg-gray-50 dark:bg-gray-900">
      {/* Header with file name and copy button */}
      <div className="flex items-center justify-between px-4 py-2 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-2">
          {fileName && (
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
              {fileName}
            </span>
          )}
          <span className="text-xs text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded">
            {lang.toUpperCase()}
          </span>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={handleCopy}
          className="h-8 w-8 p-0"
        >
          {copied ? (
            <Check className="h-4 w-4 text-green-600" />
          ) : (
            <Copy className="h-4 w-4" />
          )}
        </Button>
      </div>

      {/* Code content */}
      <div className="flex-1 overflow-auto">
        <pre className={cn("h-full m-0 p-4 text-sm", `language-${prismLanguage}`)}>
          <code
            ref={codeRef}
            className={`language-${prismLanguage}`}
          >
            {codeString}
          </code>
        </pre>
      </div>
    </div>
  );
};