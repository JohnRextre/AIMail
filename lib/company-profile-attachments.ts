import { createClient } from "@/lib/supabase/server";
import {
  CAMPAIGN_PRESET_PROFILE_FOLDER,
  CAMPAIGN_PROFILE_FOLDER,
  DRAFT_ATTACHMENT_BUCKET,
  MAX_ATTACHMENT_FILE_SIZE,
  MAX_COMPANY_PROFILE_ATTACHMENTS,
  MAX_DRAFT_ATTACHMENT_SIZE,
  hasExpectedAttachmentSignature,
  isAllowedAttachment,
} from "@/lib/campaign-defaults";

const PROFILE_COLUMNS = "file_name, content_type, file_size, storage_path";
const PROFILE_MIGRATION_MESSAGE =
  "Apply supabase/schema.sql, supabase/lead-discovery-scheduler.sql, supabase/campaign-setup-features.sql, supabase/draft-attachments.sql, supabase/company-profile-attachments.sql, supabase/owner-settings.sql, then supabase/company-profile-scopes.sql.";
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type ProfileRecord = {
  file_name: string;
  content_type: string;
  file_size: number;
  storage_path: string;
};

type AttachmentLoadResult =
  | {
      ok: true;
      attachments: Array<ProfileRecord & { file: Blob }>;
    }
  | {
      ok: false;
      status: number;
      error: string;
    };

function missingSchema(error: { code?: string } | null) {
  return Boolean(
    error &&
      ["42P01", "42703", "PGRST204", "PGRST205"].includes(error.code ?? "")
  );
}

function isOwnerProfilePath(value: string) {
  const parts = value.split("/");
  return parts.length === 2 &&
    parts[0] === CAMPAIGN_PROFILE_FOLDER &&
    UUID_PATTERN.test(parts[1] ?? "");
}

function isPresetProfilePath(value: string, userId: string, presetId: string) {
  const parts = value.split("/");
  return parts.length === 4 &&
    parts[0] === CAMPAIGN_PRESET_PROFILE_FOLDER &&
    parts[1] === userId &&
    parts[2] === presetId &&
    UUID_PATTERN.test(parts[3] ?? "");
}

function failure(status: number, error: string): AttachmentLoadResult {
  return { ok: false, status, error };
}

export async function loadVerifiedCompanyProfileAttachments(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  presetId = ""
): Promise<AttachmentLoadResult> {
  let profiles: ProfileRecord[] | null = null;
  let profileError: { code?: string } | null = null;

  if (presetId) {
    const { data: preset, error: presetError } = await supabase
      .from("campaign_presets")
      .select("id, company_profile_attachments_override")
      .eq("id", presetId)
      .eq("user_id", userId)
      .maybeSingle();
    if (presetError) {
      return failure(
        503,
        missingSchema(presetError)
          ? PROFILE_MIGRATION_MESSAGE
          : "Could not verify the selected campaign preset."
      );
    }
    if (!preset) {
      return failure(404, "That personal campaign preset was not found.");
    }

    if (preset.company_profile_attachments_override) {
      const result = await supabase
        .from("campaign_preset_profile_attachments")
        .select(PROFILE_COLUMNS)
        .eq("user_id", userId)
        .eq("preset_id", presetId)
        .order("created_at", { ascending: true })
        .order("id", { ascending: true });
      profiles = result.data;
      profileError = result.error;
    } else {
      const result = await supabase
        .from("campaign_profile_attachments")
        .select(PROFILE_COLUMNS)
        .order("created_at", { ascending: true })
        .order("id", { ascending: true });
      profiles = result.data;
      profileError = result.error;
    }
  } else {
    const result = await supabase
      .from("campaign_profile_attachments")
      .select(PROFILE_COLUMNS)
      .order("created_at", { ascending: true })
      .order("id", { ascending: true });
    profiles = result.data;
    profileError = result.error;
  }

  if (profileError) {
    return failure(
      503,
      missingSchema(profileError)
        ? PROFILE_MIGRATION_MESSAGE
        : "Could not load company profile attachments."
    );
  }
  if (!profiles || profiles.length === 0) {
    return failure(400, "Upload at least one Company Profile Attachment first.");
  }

  const totalSize = profiles.reduce((total, profile) => total + profile.file_size, 0);
  if (
    profiles.length > MAX_COMPANY_PROFILE_ATTACHMENTS ||
    totalSize > MAX_DRAFT_ATTACHMENT_SIZE
  ) {
    return failure(
      503,
      "The company profile attachments exceed the allowed file limits. Remove a file and try again."
    );
  }

  const verified = await Promise.all(profiles.map(async (profile) => {
    const validPath = isOwnerProfilePath(profile.storage_path) ||
      Boolean(presetId && isPresetProfilePath(profile.storage_path, userId, presetId));
    if (
      !validPath ||
      !isAllowedAttachment(profile.file_name, profile.content_type) ||
      !Number.isInteger(profile.file_size) ||
      profile.file_size < 1 ||
      profile.file_size > MAX_ATTACHMENT_FILE_SIZE
    ) {
      return null;
    }

    const { data: file, error } = await supabase.storage
      .from(DRAFT_ATTACHMENT_BUCKET)
      .download(profile.storage_path);
    if (
      error ||
      !file ||
      file.size !== profile.file_size ||
      !(await hasExpectedAttachmentSignature(file, profile.content_type))
    ) {
      return null;
    }

    return { ...profile, file };
  }));
  const attachments = verified.filter(
    (attachment): attachment is NonNullable<typeof attachment> => attachment !== null
  );
  if (attachments.length !== profiles.length) {
    return failure(
      503,
      "Could not verify one or more company profiles. Upload the invalid file again and retry."
    );
  }

  return { ok: true, attachments };
}
