import { prisma } from "@/lib/db";

export interface ProjectState {
  files: Record<string, string>;
  dependencies: Record<string, string>;
  configs: Record<string, any>;
  theme: {
    globalStyles: string;
    themeConfig: any;
    preservedClasses: string[];
  };
  metadata: {
    lastUpdated: Date;
    version: string;
    structure: string[];
    sandboxId?: string;
  };
}

export interface DiffPatch {
  filePath: string;
  operation: 'create' | 'update' | 'delete';
  oldContent?: string;
  newContent?: string;
  patch: string; // unified diff format
  lineNumbers: {
    start: number;
    end: number;
  };
}

export class ProjectStateManager {
  private projectId: string;
  private state: ProjectState | null = null;

  constructor(projectId: string) {
    this.projectId = projectId;
  }

  /**
   * Load project state from database
   */
  async loadState(): Promise<ProjectState> {
    try {
      // Get the latest fragment with project state
      const latestMessage = await prisma.message.findFirst({
        where: {
          project: {
            id: this.projectId
          },
          role: 'ASSISTANT',
          type: 'RESULT'
        },
        include: {
          fragment: true
        },
        orderBy: {
          createdAt: 'desc'
        }
      });

      if (!latestMessage?.fragment) {
        // Return empty state for new projects
        return this.createEmptyState();
      }

      const fragmentData = latestMessage.fragment.files as any;
      
      // Extract project state from fragment
      if (fragmentData?.agentState) {
        const agentState = fragmentData.agentState;
        
        this.state = {
          files: agentState.files || {},
          dependencies: agentState.projectStructure?.dependencies || {},
          configs: agentState.projectStructure?.configs || {},
          theme: {
            globalStyles: this.extractGlobalStyles(agentState.files),
            themeConfig: this.extractThemeConfig(agentState.projectStructure?.configs),
            preservedClasses: this.extractPreservedClasses(agentState.files)
          },
          metadata: {
            lastUpdated: new Date(latestMessage.updatedAt),
            version: this.generateVersion(),
            structure: agentState.projectStructure?.fileTree || [],
            sandboxId: fragmentData.sandboxId
          }
        };
      } else {
        // Fallback to files-only state
        const files = Array.isArray(fragmentData?.files) 
          ? fragmentData.files.reduce((acc: Record<string, string>, file: any) => {
              if (file.path && file.content) {
                acc[file.path] = file.content;
              }
              return acc;
            }, {})
          : fragmentData?.files || {};

        this.state = {
          files,
          dependencies: {},
          configs: {},
          theme: {
            globalStyles: this.extractGlobalStyles(files),
            themeConfig: {},
            preservedClasses: this.extractPreservedClasses(files)
          },
          metadata: {
            lastUpdated: new Date(latestMessage.updatedAt),
            version: this.generateVersion(),
            structure: Object.keys(files),
            sandboxId: fragmentData.sandboxId
          }
        };
      }

      return this.state;
    } catch (error) {
      console.error('Error loading project state:', error);
      return this.createEmptyState();
    }
  }

  /**
   * Save project state to database
   */
  async saveState(messageId: string, patches?: DiffPatch[]): Promise<void> {
    if (!this.state) {
      throw new Error('No state to save');
    }

    try {
      // Update the fragment with new state
      await prisma.fragment.upsert({
        where: {
          messageID: messageId
        },
        create: {
          messageID: messageId,
          sandboxUrl: '', // Will be updated by trigger function
          title: 'Project State',
          files: {
            files: Object.entries(this.state.files).map(([path, content]) => ({
              path,
              content
            })),
            agentState: {
              summary: `Project updated at ${new Date().toISOString()}`,
              files: this.state.files,
              projectStructure: {
                allFiles: this.state.files,
                dependencies: this.state.dependencies,
                configs: this.state.configs,
                fileTree: this.state.metadata.structure
              }
            },
            projectState: JSON.parse(JSON.stringify(this.state)),
            ...(patches && { diffPatches: JSON.parse(JSON.stringify(patches)) })
          }
        },
        update: {
          files: {
            files: Object.entries(this.state.files).map(([path, content]) => ({
              path,
              content
            })),
            agentState: {
              summary: `Project updated at ${new Date().toISOString()}`,
              files: this.state.files,
              projectStructure: {
                allFiles: this.state.files,
                dependencies: this.state.dependencies,
                configs: this.state.configs,
                fileTree: this.state.metadata.structure
              }
            },
            projectState: JSON.parse(JSON.stringify(this.state)),
            ...(patches && { diffPatches: JSON.parse(JSON.stringify(patches)) })
          }
        }
      });
    } catch (error) {
      console.error('Error saving project state:', error);
      throw error;
    }
  }

