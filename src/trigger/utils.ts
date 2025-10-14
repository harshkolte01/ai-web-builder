import { Sandbox } from "@e2b/code-interpreter";
import { prisma } from "@/lib/db";

/**
 * Get or create a sandbox with the specified template
 * @param templateName - The name of the sandbox template
 * @returns Promise<Sandbox> - The sandbox instance
 */
export async function getSandbox(templateId?: string): Promise<Sandbox> {
  const actualTemplateId = templateId || process.env.SANDBOX_ID;
  
  if (!actualTemplateId) {
    throw new Error("Template ID is required. Please provide it as parameter or set SANDBOX_ID environment variable.");
  }
  
  try {
    const sandbox = await Sandbox.create(actualTemplateId, { timeoutMs: 12 * 60 * 1000 }); // 12 minutes
    return sandbox;
  } catch (error) {
    console.error("Error creating sandbox:", error);
    throw new Error(`Failed to create sandbox with template ID: ${actualTemplateId}`);
  }
}


/**
 * Get the sandbox URL for a specific port
 * @param sandbox - The sandbox instance
 * @param port - The port number (default: 3000)
 * @returns string - The HTTPS URL for the sandbox
 */
export function getSandboxUrl(sandbox: Sandbox, port: number = 3000): string {
  try {
    const host = sandbox.getHost(port);
    return `https://${host}`;
  } catch (error) {
    console.error("Error getting sandbox URL:", error);
    throw new Error(`Failed to get sandbox URL for port: ${port}`);
  }
}

/**
 * Get the first sandbox ID from a list of sandboxes
 * @param sandboxes - Array of sandbox instances
 * @returns string | null - The first sandbox ID or null if no sandboxes
 */
export function getFirstSandboxId(sandboxes: Sandbox[]): string | null {
  if (!sandboxes || sandboxes.length === 0) {
    return null;
  }
  
  return sandboxes[0].sandboxId;
}

/**
 * Clean up and close a sandbox
 * @param sandbox - The sandbox instance to close
 */
export async function closeSandbox(sandbox: Sandbox): Promise<void> {
  try {
    await sandbox.kill();
  } catch (error) {
    console.error("Error closing sandbox:", error);
    throw new Error("Failed to close sandbox");
  }
}

/**
 * Extract the last assistant text message content from AI response messages
 * @param messages - Array of message objects with role and content
 * @returns string - The last assistant message content or empty string
 */
export function lastAssistantTextMessageContent(messages: any[]): string {
  if (!messages || messages.length === 0) {
    return '';
  }

  // Find the last assistant message
  for (let i = messages.length - 1; i >= 0; i--) {
    const message = messages[i];
    if (message.role === 'assistant') {
      // Handle different content formats
      if (typeof message.content === 'string') {
        return message.content;
      } else if (Array.isArray(message.content)) {
        // Join multiple content parts if it's an array
        const textParts = message.content
          .filter((part: any) => part.type === 'text' || typeof part === 'string')
          .map((part: any) => typeof part === 'string' ? part : part.text || '')
          .filter((text: string) => text.trim().length > 0);
        
        return textParts.join(' ');
      }
    }
  }

  return '';
}

/**
 * Save fragment data to database with validation
 * @param data - Fragment data to save
 * @returns Promise<Fragment> - The created fragment
 */
export async function saveFragmentToDatabase(data: {
  messageId: string;
  sandboxUrl: string;
  title: string;
  files: Array<{path: string, content: string}>;
  agentState?: {
    summary: string,
    files: {[path: string]: string},
    projectStructure?: {
      allFiles: Record<string, string>;
      dependencies: Record<string, string>;
      configs: Record<string, any>;
      fileTree: string[];
    }
  };
}): Promise<any> {
  try {
    // Validate input data before saving
    if (!data.messageId || !data.sandboxUrl || !data.title) {
      throw new Error("Missing required fields: messageId, sandboxUrl, or title");
    }

    if (!data.files || !Array.isArray(data.files) || data.files.length === 0) {
      throw new Error("No valid files provided for fragment");
    }

    // Validate that files have meaningful content
    const validFiles = data.files.filter(file =>
      file.path &&
      file.content &&
      file.content.trim().length > 0
    );

    if (validFiles.length === 0) {
      throw new Error("No files with valid content found");
    }

    // Prepare fragment data with optional agent state and project structure
    const fragmentData = {
      messageID: data.messageId,
      sandboxUrl: data.sandboxUrl,
      title: data.title,
      files: {
        files: validFiles, // Only save files with valid content
        ...(data.agentState && {
          agentState: {
            summary: data.agentState.summary,
            files: data.agentState.files,
            ...(data.agentState.projectStructure && {
              projectStructure: {
                allFiles: data.agentState.projectStructure.allFiles,
                dependencies: data.agentState.projectStructure.dependencies,
                configs: data.agentState.projectStructure.configs,
                fileTree: data.agentState.projectStructure.fileTree
              }
            })
          }
        }) // Include agent state with project structure if provided
      }
    };

    const fragment = await prisma.fragment.create({
      data: fragmentData,
    });

    console.log("Fragment saved to database:", fragment.id, `with ${validFiles.length} valid files${data.agentState ? ' and agent state' : ''}`);
    return fragment;
  } catch (error) {
    console.error("Error saving fragment to database:", error);
    throw new Error(`Failed to save fragment to database: ${error instanceof Error ? error.message : "Unknown error"}`);
  }
}

