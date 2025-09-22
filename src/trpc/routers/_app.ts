import { z } from 'zod';
import { baseProcedure, createTRPCRouter } from '../init';
import { codeAgentTask } from '@/trigger/function';

export const appRouter = createTRPCRouter({
  invoke: baseProcedure
    .input(
      z.object({
        request: z.string().min(1, "Request cannot be empty"),
      })
    )
    .mutation(async ({ input }) => {
      try {
        // In Trigger.dev v3, you trigger tasks directly
        const handle = await codeAgentTask.trigger({
          request: input.request,
        });
        
        return {
          success: true,
          message: "Code agent task started successfully",
          taskId: handle.id,
          status: "triggered"
        };
      } catch (error) {
        console.error('Failed to trigger task:', error);
        throw new Error('Failed to start code agent task');
      }
    }),
    
  createAI: baseProcedure
    .input(
      z.object({
        text: z.string(),
      }),
    )
    .query((opts) => {
      return {
        greeting: `hello ${opts.input.text}`,
      };
    }),
});

export type AppRouter = typeof appRouter;
