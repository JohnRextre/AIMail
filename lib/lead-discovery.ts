export const AUTO_DISCOVERY_INDUSTRY = "Automatic (AI chooses)";

export const LEAD_DISCOVERY_INDUSTRIES = [
  AUTO_DISCOVERY_INDUSTRY,
  "All industries",
  "Food & Beverage",
  "Healthcare",
  "Logistics",
  "Retail & E-commerce",
  "Education",
  "Real Estate",
  "Hospitality & Tourism",
  "Professional Services",
  "Manufacturing",
  "Agriculture",
  "Construction",
  "Automotive",
  "Finance & Insurance",
  "Technology & Software",
  "Beauty & Wellness",
  "Home Services",
] as const;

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

const EMAIL_ADDRESS_PATTERN = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i;

export function isValidEmailAddress(email: string) {
  return EMAIL_ADDRESS_PATTERN.test(email.trim());
}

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

export function findContactEmail(text: string) {
  const matches = [...text.matchAll(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi)];
  for (const match of matches) {
    const email = match[0].toLowerCase();
    if (!isValidEmailAddress(email)) continue;

    const start = Math.max(0, (match.index ?? 0) - 1200);
    const end = Math.min(text.length, (match.index ?? 0) + match[0].length + 180);
    const context = text.slice(start, end);
    if (
      /\b(?:contact(?:\s+us)?|e-mail|reach\s+us|get\s+in\s+touch|write\s+to|email\s+us)\b/i.test(context) ||
      /\bemail\s*[:\-]/i.test(context)
    ) {
      return email;
    }
  }
  return null;
}
