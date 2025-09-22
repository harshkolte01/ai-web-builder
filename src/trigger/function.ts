import { logger, task, wait } from "@trigger.dev/sdk/v3";
import { Sandbox } from "@e2b/code-interpreter";
import { getSandbox, getSandboxUrl, closeSandbox } from "./utils";

export const codeAgentTask = task({
  id: "code-agent",
  maxDuration: 300,
  run: async (payload: { request: string }, { ctx }) => {
    logger.log("Starting code agent task", { payload, ctx });

    let sandbox: Sandbox | null = null;

    try {
      // Create sandbox with metho-nextjs-test template
      logger.log("Creating sandbox with template ID: b4ril8mqx98ej3qisxh6");
      sandbox = await getSandbox("b4ril8mqx98ej3qisxh6");
      
      const sandboxId = sandbox.sandboxId;
      logger.log("Sandbox created successfully", { sandboxId });

      // Get sandbox URL
      const sandboxUrl = getSandboxUrl(sandbox, 3000);
      logger.log("Sandbox URL generated", { sandboxUrl });

      // Use the AI API with code agent system prompt (Anthropic Claude format)
      const response = await fetch(`${process.env.AI_BASE_URL}/v1/messages`, {
        method: 'POST',
        headers: {
          'x-api-key': process.env.AI_API_KEY || '',
          'Content-Type': 'application/json',
          'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify({
          model: 'claude-3-5-sonnet-20241022',
          max_tokens: 4000,
          system: 'You are a expert nextjs developer. You write readable and maintainable code. You write simple nextjs and react js snippets',
          messages: [
            {
              role: 'user',
              content: `Please help with this NextJS development request: ${payload.request}. The sandbox is available at: ${sandboxUrl}`
            }
          ],
        }),
      });

      if (!response.ok) {
        throw new Error(`AI API request failed: ${response.status} ${response.statusText}`);
      }

      const aiResult = await response.json();
      const codeResponse = aiResult.content?.[0]?.text || "No response available";

      logger.log("Code agent response completed", { codeResponse });

      await wait.for({ seconds: 2 });

      return {
        success: true,
        message: "Code agent task completed successfully",
        sandboxId: sandboxId,
        sandboxUrl: sandboxUrl,
        codeResponse: codeResponse,
        originalRequest: payload.request,
        timestamp: new Date().toISOString(),
      };

    } catch (error) {
      logger.error("Error in code agent task", { error });
      
      return {
        success: false,
        message: "Failed to complete code agent task",
        error: error instanceof Error ? error.message : "Unknown error",
        originalRequest: payload.request,
        timestamp: new Date().toISOString(),
      };
    } finally {
      // Sandbox cleanup removed - keeping sandbox alive for user access
      logger.log("Task completed, sandbox remains active for user access");
    }
  },
});

