import { fetchRequestHandler } from '@trpc/server/adapters/fetch';
import { appRouter } from '@/trpc/routers/_app';
import { auth } from '@clerk/nextjs/server';

const handler = (req: Request) =>
  fetchRequestHandler({
    endpoint: '/api/trpc',
    req,
    router: appRouter,
    createContext: async () => {
      try {
        const authResult = await auth();
        return {
          userId: authResult?.userId || null,
          auth: authResult
        };
      } catch (error) {
        console.warn('Auth context not available:', error);
        return {
          userId: null,
          auth: null
        };
      }
    },
  });
export { handler as GET, handler as POST };