import { clerkMiddleware } from "@clerk/nextjs/server";

export default clerkMiddleware(async (auth, req) => {
  // Optional: Add debug logging in development
  if (process.env.NODE_ENV === 'development') {
    try {
      const authResult = await auth();
      console.log('Middleware - Path:', req.nextUrl.pathname, 'Auth:', !!authResult.userId);
    } catch (error) {
      console.log('Middleware - Path:', req.nextUrl.pathname, 'Auth: failed');
    }
  }
});

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    "/((?!_next|[^?]*\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // Always run for API routes
    "/(api|trpc)(.*)",
  ],
};