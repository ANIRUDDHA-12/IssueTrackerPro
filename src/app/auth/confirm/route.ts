import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { createClient } from "@/utils/supabase/server";

/**
 * Where the link in the "Reset password" email lands. Supabase's standard email sends a `code`,
 * which only works in the browser that asked for it. An email template that links here with a
 * `token_hash` works in any browser.
 */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const tokenHash = request.nextUrl.searchParams.get("token_hash");
  const supabase = await createClient();

  let isConfirmed = false;
  if (tokenHash) {
    const { error } = await supabase.auth.verifyOtp({ type: "recovery", token_hash: tokenHash });
    isConfirmed = !error;
  } else if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    isConfirmed = !error;
  }

  redirect(isConfirmed ? "/reset-password" : "/forgot-password?link=failed");
}
