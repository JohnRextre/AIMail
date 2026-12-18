import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import {
  AUTH_SESSION_PERSISTENCE_COOKIE,
  getAuthCookieOptions,
} from "@/lib/supabase/session-persistence";

export async function createClient() {
  const { url, anonKey } = getSupabasePublicEnv();

  if (!url || !anonKey) {
    throw new Error(
      "Save NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env, then restart the dev server."
    );
  }

  const cookieStore = await cookies();
  const rememberMe =
    cookieStore.get(AUTH_SESSION_PERSISTENCE_COOKIE)?.value !== "session";

  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(
              name,
              value,
              getAuthCookieOptions(options, rememberMe, value),
            );
          });
        } catch {
          // Called from a Server Component. Middleware can refresh the session later.
        }
      },
    },
  });
}
