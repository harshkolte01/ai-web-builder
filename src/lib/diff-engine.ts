import { DiffPatch } from "./project-state-manager";

export interface DiffOptions {
  preserveTheme: boolean;
  preserveGlobalStyles: boolean;
  contextLines: number;
}

export class DiffEngine {
  private options: DiffOptions;

  constructor(options: Partial<DiffOptions> = {}) {
    this.options = {
      preserveTheme: true,
      preserveGlobalStyles: true,
      contextLines: 3,
      ...options
    };
  }

  /**
   * Generate unified diff patches between old and new content
   */
  generateDiff(oldContent: string, newContent: string, filePath: string): DiffPatch | null {
    if (oldContent === newContent) {
      return null; // No changes
    }

    const oldLines = oldContent.split('\n');
    const newLines = newContent.split('\n');
    
    // Generate unified diff
    const patch = this.createUnifiedDiff(oldLines, newLines, filePath);
    
    if (!patch) {
      return null;
    }

    // Determine operation type
    let operation: 'create' | 'update' | 'delete';
    if (oldContent === '') {
      operation = 'create';
    } else if (newContent === '') {
      operation = 'delete';
    } else {
      operation = 'update';
    }

    // Find line numbers for the change
    const lineNumbers = this.findChangeLineNumbers(oldLines, newLines);

    return {
      filePath,
      operation,
      oldContent: oldContent || undefined,
      newContent: newContent || undefined,
      patch,
      lineNumbers
    };
  }

  /**
   * Generate multiple diff patches for file changes
   */
  generateMultipleDiffs(
    oldFiles: Record<string, string>,
    newFiles: Record<string, string>
  ): DiffPatch[] {
    const patches: DiffPatch[] = [];
    const allFilePaths = new Set([...Object.keys(oldFiles), ...Object.keys(newFiles)]);

    for (const filePath of allFilePaths) {
      const oldContent = oldFiles[filePath] || '';
      const newContent = newFiles[filePath] || '';
      
      const patch = this.generateDiff(oldContent, newContent, filePath);
      if (patch) {
        patches.push(patch);
      }
    }

    return patches;
  }

  /**
   * Apply diff patches to existing content
   */
  applyPatches(
    originalFiles: Record<string, string>,
    patches: DiffPatch[]
  ): Record<string, string> {
    const result = { ...originalFiles };

    for (const patch of patches) {
      try {
        switch (patch.operation) {
          case 'create':
            result[patch.filePath] = patch.newContent || '';
            break;
          case 'delete':
            delete result[patch.filePath];
            break;
          case 'update':
            if (patch.newContent !== undefined) {
              result[patch.filePath] = patch.newContent;
            } else {
              // Apply unified diff patch
              result[patch.filePath] = this.applyUnifiedDiff(
                result[patch.filePath] || '',
                patch.patch
              );
            }
            break;
        }
      } catch (error) {
        console.error(`Failed to apply patch for ${patch.filePath}:`, error);
        // Continue with other patches
      }
    }

    return result;
  }

  /**
   * Generate AI prompt for diff-based updates
   */
  generateDiffPrompt(
    userRequest: string,
    currentFiles: Record<string, string>,
    themePreservationRules: string
  ): string {
    const filesList = Object.keys(currentFiles).slice(0, 20).join('\n');
    const hasMoreFiles = Object.keys(currentFiles).length > 20;

    return `
🔄 DIFF-BASED UPDATE REQUEST

User Request: ${userRequest}

CURRENT PROJECT FILES (${Object.keys(currentFiles).length} total):
${filesList}
${hasMoreFiles ? '... and more files' : ''}

${themePreservationRules}

IMPORTANT INSTRUCTIONS:
1. ONLY return minimal changes in unified diff format
2. DO NOT regenerate entire files unless absolutely necessary
3. Preserve existing functionality and styling
4. Use the readFiles tool to examine current file contents before making changes
5. Use the createOrUpdateFiles tool to apply only the changed files

For each file you need to modify:
1. First read the current content using readFiles tool
2. Make minimal targeted changes
3. Update only the files that need changes

Example response format:
"I'll help you ${userRequest}. Let me first examine the current files and then apply minimal changes."

Then use the tools to:
1. Read relevant files
2. Apply targeted updates
3. Preserve all existing themes and global styles
`;
  }

  /**
   * Create unified diff format
   */
  private createUnifiedDiff(oldLines: string[], newLines: string[], filePath: string): string {
    const diff = this.computeLCS(oldLines, newLines);
    return this.formatUnifiedDiff(diff, filePath);
  }

  /**
   * Apply unified diff patch to content
   */
  private applyUnifiedDiff(originalContent: string, patch: string): string {
    const lines = originalContent.split('\n');
    const patchLines = patch.split('\n');
    
    let currentLine = 0;
    let result: string[] = [];
    
    for (const patchLine of patchLines) {
      if (patchLine.startsWith('@@')) {
        // Parse hunk header
        const match = patchLine.match(/@@ -(\d+),?\d* \+(\d+),?\d* @@/);
        if (match) {
          const oldStart = parseInt(match[1]) - 1;
          // Copy lines before the change
          while (currentLine < oldStart) {
            result.push(lines[currentLine]);
            currentLine++;
          }
        }
      } else if (patchLine.startsWith('-')) {
        // Remove line
        currentLine++;
      } else if (patchLine.startsWith('+')) {
        // Add line
        result.push(patchLine.substring(1));
      } else if (patchLine.startsWith(' ')) {
        // Context line
        result.push(patchLine.substring(1));
        currentLine++;
      }
    }
    
    // Copy remaining lines
    while (currentLine < lines.length) {
      result.push(lines[currentLine]);
      currentLine++;
    }
    
    return result.join('\n');
  }

