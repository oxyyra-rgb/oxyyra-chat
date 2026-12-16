import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { safeAuthNext } from "../auth-navigation";

export async function updateSession(request: NextRequest) {
  // Public crawler metadata has no account content and must work without a session.
  if(["/robots.txt","/sitemap.xml","/opengraph-image"].includes(request.nextUrl.pathname))return NextResponse.next({request});
  // Machine-only worker verifies its own dedicated credential; no cookie session is used.
  if(request.nextUrl.pathname === "/api/internal/email") return NextResponse.next({request});
  // Capability-token opt-out must work without login, including mail-provider one-click POSTs.
  if(["/email/unsubscribe","/api/email/unsubscribe"].includes(request.nextUrl.pathname))return NextResponse.next({request});
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => {
            request.cookies.set(name, value);
          });
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, options);
          });
        },
      },
    },
  );

  const { data } = await supabase.auth.getClaims();
  let isAuthenticated = Boolean(data?.claims);
  const path = request.nextUrl.pathname;
  // These handlers perform their own authentication and return JSON, not login redirects.
  if (path === "/api/admin" || path === "/api/campaigns") return response;
  if(isAuthenticated){
    const live=await supabase.rpc("current_client_session_valid");
    if(live.error)return new NextResponse("Session check unavailable. Please try again.",{status:503});
    if(!live.data){
      await supabase.auth.signOut({scope:"local"});isAuthenticated=false;
      const result=path.startsWith("/api/")?NextResponse.json({error:"session_revoked"},{status:401,headers:{"Cache-Control":"no-store"}}):NextResponse.redirect(new URL("/login?notice=session-ended",request.url));
      response.cookies.getAll().forEach(c=>result.cookies.set(c));return result;
    }
  }
  if (isAuthenticated && path !== "/suspended" && !path.startsWith("/auth/") && !path.startsWith("/admin")) {
    const { data: access, error: accessError } = await supabase.from("client_access_controls").select("suspended,password_reset_required").eq("user_id", data!.claims!.sub).maybeSingle();
    if (access?.suspended) {
      const blocked = request.nextUrl.clone(); blocked.pathname = "/suspended"; blocked.search = "";
      return NextResponse.redirect(blocked);
    }
    if (access?.password_reset_required && !["/reset-password","/forgot-password"].includes(path)) {
      const reset=request.nextUrl.clone(); reset.pathname="/reset-password"; reset.search="?required=1";
      if(path.startsWith("/api/")) return NextResponse.json({error:"Reset your password on the Oxyyra website before continuing."},{status:403,headers:{"Cache-Control":"no-store"}});
      const blocked=NextResponse.redirect(reset); response.cookies.getAll().forEach(c=>blocked.cookies.set(c)); return blocked;
    }
    // Keep existing access available during rollout if this new control table isn't installed yet.
    if (accessError && accessError.code !== "42P01" && accessError.code !== "PGRST205") return new NextResponse("Access check unavailable. Please try again.", { status: 503 });
  }
  if (isAuthenticated && !path.startsWith("/auth/") && !["/onboarding", "/suspended", "/reset-password", "/forgot-password"].includes(path)) {
    const { data: registration, error } = await supabase.from("google_registrations").select("completed_at").eq("user_id", data!.claims!.sub).maybeSingle();
    if (error) return new NextResponse("Account setup check unavailable. Please try again.", { status: 503 });
    if (registration && !registration.completed_at) {
      if (path.startsWith("/api/")) return NextResponse.json({ error: "Complete your registration on the Oxyyra website before continuing." }, { status: 403, headers: { "Cache-Control": "no-store" } });
      const setup = request.nextUrl.clone(); setup.pathname = "/onboarding"; setup.search = "";
      setup.searchParams.set("next", safeAuthNext(path === "/login" || path === "/signup" ? request.nextUrl.searchParams.get("next") : path + request.nextUrl.search));
      const blocked = NextResponse.redirect(setup); response.cookies.getAll().forEach(c => blocked.cookies.set(c)); return blocked;
    }
  }
  const isPublicPath =
    path === "/" ||
    path === "/pricing" ||
    path === "/how-it-works" ||
    path === "/ai-setup-template.json" ||
    path.startsWith("/download") ||
    path.startsWith("/privacy") ||
    path.startsWith("/login") ||
    path.startsWith("/signup") ||
    path.startsWith("/forgot-password") ||
    path.startsWith("/reset-password") ||
    path.startsWith("/auth/");

  if (!isAuthenticated && !isPublicPath) {
    if(path.startsWith("/api/"))return NextResponse.json({error:"authentication_required"},{status:401,headers:{"Cache-Control":"no-store"}});
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.search = "";
    loginUrl.searchParams.set("next", safeAuthNext(path + request.nextUrl.search));
    return NextResponse.redirect(loginUrl);
  }

  if (
    isAuthenticated &&
    (path.startsWith("/login") || path.startsWith("/signup"))
  ) {
    const dashboardUrl = request.nextUrl.clone();
    const destination=new URL(safeAuthNext(request.nextUrl.searchParams.get("next")),request.url);
    if(destination.pathname==="/login" || destination.pathname==="/signup") { destination.pathname="/"; destination.search=""; }
    dashboardUrl.pathname = destination.pathname;
    dashboardUrl.search = destination.search;
    return NextResponse.redirect(dashboardUrl);
  }

  return response;
}
