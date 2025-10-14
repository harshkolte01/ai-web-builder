import 'server-only';
import { createTRPCOptionsProxy } from '@trpc/tanstack-react-query';
import { cache } from 'react';
import { createTRPCContext } from './init';
import { makeQueryClient } from './query-client';
import { appRouter } from './routers/_app';
import { auth } from '@clerk/nextjs/server';

// IMPORTANT: Create a stable getter for the query client that
//            will return the same client during the same request.
export const getQueryClient = cache(makeQueryClient);

export const trpc = createTRPCOptionsProxy({
  ctx: createTRPCContext,
  router: appRouter,
  queryClient: getQueryClient,
});

// Create a server-side caller with proper context
export const caller = cache(async () => {
  try {
    const authResult = await auth();
    const context = {
      userId: authResult?.userId || null,
      auth: authResult,
      headers: undefined
    };
    return appRouter.createCaller(context);
  } catch (error) {
    console.warn('Auth context not available for server caller:', error);
    const context = {
      userId: null,
      auth: null,
      headers: undefined
    };
    return appRouter.createCaller(context);
  }
});