  /**
   * Compute Longest Common Subsequence for diff generation
   */
  private computeLCS(oldLines: string[], newLines: string[]): Array<{
    type: 'equal' | 'delete' | 'insert';
    oldIndex?: number;
    newIndex?: number;
    line: string;
  }> {
    const m = oldLines.length;
    const n = newLines.length;
    const dp: number[][] = Array(m + 1).fill(null).map(() => Array(n + 1).fill(0));

    // Build LCS table
    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        if (oldLines[i - 1] === newLines[j - 1]) {
          dp[i][j] = dp[i - 1][j - 1] + 1;
        } else {
          dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
        }
      }
    }

    // Backtrack to find the diff
    const result: Array<{
      type: 'equal' | 'delete' | 'insert';
      oldIndex?: number;
      newIndex?: number;
      line: string;
    }> = [];

    let i = m, j = n;
    while (i > 0 || j > 0) {
      if (i > 0 && j > 0 && oldLines[i - 1] === newLines[j - 1]) {
        result.unshift({
          type: 'equal',
          oldIndex: i - 1,
          newIndex: j - 1,
          line: oldLines[i - 1]
        });
        i--;
        j--;
      } else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) {
        result.unshift({
          type: 'insert',
          newIndex: j - 1,
          line: newLines[j - 1]
        });
        j--;
      } else if (i > 0) {
        result.unshift({
          type: 'delete',
          oldIndex: i - 1,
          line: oldLines[i - 1]
        });
        i--;
      }
    }

    return result;
  }

  /**
   * Format diff as unified diff
   */
  private formatUnifiedDiff(
    diff: Array<{
      type: 'equal' | 'delete' | 'insert';
      oldIndex?: number;
      newIndex?: number;
      line: string;
    }>,
    filePath: string
  ): string {
    const result: string[] = [];
    result.push(`--- a/${filePath}`);
    result.push(`+++ b/${filePath}`);

    let oldLineNum = 1;
    let newLineNum = 1;
    let hunkStart = -1;
    let hunkLines: string[] = [];

    const flushHunk = () => {
      if (hunkLines.length > 0) {
        const oldCount = hunkLines.filter(l => l.startsWith('-') || l.startsWith(' ')).length;
        const newCount = hunkLines.filter(l => l.startsWith('+') || l.startsWith(' ')).length;
        result.push(`@@ -${hunkStart},${oldCount} +${hunkStart},${newCount} @@`);
        result.push(...hunkLines);
        hunkLines = [];
      }
    };

    for (const item of diff) {
      if (item.type === 'equal') {
        if (hunkLines.length > 0) {
          hunkLines.push(` ${item.line}`);
        }
        oldLineNum++;
        newLineNum++;
      } else {
        if (hunkStart === -1) {
          hunkStart = oldLineNum;
        }
        
        if (item.type === 'delete') {
          hunkLines.push(`-${item.line}`);
          oldLineNum++;
        } else if (item.type === 'insert') {
          hunkLines.push(`+${item.line}`);
          newLineNum++;
        }
      }
    }

    flushHunk();
    return result.join('\n');
  }

  /**
   * Find line numbers where changes occur
   */
  private findChangeLineNumbers(oldLines: string[], newLines: string[]): {
    start: number;
    end: number;
  } {
    let start = 0;
    let end = Math.max(oldLines.length, newLines.length);

    // Find first different line
    for (let i = 0; i < Math.min(oldLines.length, newLines.length); i++) {
      if (oldLines[i] !== newLines[i]) {
        start = i + 1; // 1-based line numbers
        break;
      }
    }

    // Find last different line
    for (let i = Math.min(oldLines.length, newLines.length) - 1; i >= 0; i--) {
      if (oldLines[i] !== newLines[i]) {
        end = i + 1; // 1-based line numbers
        break;
      }
    }

    return { start, end };
  }
}

/**
 * Utility function to create diff engine
 */
export function createDiffEngine(options?: Partial<DiffOptions>): DiffEngine {
  return new DiffEngine(options);
}

/**
 * Quick utility to generate diff between two file sets
 */
export function generateFileDiffs(
  oldFiles: Record<string, string>,
  newFiles: Record<string, string>,
  options?: Partial<DiffOptions>
): DiffPatch[] {
  const engine = createDiffEngine(options);
  return engine.generateMultipleDiffs(oldFiles, newFiles);
}

/**
 * Quick utility to apply patches to files
 */
export function applyFilePatches(
  originalFiles: Record<string, string>,
  patches: DiffPatch[]
): Record<string, string> {
  const engine = createDiffEngine();
  return engine.applyPatches(originalFiles, patches);
}