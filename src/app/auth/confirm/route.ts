import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";

import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const SCHOOL_DOMAIN = "@lrp.ac.th";

/** Landing point for the confirmation link in the sign-up email (PKCE `code` or `token_hash`). */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  // Only the reset-password page may be asked for; anything else goes home.
  const toReset = searchParams.get("next") === "/reset-password";

  // Mail scanners open every link in an email, and a one-time token is spent by the first request.
  // So a reset link is not verified here: it goes to a page that spends the token when the person
  // presses the button.
  if (tokenHash && type === "recovery") {
    const page = request.nextUrl.clone();
    page.pathname = "/reset-password";
    page.search = "";
    page.searchParams.set("token_hash", tokenHash);
    return NextResponse.redirect(page);
  }

  const supabase = await createClient();
  let error: unknown = new Error("missing parameters");
  if (code) ({ error } = await supabase.auth.exchangeCodeForSession(code));
  else if (tokenHash && type)
    ({ error } = await supabase.auth.verifyOtp({
      type,
      token_hash: tokenHash,
    }));

  const target = request.nextUrl.clone();
  target.search = "";

  // Google sign-in is for school accounts only. `hd` is just a hint to Google, so enforce it here:
  // a Google account from another domain is signed out and, if it was created just now, removed.
  if (!error && code) {
    const { data } = await supabase.auth.getUser();
    const user = data.user;
    if (
      user?.app_metadata?.provider === "google" &&
      !user.email?.toLowerCase().endsWith(SCHOOL_DOMAIN)
    ) {
      await supabase.auth.signOut();
      if (Date.now() - new Date(user.created_at).getTime() < 10 * 60_000) {
        try {
          await createAdminClient().auth.admin.deleteUser(user.id);
        } catch {
          // best effort: the account has no role beyond "user" and no data
        }
      }
      target.pathname = "/login";
      target.searchParams.set("error", "domain");
      return NextResponse.redirect(target);
    }
  }

  if (error) {
    target.pathname = "/login";
    target.searchParams.set("error", "confirm");
  } else {
    target.pathname = toReset ? "/reset-password" : "/";
  }
  return NextResponse.redirect(target);
}
