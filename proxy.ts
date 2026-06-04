import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server"
import { NextResponse } from "next/server"

import { visitorCookieMaxAge, visitorCookieName } from "@/lib/visitor-cookie"

const isPublicRoute = createRouteMatcher([
  "/",
  "/feed(.*)",
  "/eventos(.*)",
  "/cafeterias(.*)",
  "/claim(.*)",
  "/anade-tu-local",
  "/privacidad",
  "/terminos-y-condiciones",
  "/api/webhooks(.*)",
  "/sign-in(.*)",
  "/sign-up(.*)",
])

const isProtectedRoute = createRouteMatcher(["/dashboard(.*)", "/admin(.*)"])
const isCafeProfileRoute = createRouteMatcher(["/cafeterias/:slug"])

export default clerkMiddleware(async (auth, req) => {
  if (isProtectedRoute(req) && !isPublicRoute(req)) {
    await auth.protect()
  }

  if (isCafeProfileRoute(req) && !req.cookies.has(visitorCookieName)) {
    const response = NextResponse.next()

    response.cookies.set(visitorCookieName, crypto.randomUUID(), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: visitorCookieMaxAge,
      path: "/",
    })

    return response
  }
})

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ico|ttf|woff2?|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
}
