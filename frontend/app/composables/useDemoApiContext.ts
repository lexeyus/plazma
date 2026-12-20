type SessionContext = { demoSessionId?: string };

/** Shared transport settings for SSR (internal origin + session header) and browser requests. */
export function useDemoApiContext(): {
  baseURL: string | undefined;
  headers: Record<string, string>;
} {
  const config = useRuntimeConfig();
  const baseURL = import.meta.server ? String(config.apiInternalOrigin) : undefined;
  const headers: Record<string, string> = {};

  if (import.meta.server) {
    const event = useRequestEvent();
    const sessionId = (event?.context as SessionContext | undefined)?.demoSessionId;
    if (sessionId) headers["x-demo-session"] = sessionId;
  }

  return { baseURL, headers };
}
