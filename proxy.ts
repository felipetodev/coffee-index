import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server"
import { NextResponse } from "next/server"

import {
  createSignedVisitorCookieValue,
  getVerifiedGuestVisitorId,
  visitorCookieMaxAge,
  visitorCookieName,
} from "@/lib/visitor-cookie"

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

  if (isCafeProfileRoute(req)) {
    const currentVisitorCookie = req.cookies.get(visitorCookieName)?.value
    const currentVisitorId =
      await getVerifiedGuestVisitorId(currentVisitorCookie)

    if (currentVisitorId) {
      return
    }

    const visitorCookieValue = await createSignedVisitorCookieValue()

    if (!visitorCookieValue) {
      return
    }

    const response = NextResponse.next()

    response.cookies.set(visitorCookieName, visitorCookieValue, {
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
