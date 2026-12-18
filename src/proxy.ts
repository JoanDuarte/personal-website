import { NextResponse, type NextRequest } from "next/server";

// English is served from app/[lang] with lang "en" at the plain "/". This
// rewrite lives here, not in next.config.ts: on Vercel a config rewrite of "/"
// answers the router's RSC request with HTML, so every link back to the
// landing became a full page load and replayed the intro.
export function proxy(request: NextRequest) {
  return NextResponse.rewrite(new URL("/en", request.url));
}

export const config = { matcher: "/" };
