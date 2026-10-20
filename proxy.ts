import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

/**
 * Page paths that require a signed-in user. Kept in sync with the matcher at
 * the bottom: the matcher decides where this runs at all, this list decides
 * where a missing session means a redirect.
 */
const PROTECTED_PREFIXES = [
  "/dashboard",
  "/transactions",
  "/budgets",
  "/categories",
  "/export",
  "/inbox",
  "/installments",
  "/billing",
  "/onboarding",
  "/settings",
  "/admin",
];

export async function proxy(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (cookiesToSet) => {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // getClaims() verifies the JWT signature locally against the project's
  // published JWKS, which is cached after the first call. getUser(), which
  // this replaced, made a network round trip to the Supabase auth server on
  // every single request, including the RSC payload fetched on each
  // client-side navigation. That was roughly 290ms added to every tab click.
  //
  // This is still a real signature check, not a decode: the project signs
  // with ES256, so crypto.subtle.verify runs against the public key. If the
  // project ever moves back to a symmetric secret, getClaims falls back to
  // getUser automatically and correctness is preserved, only the speed is
  // lost.
  const { data } = await supabase.auth.getClaims();
  const isSignedIn = Boolean(data?.claims?.sub);

  const { pathname } = request.nextUrl;
  const isProtected = PROTECTED_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`)
  );

  if (isProtected && !isSignedIn) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  if (isSignedIn && pathname === "/login") {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}

export const config = {
  // Scoped to the paths that actually need a session decision. The previous
  // matcher ran on everything except static assets, so every API call and
  // every public page paid for an auth check it never used.
  //
  // API routes are deliberately excluded: they authenticate themselves, by
  // bearer API key for the intake endpoints and by their own Supabase client
  // for the rest, so middleware was pure overhead there.
  matcher: [
    "/dashboard/:path*",
    "/transactions/:path*",
    "/budgets/:path*",
    "/categories/:path*",
    "/export/:path*",
    "/inbox/:path*",
    "/installments/:path*",
    "/billing/:path*",
    "/onboarding/:path*",
    "/settings/:path*",
    "/admin/:path*",
    "/login",
  ],
};
