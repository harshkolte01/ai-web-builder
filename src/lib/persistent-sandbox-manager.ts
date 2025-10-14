import { Sandbox } from "@e2b/code-interpreter";
import { prisma } from "@/lib/db";
import { logger } from "@trigger.dev/sdk/v3";

export interface ProjectFile {
  path: string;
  content: string;
}

export interface SandboxInfo {
  id: string;
  url: string;
  status: 'active' | 'inactive' | 'expired' | 'error';
  createdAt: Date;
  lastChecked: Date;
}

export interface ProjectState {
  files: ProjectFile[];
  version: string;
  hash: string;
  themeConfig?: any;
}

// Type assertion helper for project with new fields
interface ExtendedProject {
  id: string;
  name: string;
  userId: string;
  createdAt: Date;
  updatedAt: Date;
  lastSandboxId?: string | null;
  sandboxUrl?: string | null;
  sandboxStatus?: string | null;
  lastSandboxCheck?: Date | null;
  sandboxCreatedAt?: Date | null;
  projectState?: any;
  lastStateHash?: string | null;
  themeConfig?: any;
  currentVersion?: string;
  totalUpdates?: number;
}

export class PersistentSandboxManager {
  private static readonly SANDBOX_TIMEOUT = 30 * 60 * 1000; // 30 minutes
  private static readonly MAX_RETRIES = 3;

  /**
   * Get or create a persistent sandbox for a project
   */
  static async getOrCreateSandbox(projectId: string): Promise<{
    sandbox: Sandbox;
    isNew: boolean;
    projectState?: ProjectState;
  }> {
    logger.log("Getting or creating sandbox for project", { projectId });

    // Get project with current sandbox info (using raw query to handle new fields)
    const project = await prisma.$queryRaw<ExtendedProject[]>`
      SELECT 
        id, name, "userId", "createdAt", "updatedAt",
        last_sandbox_id as "lastSandboxId",
        sandbox_url as "sandboxUrl", 
        sandbox_status as "sandboxStatus",
        last_sandbox_check as "lastSandboxCheck",
        sandbox_created_at as "sandboxCreatedAt",
        project_state as "projectState",
        last_state_hash as "lastStateHash",
        theme_config as "themeConfig",
        current_version as "currentVersion",
        total_updates as "totalUpdates"
      FROM projects 
      WHERE id = ${projectId}
      LIMIT 1
    `;

    if (!project || project.length === 0) {
      throw new Error(`Project ${projectId} not found`);
    }

    const projectData = project[0];

    // Try to reuse existing sandbox if it's still active
    if (projectData.lastSandboxId && projectData.sandboxStatus === 'active') {
      const isRecentlyChecked = projectData.lastSandboxCheck && 
        (Date.now() - projectData.lastSandboxCheck.getTime()) < 5 * 60 * 1000; // 5 minutes

      if (isRecentlyChecked) {
        logger.log("Using recently verified sandbox", { 
          sandboxId: projectData.lastSandboxId,
          lastChecked: projectData.lastSandboxCheck 
        });

        try {
          const sandbox = await Sandbox.connect(projectData.lastSandboxId);
          const projectState = this.parseProjectState(projectData);
          
          return {
            sandbox,
            isNew: false,
            projectState
          };
        } catch (error) {
          logger.warn("Failed to connect to existing sandbox, will create new one", {
            sandboxId: projectData.lastSandboxId,
            error: error instanceof Error ? error.message : 'Unknown error'
          });
        }
      } else {
        // Verify sandbox is still alive
        const isAlive = await this.verifySandboxHealth(projectData.lastSandboxId);
        if (isAlive) {
          logger.log("Verified existing sandbox is alive", { sandboxId: projectData.lastSandboxId });
          
          try {
            const sandbox = await Sandbox.connect(projectData.lastSandboxId);
            const projectState = this.parseProjectState(projectData);
            
            // Update last check time
            await prisma.$executeRaw`
              UPDATE projects 
              SET last_sandbox_check = NOW() 
              WHERE id = ${projectId}
            `;

            return {
              sandbox,
              isNew: false,
              projectState
            };
          } catch (error) {
            logger.warn("Failed to connect to verified sandbox", {
              sandboxId: projectData.lastSandboxId,
              error: error instanceof Error ? error.message : 'Unknown error'
            });
          }
        } else {
          logger.log("Existing sandbox is no longer alive", { sandboxId: projectData.lastSandboxId });
          
          // Mark sandbox as expired
          await prisma.$executeRaw`
            UPDATE projects 
            SET sandbox_status = 'expired', last_sandbox_check = NOW() 
            WHERE id = ${projectId}
          `;
        }
      }
    }

    // Create new sandbox
    logger.log("Creating new sandbox for project", { projectId });
    const sandbox = await this.createNewSandbox();
    const projectState = this.parseProjectState(projectData);

    // Update project with new sandbox info
    await prisma.$executeRaw`
      UPDATE projects 
      SET 
        last_sandbox_id = ${sandbox.sandboxId},
        sandbox_url = ${this.getSandboxUrl(sandbox, 3000)},
        sandbox_status = 'active',
        last_sandbox_check = NOW(),
        sandbox_created_at = NOW()
      WHERE id = ${projectId}
    `;

    // Restore project files to new sandbox if we have saved state
    if (projectState && projectState.files.length > 0) {
      logger.log("Restoring project files to new sandbox", { 
        fileCount: projectState.files.length,
        version: projectState.version 
      });
      
      await this.restoreFilesToSandbox(sandbox, projectState.files);
    }

    return {
      sandbox,
      isNew: true,
      projectState
    };
  }