/**
 * Get fragment by message ID
 * @param messageId - The message ID to find fragment for
 * @returns Promise<Fragment | null> - The fragment or null if not found
 */
export async function getFragmentByMessageId(messageId: string): Promise<any> {
  try {
    const fragment = await prisma.fragment.findUnique({
      where: {
        messageID: messageId,
      },
      include: {
        message: true,
      },
    });

    return fragment;
  } catch (error) {
    console.error("Error getting fragment from database:", error);
    throw new Error(`Failed to get fragment from database: ${error instanceof Error ? error.message : "Unknown error"}`);
  }
}

/**
 * Update fragment data
 * @param messageId - The message ID to update fragment for
 * @param data - Updated fragment data
 * @returns Promise<Fragment> - The updated fragment
 */
export async function updateFragment(messageId: string, data: {
  sandboxUrl?: string;
  title?: string;
  files?: Array<{path: string, content: string}>;
}): Promise<any> {
  try {
    const fragment = await prisma.fragment.update({
      where: {
        messageID: messageId,
      },
      data: {
        ...(data.sandboxUrl && { sandboxUrl: data.sandboxUrl }),
        ...(data.title && { title: data.title }),
        ...(data.files && { files: data.files }),
      },
    });

    console.log("Fragment updated in database:", fragment.id);
    return fragment;
  } catch (error) {
    console.error("Error updating fragment in database:", error);
    throw new Error(`Failed to update fragment in database: ${error instanceof Error ? error.message : "Unknown error"}`);
  }
}

/**
 * Scan complete project structure in E2B sandbox
 */
export async function scanProjectStructure(sandbox: Sandbox): Promise<{
  projectFiles: Record<string, string>;
  dependencies: Record<string, string>;
  configs: Record<string, any>;
  structure: string[];
}> {
  try {
    console.log("Starting project structure scan...");
    
    // 1. Get complete file structure (more comprehensive scan)
    const structureResult = await sandbox.commands.run(
      `find /home/user -type f -not -path "*/node_modules/*" -not -path "*/.next/*" -not -path "*/.git/*" -not -path "*/.*" | head -500`
    );
    
    const structure = structureResult.stdout.split('\n').filter(f => f.trim());
    console.log(`Found ${structure.length} files in project structure`);
    console.log("First 10 files:", structure.slice(0, 10));
    
    // 2. Read key configuration files
    const configFiles = [
      'package.json',
      'next.config.js',
      'next.config.ts',
      'tsconfig.json',
      'tailwind.config.js',
      'tailwind.config.ts'
    ];
    
    const configs: Record<string, any> = {};
    const projectFiles: Record<string, string> = {};
    
    // Read config files
    for (const configFile of configFiles) {
      try {
        const content = await sandbox.files.read(`/home/user/${configFile}`);
        configs[configFile] = configFile.endsWith('.json') ? JSON.parse(content) : content;
        projectFiles[configFile] = content;
        console.log(`Read config file: ${configFile}`);
      } catch (error) {
        // File doesn't exist, skip
        console.log(`Config file not found: ${configFile}`);
      }
    }
    
    // 3. Read ALL files from the structure (not just important paths)
    console.log("Reading file contents for all discovered files...");
    let readCount = 0;
    
    for (const filePath of structure) {
      try {
        const relativePath = filePath.replace('/home/user/', '');
        
        // Skip binary files and very large files
        const skipExtensions = ['.png', '.jpg', '.jpeg', '.gif', '.ico', '.svg', '.woff', '.woff2', '.ttf', '.eot'];
        const shouldSkip = skipExtensions.some(ext => filePath.toLowerCase().endsWith(ext));
        
        if (!shouldSkip && readCount < 100) { // Limit to prevent timeout
          const content = await sandbox.files.read(filePath);
          projectFiles[relativePath] = content;
          readCount++;
          
          if (readCount % 10 === 0) {
            console.log(`Read ${readCount} files so far...`);
          }
        }
      } catch (error) {
        // Skip files that can't be read
        console.log(`Could not read file: ${filePath}`);
      }
    }
    
    console.log(`Successfully read ${readCount} files`);
    
    // 4. Extract dependencies from package.json
    const dependencies = configs['package.json']?.dependencies || {};
    const devDependencies = configs['package.json']?.devDependencies || {};
    
    console.log(`Project scan completed: ${Object.keys(projectFiles).length} files, ${Object.keys(dependencies).length + Object.keys(devDependencies).length} dependencies`);
    
    return {
      projectFiles,
      dependencies: { ...dependencies, ...devDependencies },
      configs,
      structure
    };
    
  } catch (error) {
    console.error("Error scanning project structure:", error);
    return {
      projectFiles: {},
      dependencies: {},
      configs: {},
      structure: []
    };
  }
}