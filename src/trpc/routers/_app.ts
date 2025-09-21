import { z } from 'zod';
import { baseProcedure, createTRPCRouter } from '../init';
import { helloWorldTask } from '@/trigger/example';

export const appRouter = createTRPCRouter({
  invoke: baseProcedure
    .input(
      z.object({
        value: z.string().min(1, "Content cannot be empty"),
      })
    )
    .mutation(async ({ input }) => {
      try {
        // In Trigger.dev v3, you trigger tasks directly
        const handle = await helloWorldTask.trigger({
          value: input.value,
        });
        
        return { 
          success: true,
          message: "Summarization task started successfully",
          taskId: handle.id,
          status: "triggered"
        };
      } catch (error) {
        console.error('Failed to trigger task:', error);
        throw new Error('Failed to start summarization task');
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