  /**
   * Save project state to database
   */
  static async saveProjectState(
    projectId: string, 
    files: ProjectFile[], 
    themeConfig?: any
  ): Promise<void> {
    const stateHash = this.generateStateHash(files);
    const version = await this.getNextVersion(projectId);

    const projectState = {
      files,
      version,
      hash: stateHash,
      updatedAt: new Date().toISOString()
    };

    logger.log("Saving project state to database", {
      projectId,
      fileCount: files.length,
      version,
      hash: stateHash.substring(0, 8)
    });

    await prisma.$executeRaw`
      UPDATE projects 
      SET 
        project_state = ${JSON.stringify(projectState)}::jsonb,
        last_state_hash = ${stateHash},
        current_version = ${version},
        theme_config = ${themeConfig ? JSON.stringify(themeConfig) : null}::jsonb,
        total_updates = COALESCE(total_updates, 0) + 1
      WHERE id = ${projectId}
    `;
  }

  /**
   * Verify if a sandbox is still healthy
   */
  private static async verifySandboxHealth(sandboxId: string): Promise<boolean> {
    try {
      const sandbox = await Sandbox.connect(sandboxId);
      
      // Try a simple command to verify sandbox is responsive
      const result = await sandbox.commands.run('echo "health-check"');
      const isHealthy = result.exitCode === 0 && result.stdout.includes('health-check');
      
      logger.log("Sandbox health check result", { 
        sandboxId, 
        isHealthy,
        exitCode: result.exitCode 
      });
      
      return isHealthy;
    } catch (error) {
      logger.warn("Sandbox health check failed", {
        sandboxId,
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      return false;
    }
  }

  /**
   * Create a new E2B sandbox
   */
  private static async createNewSandbox(): Promise<Sandbox> {
    let lastError: Error | null = null;
    
    for (let attempt = 1; attempt <= this.MAX_RETRIES; attempt++) {
      try {
        logger.log(`Creating new sandbox (attempt ${attempt}/${this.MAX_RETRIES})`);
        
        const sandbox = await Sandbox.create(
          process.env.SANDBOX_TEMPLATE || "nextjs"
        );
        
        logger.log("Successfully created new sandbox", { 
          sandboxId: sandbox.sandboxId,
          attempt 
        });
        
        return sandbox;
      } catch (error) {
        lastError = error instanceof Error ? error : new Error('Unknown error');
        logger.warn(`Failed to create sandbox (attempt ${attempt}/${this.MAX_RETRIES})`, {
          error: lastError.message,
          attempt
        });
        
        if (attempt < this.MAX_RETRIES) {
          // Wait before retrying (exponential backoff)
          await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 1000));
        }
      }
    }
    
    throw new Error(`Failed to create sandbox after ${this.MAX_RETRIES} attempts: ${lastError?.message}`);
  }

