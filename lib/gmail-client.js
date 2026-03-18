const GMAIL_SCOPE = "https://www.googleapis.com/auth/gmail.readonly";
const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
const GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const GMAIL_API_BASE_URL = "https://gmail.googleapis.com/gmail/v1/users/me";

const getRequiredEnv = (key) => {
  const value = process.env[key];

  if (!value) {
    throw new Error(`Missing ${key}. Add it to .env.local.`);
  }

  return value;
};

export const getGoogleRedirectUri = (origin) =>
  process.env.GOOGLE_GMAIL_REDIRECT_URI || `${origin}/api/integrations/gmail/callback`;

const getGoogleOAuthConfig = (origin) => ({
  clientId: getRequiredEnv("GOOGLE_GMAIL_CLIENT_ID"),
  clientSecret: getRequiredEnv("GOOGLE_GMAIL_CLIENT_SECRET"),
  redirectUri: getGoogleRedirectUri(origin),
});

export const buildGoogleAuthUrl = ({ origin, state }) => {
  const { clientId, redirectUri } = getGoogleOAuthConfig(origin);
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    access_type: "offline",
    prompt: "consent",
    scope: GMAIL_SCOPE,
    state,
  });

  return `${GOOGLE_AUTH_URL}?${params.toString()}`;
};

const exchangeTokenRequest = async (body) => {
  const response = await fetch(GOOGLE_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(body).toString(),
    cache: "no-store",
  });
  const payload = await response.json();

  if (!response.ok) {
    throw new Error(payload.error_description || payload.error || "Google token request failed");
  }

  return payload;
};

export const exchangeAuthorizationCode = async ({ code, origin }) => {
  const { clientId, clientSecret, redirectUri } = getGoogleOAuthConfig(origin);
  return exchangeTokenRequest({
    code,
    client_id: clientId,
    client_secret: clientSecret,
    redirect_uri: redirectUri,
    grant_type: "authorization_code",
  });
};

export const refreshGoogleAccessToken = async ({ refreshToken, origin }) => {
  const { clientId, clientSecret } = getGoogleOAuthConfig(origin);
  return exchangeTokenRequest({
    refresh_token: refreshToken,
    client_id: clientId,
    client_secret: clientSecret,
    grant_type: "refresh_token",
  });
};

const gmailFetch = async ({ accessToken, path, searchParams }) => {
  const url = new URL(`${GMAIL_API_BASE_URL}${path}`);

  if (searchParams) {
    Object.entries(searchParams).forEach(([key, value]) => {
      if (value != null && value !== "") {
        url.searchParams.set(key, value);
      }
    });
  }

  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    cache: "no-store",
  });
  const payload = await response.json();

  if (!response.ok) {
    throw new Error(payload.error?.message || "Gmail API request failed");
  }

  return payload;
};

export const fetchGmailProfile = async (accessToken) =>
  gmailFetch({
    accessToken,
    path: "/profile",
  });

export const listFlipkartOrderMessages = async (accessToken, query) =>
  gmailFetch({
    accessToken,
    path: "/messages",
    searchParams: {
      maxResults: "20",
      q:
        query ||
        'from:noreply@seller.flipkart.com subject:"New Order Received" newer_than:30d',
    },
  });

export const fetchGmailMessage = async (accessToken, messageId) =>
  gmailFetch({
    accessToken,
    path: `/messages/${messageId}`,
    searchParams: {
      format: "full",
    },
  });

const decodeBase64Url = (value) =>
  Buffer.from(value.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8");

const htmlToText = (html) =>
  html
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+\n/g, "\n")
    .replace(/\n\s+/g, "\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();

const extractBodyData = (payload) => {
  if (!payload) {
    return "";
  }

  if (payload.body?.data) {
    const decoded = decodeBase64Url(payload.body.data);
    return payload.mimeType === "text/html" ? htmlToText(decoded) : decoded;
  }

  for (const part of payload.parts ?? []) {
    const partText = extractBodyData(part);

    if (partText) {
      return partText;
    }
  }

  return "";
};

export const extractMessageText = (message) => extractBodyData(message?.payload);
