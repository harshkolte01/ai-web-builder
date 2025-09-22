import { Sandbox } from "@e2b/code-interpreter";

/**
 * Get or create a sandbox with the specified template
 * @param templateName - The name of the sandbox template
 * @returns Promise<Sandbox> - The sandbox instance
 */
export async function getSandbox(templateId: string = "b4ril8mqx98ej3qisxh6"): Promise<Sandbox> {
  try {
    // Create a new sandbox with the specified template ID
    const sandbox = await Sandbox.create(templateId);
    
    return sandbox;
  } catch (error) {
    console.error("Error creating sandbox:", error);
    throw new Error(`Failed to create sandbox with template ID: ${templateId}`);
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