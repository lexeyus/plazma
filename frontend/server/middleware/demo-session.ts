import { randomUUID } from "node:crypto";

const COOKIE_NAME = "buyer_demo_session";
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const SESSION_MAX_AGE = 60 * 60 * 24 * 30;

type SessionContext = { demoSessionId?: string };

const STATIC_PREFIXES = ["/_nuxt", "/__nuxt", "/images", "/favicon", "/robots.txt"];

export default defineEventHandler((event) => {
  const pathname = getRequestURL(event).pathname;
  if (STATIC_PREFIXES.some((prefix) => pathname.startsWith(prefix))) return;

  let sessionId = getCookie(event, COOKIE_NAME);
  if (!sessionId || !UUID_PATTERN.test(sessionId)) {
    sessionId = randomUUID();
    setCookie(event, COOKIE_NAME, sessionId, {
      httpOnly: true,
      sameSite: "lax",
      secure: !import.meta.dev,
      path: "/",
      maxAge: SESSION_MAX_AGE,
    });
  }
  (event.context as SessionContext).demoSessionId = sessionId!;
});
