import { createTRPCRouter } from '../init';
import { messageRouter } from '@/modules/messages/server/procedure';
import { projectRouter } from '@/modules/projects/server/procedure';

export const appRouter = createTRPCRouter({
  messages: messageRouter,
  projects: projectRouter,
});

export type AppRouter = typeof appRouter;