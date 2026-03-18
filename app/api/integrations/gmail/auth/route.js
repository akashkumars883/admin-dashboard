import { buildGoogleAuthUrl } from "@/lib/gmail-client";
import { NextResponse } from "next/server";
import crypto from "crypto";

export async function GET(request) {
  const origin = request.nextUrl.origin;
  
  // Create a secure state string to prevent CSRF
  const state = crypto.randomBytes(32).toString("hex");

  const url = buildGoogleAuthUrl({ origin, state });

  const response = NextResponse.redirect(url);
  
  // Store the state in an HTTP-only cookie
  response.cookies.set("gmail_oauth_state", state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 10, // 10 minutes
  });

  return response;
}
