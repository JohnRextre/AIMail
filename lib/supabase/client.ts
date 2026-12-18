import { createBrowserClient } from "@supabase/ssr";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import {
  AUTH_SESSION_PERSISTENCE_COOKIE,
  getAuthCookieOptions,
  setAuthPersistencePreference,
} from "@/lib/supabase/session-persistence";

type BrowserClientOptions = {
  rememberMe?: boolean;
};

export function createClient(options: BrowserClientOptions = {}) {
  const { url, anonKey } = getSupabasePublicEnv();

  if (!url || !anonKey) {
    throw new Error(
      "Save NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env, then restart the dev server."
    );
  }

  if (options.rememberMe !== undefined) {
    setAuthPersistencePreference(options.rememberMe);
  }

  return createBrowserClient(url, anonKey, {
    cookies: {
      getAll() {
        return document.cookie
          .split(";")
          .map((cookie) => cookie.trim())
          .filter(Boolean)
          .map((cookie) => {
            const separator = cookie.indexOf("=");
            return {
              name: cookie.slice(0, separator),
              value: cookie.slice(separator + 1),
            };
          });
      },
      setAll(cookiesToSet) {
        const persistenceCookie = document.cookie
          .split(";")
          .map((cookie) => cookie.trim())
          .find((cookie) => cookie.startsWith(`${AUTH_SESSION_PERSISTENCE_COOKIE}=`));
        const rememberMe = persistenceCookie?.slice(persistenceCookie.indexOf("=") + 1) !== "session";

        cookiesToSet.forEach(({ name, value, options: cookieOptions }) => {
          const options = getAuthCookieOptions(cookieOptions, rememberMe, value);
          const attributes = [`Path=${options.path ?? "/"}`];

          if (options.domain) attributes.push(`Domain=${options.domain}`);
          if (options.maxAge !== undefined) attributes.push(`Max-Age=${options.maxAge}`);
          if (options.expires) attributes.push(`Expires=${options.expires.toUTCString()}`);
          if (options.sameSite === true) {
            attributes.push("SameSite=Strict");
          } else if (options.sameSite) {
            attributes.push(`SameSite=${options.sameSite[0].toUpperCase()}${options.sameSite.slice(1)}`);
          }
          if (options.secure || window.location.protocol === "https:") attributes.push("Secure");

          document.cookie = `${name}=${value}; ${attributes.join("; ")}`;
        });
      },
    },
  });
}
