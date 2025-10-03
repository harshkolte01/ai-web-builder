import { initTRPC, TRPCError } from '@trpc/server';
import { cache } from 'react';
import superjson from 'superjson';
import { auth } from '@clerk/nextjs/server';

export const createTRPCContext = cache(async (opts?: { headers?: Headers }) => {
  /**
   * @see: https://trpc.io/docs/server/context
   */
  try {
    const authResult = await auth();
    
    // More explicit logging for debugging
    if (process.env.NODE_ENV === 'development') {
      console.log('Auth context:', {
        userId: authResult?.userId,
        sessionId: authResult?.sessionId
      });
    }
    
    return {
      userId: authResult?.userId || null,
      auth: authResult,
      headers: opts?.headers,
    };
  } catch (error) {
    // If auth() fails (e.g., outside request context), return null userId
    console.warn('Auth context creation failed:', error);
    return {
      userId: null,
      auth: null,
      headers: opts?.headers,
    };
  }
});

type Context = Awaited<ReturnType<typeof createTRPCContext>>;

// Avoid exporting the entire t-object
// since it's not very descriptive.
// For instance, the use of a t variable
// is common in i18n libraries.
const t = initTRPC.context<Context>().create({
  /**
   * @see https://trpc.io/docs/server/data-transformers
   */
  transformer: superjson,
});

// Base router and procedure helpers
export const createTRPCRouter = t.router;
export const createCallerFactory = t.createCallerFactory;
export const baseProcedure = t.procedure;

// Protected procedure that requires authentication
export const protectedProcedure = t.procedure.use(async ({ ctx, next }) => {
  if (!ctx.userId) {
    throw new TRPCError({
      code: 'UNAUTHORIZED',
      message: 'You must be logged in to access this resource',
    });
  }

  return next({
    ctx: {
      ...ctx,
      userId: ctx.userId, // Ensure userId is available in protected procedures
    },
  });
});