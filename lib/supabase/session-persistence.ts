export const AUTH_SESSION_PERSISTENCE_COOKIE = "aimail-session-persistence";
const AUTH_COOKIE_MAX_AGE = 400 * 24 * 60 * 60;

export function getAuthCookieOptions<T extends { maxAge?: number; expires?: Date }>(
  options: T,
  rememberMe: boolean,
  value: string,
): T {
  if (rememberMe || value === "" || options.maxAge === 0) return options;

  const sessionOptions = { ...options };
  delete sessionOptions.maxAge;
  delete sessionOptions.expires;
  return sessionOptions;
}

export function setAuthPersistencePreference(rememberMe: boolean) {
  const maxAge = rememberMe ? `; Max-Age=${AUTH_COOKIE_MAX_AGE}` : "";
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  const value = rememberMe ? "persistent" : "session";
  document.cookie = `${AUTH_SESSION_PERSISTENCE_COOKIE}=${value}; Path=/; SameSite=Lax${maxAge}${secure}`;
}

export function clearAuthPersistencePreference() {
  const secure = typeof window !== "undefined" && window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${AUTH_SESSION_PERSISTENCE_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax${secure}`;
}
