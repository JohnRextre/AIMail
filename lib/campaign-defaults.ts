export const DRAFT_ATTACHMENT_BUCKET = "draft-attachments";
export const CAMPAIGN_PROFILE_FOLDER = "campaign-defaults";
export const CAMPAIGN_PRESET_PROFILE_FOLDER = "campaign-presets";
export const DEFAULT_COMPANY_PORTFOLIO_WEBSITE = "https://portfolio.fsudolab.com/";
export const MAX_ATTACHMENT_FILE_SIZE = 5 * 1024 * 1024;
export const MAX_COMPANY_PROFILE_ATTACHMENTS = 3;
export const MAX_DRAFT_ATTACHMENT_SIZE = 10 * 1024 * 1024;

const ALLOWED_ATTACHMENT_TYPES: Record<string, string[]> = {
  "application/pdf": ["pdf"],
  "image/jpeg": ["jpg", "jpeg"],
  "image/png": ["png"],
};

export function normalizeHttpsWebsite(value: string) {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password) return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function appendCompanyLinks(body: string, website: string, portfolioWebsite: string) {
  const text = body.trim();
  const links = [
    { label: "Learn more about us", url: website },
    { label: "View our portfolio", url: portfolioWebsite },
  ].filter(({ url }) => url && !text.toLowerCase().includes(url.toLowerCase()));
  if (links.length === 0) return text.slice(0, 4000);

  const addition = `${text ? "\n\n" : ""}${links.map(({ label, url }) => `${label}: ${url}`).join("\n")}`;
  const maxExistingLength = Math.max(0, 4000 - addition.length);
  return `${text.slice(0, maxExistingLength).trimEnd()}${addition}`.slice(0, 4000);
}

export function isAllowedAttachment(fileName: string, contentType: string) {
  const extensions = ALLOWED_ATTACHMENT_TYPES[contentType];
  const extension = fileName.split(".").pop()?.toLowerCase();
  return Boolean(extensions && extension && extensions.includes(extension));
}

export function safeAttachmentFileName(fileName: string) {
  const safeName = fileName
    .replace(/[\u0000-\u001f\u007f/\\]/g, "_")
    .trim()
    .slice(0, 120);
  return safeName || "attachment";
}

export async function hasExpectedAttachmentSignature(file: Blob, contentType: string) {
  const header = new Uint8Array(await file.slice(0, 8).arrayBuffer());
  if (contentType === "application/pdf") {
    return String.fromCharCode(...header.slice(0, 5)) === "%PDF-";
  }
  if (contentType === "image/png") {
    return [137, 80, 78, 71, 13, 10, 26, 10].every((byte, index) => header[index] === byte);
  }
  return contentType === "image/jpeg" && header[0] === 255 && header[1] === 216 && header[2] === 255;
}