  /**
   * Update files in the state
   */
  updateFiles(fileUpdates: Record<string, string>): void {
    if (!this.state) {
      this.state = this.createEmptyState();
    }

    // Update files
    Object.entries(fileUpdates).forEach(([path, content]) => {
      this.state!.files[path] = content;
    });

    // Update metadata
    this.state.metadata.lastUpdated = new Date();
    this.state.metadata.version = this.generateVersion();
    this.state.metadata.structure = Object.keys(this.state.files);

    // Update theme if global styles changed
    this.state.theme.globalStyles = this.extractGlobalStyles(this.state.files);
    this.state.theme.preservedClasses = this.extractPreservedClasses(this.state.files);
  }

  /**
   * Get current state
   */
  getState(): ProjectState | null {
    return this.state;
  }

  /**
   * Get files for AI context
   */
  getFilesForContext(): Record<string, string> {
    return this.state?.files || {};
  }

  /**
   * Get theme preservation rules
   */
  getThemePreservationRules(): string {
    if (!this.state?.theme) {
      return '';
    }

    return `
THEME PRESERVATION RULES:
- Global styles: ${this.state.theme.globalStyles ? 'PRESERVE' : 'NONE'}
- Theme classes: ${this.state.theme.preservedClasses.join(', ')}
- Theme config: ${JSON.stringify(this.state.theme.themeConfig, null, 2)}

IMPORTANT: Do not remove or overwrite these theme elements. Only extend or modify non-conflicting styles.
`;
  }

  private createEmptyState(): ProjectState {
    return {
      files: {},
      dependencies: {},
      configs: {},
      theme: {
        globalStyles: '',
        themeConfig: {},
        preservedClasses: []
      },
      metadata: {
        lastUpdated: new Date(),
        version: '1.0.0',
        structure: []
      }
    };
  }

  private extractGlobalStyles(files: Record<string, string>): string {
    // Look for global CSS files
    const globalCssFiles = Object.entries(files).filter(([path]) => 
      path.includes('globals.css') || 
      path.includes('global.css') || 
      path.includes('app.css') ||
      path.includes('index.css')
    );

    return globalCssFiles.map(([, content]) => content).join('\n');
  }

  private extractThemeConfig(configs: Record<string, any>): any {
    // Extract theme configuration from tailwind.config, next.config, etc.
    const themeConfigs = ['tailwind.config.js', 'tailwind.config.ts', 'theme.config.js'];
    
    for (const configFile of themeConfigs) {
      if (configs[configFile]) {
        try {
          // Extract theme configuration
          const config = typeof configs[configFile] === 'string' 
            ? JSON.parse(configs[configFile])
            : configs[configFile];
          
          if (config.theme) {
            return config.theme;
          }
        } catch (error) {
          console.warn(`Failed to parse theme config from ${configFile}:`, error);
        }
      }
    }

    return {};
  }

  private extractPreservedClasses(files: Record<string, string>): string[] {
    const preservedClasses: Set<string> = new Set();

    // Extract commonly used theme classes from files
    Object.values(files).forEach(content => {
      // Look for Tailwind theme classes
      const themeClassRegex = /(?:bg-|text-|border-|from-|to-|via-)(primary|secondary|accent|muted|destructive|success|warning|info)(?:-\w+)?/g;
      const matches = content.match(themeClassRegex);
      
      if (matches) {
        matches.forEach(match => preservedClasses.add(match));
      }

      // Look for CSS custom properties
      const customPropRegex = /var\(--[\w-]+\)/g;
      const customProps = content.match(customPropRegex);
      
      if (customProps) {
        customProps.forEach(prop => preservedClasses.add(prop));
      }
    });

    return Array.from(preservedClasses);
  }

  private generateVersion(): string {
    // Simple version generation based on timestamp
    const now = new Date();
    return `${now.getFullYear()}.${now.getMonth() + 1}.${now.getDate()}.${now.getHours()}${now.getMinutes()}`;
  }
}

/**
 * Utility function to create project state manager
 */
export function createProjectStateManager(projectId: string): ProjectStateManager {
  return new ProjectStateManager(projectId);
}