  /**
   * Restore files to sandbox
   */
  private static async restoreFilesToSandbox(
    sandbox: Sandbox, 
    files: ProjectFile[]
  ): Promise<void> {
    logger.log("Restoring files to sandbox", { 
      sandboxId: sandbox.sandboxId,
      fileCount: files.length 
    });

    // Batch files to avoid overwhelming the sandbox
    const batchSize = 10;
    for (let i = 0; i < files.length; i += batchSize) {
      const batch = files.slice(i, i + batchSize);
      
      try {
        await Promise.all(
          batch.map(async (file) => {
            await sandbox.files.write(file.path, file.content);
          })
        );
        
        logger.log(`Restored batch ${Math.floor(i / batchSize) + 1}`, {
          filesInBatch: batch.length,
          totalRestored: Math.min(i + batchSize, files.length)
        });
      } catch (error) {
        logger.error("Failed to restore file batch", {
          batchStart: i,
          batchSize: batch.length,
          error: error instanceof Error ? error.message : 'Unknown error'
        });
        throw error;
      }
    }
  }

  /**
   * Parse project state from database
   */
  private static parseProjectState(project: ExtendedProject): ProjectState | undefined {
    if (!project.projectState) {
      return undefined;
    }

    try {
      const state = typeof project.projectState === 'string' 
        ? JSON.parse(project.projectState)
        : project.projectState;

      return {
        files: state.files || [],
        version: state.version || project.currentVersion || '1.0.0',
        hash: state.hash || project.lastStateHash || '',
        themeConfig: project.themeConfig
      };
    } catch (error) {
      logger.warn("Failed to parse project state", {
        projectId: project.id,
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      return undefined;
    }
  }

  /**
   * Generate hash for project state
   */
  private static generateStateHash(files: ProjectFile[]): string {
    const content = files
      .sort((a, b) => a.path.localeCompare(b.path))
      .map(f => `${f.path}:${f.content}`)
      .join('|');
    
    // Simple hash function (in production, use crypto.createHash)
    let hash = 0;
    for (let i = 0; i < content.length; i++) {
      const char = content.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    
    return Math.abs(hash).toString(16);
  }

  /**
   * Get next version number for project
   */
  private static async getNextVersion(projectId: string): Promise<string> {
    const result = await prisma.$queryRaw<{totalUpdates: number}[]>`
      SELECT COALESCE(total_updates, 0) as "totalUpdates"
      FROM projects 
      WHERE id = ${projectId}
    `;

    const totalUpdates = result[0]?.totalUpdates || 0;
    const nextUpdate = totalUpdates + 1;
    return `1.0.${nextUpdate}`;
  }

  /**
   * Get sandbox URL
   */
  private static getSandboxUrl(sandbox: Sandbox, port: number = 3000): string {
    return `https://${sandbox.sandboxId}.e2b.dev:${port}`;
  }

  /**
   * Clean up expired sandboxes (utility function)
   */
  static async cleanupExpiredSandboxes(): Promise<void> {
    const expiredThreshold = new Date(Date.now() - this.SANDBOX_TIMEOUT);
    
    const result = await prisma.$executeRaw`
      UPDATE projects 
      SET sandbox_status = 'expired' 
      WHERE sandbox_status = 'active' 
        AND last_sandbox_check < ${expiredThreshold}
    `;

    logger.log("Cleaned up expired sandboxes", { updatedCount: result });
  }
}