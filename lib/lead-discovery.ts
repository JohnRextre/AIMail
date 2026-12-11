const SHARED_INBOXES = new Set([
  "appointments",
  "booking",
  "bookings",
  "contact",
  "enquiries",
  "enquiry",
  "hello",
  "info",
  "inquiries",
  "inquiry",
  "office",
  "reservations",
  "sales",
  "support",
]);

export function isSharedBusinessEmail(email: string, sourceUrl: string) {
  const match = email.trim().toLowerCase().match(
    /^([a-z0-9._%+-]+)@([a-z0-9.-]+\.[a-z]{2,})$/
  );
  if (!match || !SHARED_INBOXES.has(match[1])) return false;

  try {
    const sourceHost = new URL(sourceUrl).hostname.toLowerCase().replace(/^www\./, "");
    const emailHost = match[2].replace(/^www\./, "");
    return (
      sourceHost === emailHost ||
      sourceHost.endsWith(`.${emailHost}`) ||
      emailHost.endsWith(`.${sourceHost}`)
    );
  } catch {
    return false;
  }
}

export function findSharedBusinessEmail(text: string, sourceUrl: string) {
  const matches = text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi) ?? [];
  return matches.find((email) => isSharedBusinessEmail(email, sourceUrl))?.toLowerCase() ?? null;
}
