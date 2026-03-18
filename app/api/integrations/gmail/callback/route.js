import { exchangeAuthorizationCode, fetchGmailProfile } from "@/lib/gmail-client";
import { upsertGmailIntegration } from "@/lib/gmail-db";
import { NextResponse } from "next/server";

export async function GET(request) {
  const searchParams = request.nextUrl.searchParams;
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const error = searchParams.get("error");
  const origin = request.nextUrl.origin;

  const storedState = request.cookies.get("gmail_oauth_state")?.value;

  if (error) {
    return NextResponse.redirect(new URL(`/settings?gmail_error=${encodeURIComponent(error)}`, origin));
  }

  if (!code) {
    return NextResponse.redirect(new URL("/settings?gmail_error=No+authorization+code+provided", origin));
  }

  // Verify the state parameter to protect against CSRF attacks
  if (!state || state !== storedState) {
    return NextResponse.redirect(new URL("/settings?gmail_error=Invalid+state+parameter", origin));
  }

  try {
    // 1. Exchange the code for tokens
    const tokenResponse = await exchangeAuthorizationCode({ code, origin });
    
    // 2. We need the user's email address. Call the profile endpoint
    const profile = await fetchGmailProfile(tokenResponse.access_token);
    const email = profile.emailAddress;

    if (!email) {
       throw new Error("Could not determine Gmail address");
    }

    // 3. Save to database
    await upsertGmailIntegration({
      email_address: email,
      access_token: tokenResponse.access_token,
      // Google only returns the refresh token on the FIRST authorization (or if prompt=consent is used)
      ...(tokenResponse.refresh_token ? { refresh_token: tokenResponse.refresh_token } : {}),
    });

    // 4. Redirect back directly to Settings
    const response = NextResponse.redirect(new URL("/settings?gmail_success=true", origin));
    
    // Clear the state cookie
    response.cookies.delete("gmail_oauth_state");

    return response;

  } catch (err) {
    console.error("Gmail OAuth Error:", err);
    return NextResponse.redirect(
      new URL(`/settings?gmail_error=${encodeURIComponent(err.message || "Failed to connect to Gmail")}`, origin)
    );
  }
}
