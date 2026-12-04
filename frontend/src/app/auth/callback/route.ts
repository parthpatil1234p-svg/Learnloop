import { NextResponse } from "next/server";
import { sanitizeRedirectPath } from "@/lib/authRedirect";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const safeNext = sanitizeRedirectPath(searchParams.get("next"));
  const providerError =
    searchParams.get("error_description") || searchParams.get("error");

  if (providerError) {
    const dest = new URL("/signin", origin);
    dest.searchParams.set("error", providerError);
    if (safeNext !== "/") dest.searchParams.set("next", safeNext);
    return NextResponse.redirect(dest);
  }

  if (code) {
    const supabase = await getSupabaseServerClient();
    if (supabase) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (error) {
        const dest = new URL("/signin", origin);
        dest.searchParams.set("error", error.message);
        if (safeNext !== "/") dest.searchParams.set("next", safeNext);
        return NextResponse.redirect(dest);
      }
    }
  }

  return NextResponse.redirect(`${origin}${safeNext}`);
}
