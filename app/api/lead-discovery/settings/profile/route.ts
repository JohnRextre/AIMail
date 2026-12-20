import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  CAMPAIGN_PRESET_PROFILE_FOLDER,
  CAMPAIGN_PROFILE_FOLDER,
  DRAFT_ATTACHMENT_BUCKET,
  MAX_ATTACHMENT_FILE_SIZE,
  hasExpectedAttachmentSignature,
  isAllowedAttachment,
  safeAttachmentFileName,
} from "@/lib/campaign-defaults";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const PROFILE_COLUMNS =
  "id, file_name, content_type, file_size, storage_path, uploaded_by, created_at, updated_at";
const PROFILE_MIGRATION_MESSAGE =
  "Apply supabase/schema.sql, supabase/lead-discovery-scheduler.sql, supabase/campaign-setup-features.sql, supabase/draft-attachments.sql, supabase/company-profile-attachments.sql, supabase/owner-settings.sql, then supabase/company-profile-scopes.sql to enable company profile attachments.";

type OwnerProfileRecord = {
  id: string;
  file_name: string;
  content_type: string;
  file_size: number;
  storage_path: string;
  uploaded_by: string | null;
  created_at: string;
  updated_at: string;
};

type PresetProfileRecord = OwnerProfileRecord & {
  source_owner_attachment_id: string | null;
};

function missingProfileTable(error: { code?: string } | null) {
  return error?.code === "42P01" || error?.code === "PGRST205";
}

function missingPresetAttachmentScope(error: { code?: string; message?: string } | null) {
  return missingProfileTable(error) ||
    error?.code === "42703" ||
    error?.code === "PGRST204";
}

function isOwnerProfilePath(value: string) {
  const parts = value.split("/");
  return parts.length === 2 && parts[0] === CAMPAIGN_PROFILE_FOLDER &&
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

function mapProfile(
  profile: OwnerProfileRecord | PresetProfileRecord,
  isOwnerDefault: boolean,
  copiedFromOwner = false
) {
  return {
    id: profile.id,
    fileName: profile.file_name,
    contentType: profile.content_type,
    fileSize: profile.file_size,
    updatedAt: profile.updated_at,
    isOwnerDefault,
    copiedFromOwner,
  };
}

async function isOwner(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string
) {
  const { data, error } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .maybeSingle();
  if (error) return { authorized: false, error: true };
  return {
    authorized: data?.role === "Owner" || data?.role === "System Admin",
    error: false,
  };
}

async function getOwnerProfiles(
  supabase: Awaited<ReturnType<typeof createClient>>
) {
  return supabase
    .from("campaign_profile_attachments")
    .select(PROFILE_COLUMNS)
    .order("created_at", { ascending: true })
    .order("id", { ascending: true });
}

async function getPreset(
  supabase: Awaited<ReturnType<typeof createClient>>,
  presetId: string,
  userId: string
) {
  return supabase
    .from("campaign_presets")
    .select("id, user_id, company_profile_attachments_override")
    .eq("id", presetId)
    .eq("user_id", userId)
    .maybeSingle();
}

async function removeIfUnreferenced(
  supabase: Awaited<ReturnType<typeof createClient>>,
  storagePath: string
) {
  if (storagePath.startsWith(`${CAMPAIGN_PROFILE_FOLDER}/`)) return null;

  const [draftReferences, ownerReferences, presetReferences] = await Promise.all([
    supabase.from("draft_attachments").select("id").eq("storage_path", storagePath).limit(1),
    supabase.from("campaign_profile_attachments").select("id").eq("storage_path", storagePath).limit(1),
    supabase.from("campaign_preset_profile_attachments").select("id").eq("storage_path", storagePath).limit(1),
  ]);
  if (draftReferences.error || ownerReferences.error || presetReferences.error) {
    return "The profile was removed, but existing references could not be checked.";
  }
  if (
    (draftReferences.data ?? []).length > 0 ||
    (ownerReferences.data ?? []).length > 0 ||
    (presetReferences.data ?? []).length > 0
  ) {
    return null;
  }

  const { error } = await supabase.storage
    .from(DRAFT_ATTACHMENT_BUCKET)
    .remove([storagePath]);
  return error ? "The profile was removed, but its unused file could not be cleaned up." : null;
}

async function loadPersonalProfiles(
  supabase: Awaited<ReturnType<typeof createClient>>,
  presetId: string
) {
  return supabase
    .from("campaign_preset_profile_attachments")
    .select(`${PROFILE_COLUMNS}, source_owner_attachment_id`)
    .eq("preset_id", presetId)
    .order("created_at", { ascending: true })
    .order("id", { ascending: true });
}

export async function GET(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in to load company profile attachments." }, { status: 401 });
  }

  const params = new URL(request.url).searchParams;
  const ownerScope = params.get("scope") === "owner";
  const attachmentId = params.get("id") ?? "";
  const presetId = params.get("presetId") ?? "";

  if (ownerScope) {
    const ownerCheck = await isOwner(supabase, user.id);
    if (ownerCheck.error) {
      return NextResponse.json({ error: "Could not verify Owner access." }, { status: 503 });
    }
    if (!ownerCheck.authorized) {
      return NextResponse.json({ error: "Only an Owner or System Admin can manage company defaults." }, { status: 403 });
    }
  }

  if (attachmentId) {
    if (!UUID_PATTERN.test(attachmentId)) {
      return NextResponse.json({ error: "Choose a valid company profile attachment." }, { status: 400 });
    }
    let profile: OwnerProfileRecord | PresetProfileRecord | null = null;
    let lookupError: { code?: string } | null = null;
    if (!ownerScope) {
      const personalResult = await supabase
        .from("campaign_preset_profile_attachments")
        .select(`${PROFILE_COLUMNS}, source_owner_attachment_id, preset_id, user_id`)
        .eq("id", attachmentId)
        .maybeSingle();
      if (personalResult.error) lookupError = personalResult.error;
      else if (personalResult.data) {
        const row = personalResult.data;
        if (
          row.user_id !== user.id ||
          !(
            row.storage_path.startsWith(`${CAMPAIGN_PROFILE_FOLDER}/`) ||
            isPresetProfilePath(row.storage_path, user.id, row.preset_id)
          )
        ) {
          return NextResponse.json({ error: "The company profile attachment is invalid." }, { status: 503 });
        }
        profile = row as PresetProfileRecord;
      }
    }
    if (!profile && !lookupError) {
      const ownerResult = await supabase
        .from("campaign_profile_attachments")
        .select(PROFILE_COLUMNS)
        .eq("id", attachmentId)
        .maybeSingle();
      profile = ownerResult.data as OwnerProfileRecord | null;
      lookupError = ownerResult.error;
    }
    if (missingProfileTable(lookupError)) {
      return NextResponse.json({ error: PROFILE_MIGRATION_MESSAGE }, { status: 503 });
    }
    if (lookupError) {
      return NextResponse.json({ error: "Could not load the company profile attachment." }, { status: 503 });
    }
    if (!profile) {
      return NextResponse.json({ error: "That company profile attachment no longer exists." }, { status: 404 });
    }

    const personalPresetId =
      "preset_id" in profile && typeof profile.preset_id === "string"
        ? profile.preset_id
        : "";
    const validPath = isOwnerProfilePath(profile.storage_path) ||
      Boolean(personalPresetId && isPresetProfilePath(profile.storage_path, user.id, personalPresetId));
    if (
      !validPath ||
      !isAllowedAttachment(profile.file_name, profile.content_type) ||
      !Number.isInteger(profile.file_size) ||
      profile.file_size < 1 ||
      profile.file_size > MAX_ATTACHMENT_FILE_SIZE
    ) {
      return NextResponse.json({ error: "The company profile attachment is invalid." }, { status: 503 });
    }
    const { data: file, error: downloadError } = await supabase.storage
      .from(DRAFT_ATTACHMENT_BUCKET)
      .download(profile.storage_path);
    if (
      downloadError ||
      !file ||
      file.size !== profile.file_size ||
      !(await hasExpectedAttachmentSignature(file, profile.content_type))
    ) {
      return NextResponse.json({ error: "Could not verify the company profile attachment." }, { status: 503 });
    }
    const fileName = safeAttachmentFileName(profile.file_name).replace(/["\\]/g, "_");
    return new Response(file, {
      headers: {
        "Cache-Control": "private, no-store",
        "Content-Disposition": `inline; filename="${fileName}"; filename*=UTF-8''${encodeURIComponent(fileName)}`,
        "Content-Length": String(profile.file_size),
        "Content-Type": profile.content_type,
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  if (ownerScope) {
    const { data, error } = await getOwnerProfiles(supabase);
    if (missingProfileTable(error)) {
      return NextResponse.json({ error: PROFILE_MIGRATION_MESSAGE }, { status: 503 });
    }
    if (error) {
      return NextResponse.json({ error: "Could not load Owner company profile attachments." }, { status: 503 });
    }
    return NextResponse.json({
      profiles: (data ?? []).map((profile) => mapProfile(profile as OwnerProfileRecord, true)),
      customized: false,
    });
  }

  if (presetId && !UUID_PATTERN.test(presetId)) {
    return NextResponse.json({ error: "Choose a valid personal campaign preset." }, { status: 400 });
  }
  if (!presetId) {
    const { data, error } = await getOwnerProfiles(supabase);
    if (missingProfileTable(error)) {
      return NextResponse.json({ error: PROFILE_MIGRATION_MESSAGE }, { status: 503 });
    }
    if (error) {
      return NextResponse.json({ error: "Could not load Owner company profile attachments." }, { status: 503 });
    }
    return NextResponse.json({
      profiles: (data ?? []).map((profile) => mapProfile(profile as OwnerProfileRecord, true)),
      customized: false,
    });
  }

  const { data: preset, error: presetError } = await getPreset(supabase, presetId, user.id);
  if (missingPresetAttachmentScope(presetError)) {
    return NextResponse.json({ error: PROFILE_MIGRATION_MESSAGE }, { status: 503 });
  }
  if (presetError) {
    return NextResponse.json({ error: "Could not load the selected campaign preset." }, { status: 503 });
  }
  if (!preset) {
    return NextResponse.json({ error: "That personal campaign preset was not found." }, { status: 404 });
  }
  if (!preset.company_profile_attachments_override) {
    const { data, error } = await getOwnerProfiles(supabase);
    if (missingProfileTable(error)) {
      return NextResponse.json({ error: PROFILE_MIGRATION_MESSAGE }, { status: 503 });
    }
    if (error) {
      return NextResponse.json({ error: "Could not load Owner company profile attachments." }, { status: 503 });
    }
    return NextResponse.json({
      profiles: (data ?? []).map((profile) => mapProfile(profile as OwnerProfileRecord, true)),
      customized: false,
    });
  }
  const { data, error } = await loadPersonalProfiles(supabase, presetId);
  if (missingProfileTable(error)) {
    return NextResponse.json({ error: PROFILE_MIGRATION_MESSAGE }, { status: 503 });
  }
  if (error) {
    return NextResponse.json({ error: "Could not load this preset's company profile attachments." }, { status: 503 });
  }
  return NextResponse.json({
    profiles: (data ?? []).map((profile) =>
      mapProfile(
        profile as PresetProfileRecord,
        false,
        Boolean((profile as PresetProfileRecord).source_owner_attachment_id)
      )
    ),
    customized: true,
  });
}

export async function PUT(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in to customize company profile attachments." }, { status: 401 });
  }
  const presetId = new URL(request.url).searchParams.get("presetId") ?? "";
  if (!UUID_PATTERN.test(presetId)) {
    return NextResponse.json({ error: "Choose a valid personal campaign preset." }, { status: 400 });
  }

  const { data: preset, error: presetError } = await getPreset(supabase, presetId, user.id);
  if (missingPresetAttachmentScope(presetError)) {
    return NextResponse.json({ error: PROFILE_MIGRATION_MESSAGE }, { status: 503 });
  }
  if (presetError) {
    return NextResponse.json({ error: "Could not load the selected campaign preset." }, { status: 503 });
  }
  if (!preset) {
    return NextResponse.json({ error: "That personal campaign preset was not found." }, { status: 404 });
  }
  if (preset.company_profile_attachments_override) {
    const { data, error } = await loadPersonalProfiles(supabase, presetId);
    if (error) {
      return NextResponse.json({ error: "Could not load this preset's company profile attachments." }, { status: 503 });
    }
    return NextResponse.json({
      customized: true,
      profiles: (data ?? []).map((profile) =>
        mapProfile(
          profile as PresetProfileRecord,
          false,
          Boolean((profile as PresetProfileRecord).source_owner_attachment_id)
        )
      ),
    });
  }

  const { data: ownerProfiles, error: ownerProfilesError } = await getOwnerProfiles(supabase);
  if (ownerProfilesError) {
    return NextResponse.json({ error: "Could not copy Owner company profile attachments." }, { status: 503 });
  }
  const copiedProfiles = (ownerProfiles ?? []).map((profile) => ({
    user_id: user.id,
    preset_id: presetId,
    file_name: profile.file_name,
    content_type: profile.content_type,
    file_size: profile.file_size,
    storage_path: profile.storage_path,
    source_owner_attachment_id: profile.id,
    uploaded_by: user.id,
  }));
  if (copiedProfiles.length > 0) {
    const { error } = await supabase
      .from("campaign_preset_profile_attachments")
      .insert(copiedProfiles);
    if (error) {
      if (missingProfileTable(error)) {
        return NextResponse.json({ error: PROFILE_MIGRATION_MESSAGE }, { status: 503 });
      }
      return NextResponse.json({ error: "Could not create a private copy of Owner attachments." }, { status: 503 });
    }
  }

  const { error: updateError } = await supabase
    .from("campaign_presets")
    .update({
      company_profile_attachments_override: true,
      updated_at: new Date().toISOString(),
    })
    .eq("id", presetId)
    .eq("user_id", user.id);
  if (updateError) {
    await supabase
      .from("campaign_preset_profile_attachments")
      .delete()
      .eq("preset_id", presetId)
      .eq("user_id", user.id);
    return NextResponse.json({ error: "Could not save this preset's attachment override." }, { status: 503 });
  }

  const { data, error } = await loadPersonalProfiles(supabase, presetId);
  if (error) {
    return NextResponse.json({ error: "The preset was customized, but its attachment list could not be reloaded." }, { status: 503 });
  }
  return NextResponse.json({
    customized: true,
    profiles: (data ?? []).map((profile) =>
      mapProfile(
        profile as PresetProfileRecord,
        false,
        Boolean((profile as PresetProfileRecord).source_owner_attachment_id)
      )
    ),
  });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in to save company profile attachments." }, { status: 401 });
  }

  const params = new URL(request.url).searchParams;
  const ownerScope = params.get("scope") === "owner";
  const presetId = params.get("presetId") ?? "";
  if (ownerScope) {
    const ownerCheck = await isOwner(supabase, user.id);
    if (ownerCheck.error) {
      return NextResponse.json({ error: "Could not verify Owner access." }, { status: 503 });
    }
    if (!ownerCheck.authorized) {
      return NextResponse.json({ error: "Only an Owner or System Admin can manage company defaults." }, { status: 403 });
    }
  } else {
    if (!UUID_PATTERN.test(presetId)) {
      return NextResponse.json({ error: "Choose a valid personal campaign preset." }, { status: 400 });
    }
    const { data: preset, error } = await getPreset(supabase, presetId, user.id);
    if (error) {
      if (missingPresetAttachmentScope(error)) {
        return NextResponse.json({ error: PROFILE_MIGRATION_MESSAGE }, { status: 503 });
      }
      return NextResponse.json({ error: "Could not load the selected campaign preset." }, { status: 503 });
    }
    if (!preset) {
      return NextResponse.json({ error: "That personal campaign preset was not found." }, { status: 404 });
    }
    if (!preset.company_profile_attachments_override) {
      return NextResponse.json({ error: "Customize Owner attachments for this preset before adding files." }, { status: 409 });
    }
  }

  let body: {
    fileName?: unknown;
    contentType?: unknown;
    fileSize?: unknown;
    storagePath?: unknown;
  };
  try {
    body = await request.json() as typeof body;
  } catch {
    return NextResponse.json({ error: "Send valid company profile attachment details." }, { status: 400 });
  }
  const fileName = typeof body.fileName === "string" ? safeAttachmentFileName(body.fileName) : "";
  const contentType = typeof body.contentType === "string" ? body.contentType : "";
  const fileSize = typeof body.fileSize === "number" ? body.fileSize : 0;
  const storagePath = typeof body.storagePath === "string" ? body.storagePath : "";
  const validPath = ownerScope
    ? isOwnerProfilePath(storagePath)
    : isPresetProfilePath(storagePath, user.id, presetId);
  if (
    !fileName ||
    fileName.length > 120 ||
    !isAllowedAttachment(fileName, contentType) ||
    !Number.isInteger(fileSize) ||
    fileSize < 1 ||
    fileSize > MAX_ATTACHMENT_FILE_SIZE ||
    !validPath
  ) {
    return NextResponse.json({ error: "A valid company profile attachment is required." }, { status: 400 });
  }

  const { data: uploadedFile, error: downloadError } = await supabase.storage
    .from(DRAFT_ATTACHMENT_BUCKET)
    .download(storagePath);
  if (downloadError || !uploadedFile) {
    return NextResponse.json({ error: "The uploaded company profile could not be verified in private storage." }, { status: 400 });
  }
  if (
    uploadedFile.size !== fileSize ||
    !(await hasExpectedAttachmentSignature(uploadedFile, contentType))
  ) {
    return NextResponse.json({ error: "The uploaded profile content does not match its name, size, or type." }, { status: 400 });
  }

  const saveResult = ownerScope
    ? await supabase
        .from("campaign_profile_attachments")
        .insert({
          file_name: fileName,
          content_type: contentType,
          file_size: fileSize,
          storage_path: storagePath,
          uploaded_by: user.id,
        })
        .select(PROFILE_COLUMNS)
        .single()
    : await supabase
        .from("campaign_preset_profile_attachments")
        .insert({
          user_id: user.id,
          preset_id: presetId,
          file_name: fileName,
          content_type: contentType,
          file_size: fileSize,
          storage_path: storagePath,
          source_owner_attachment_id: null,
          uploaded_by: user.id,
        })
        .select(`${PROFILE_COLUMNS}, source_owner_attachment_id`)
        .single();

  const savedProfile = saveResult.data as OwnerProfileRecord | PresetProfileRecord | null;
  const saveError = saveResult.error;
  if (saveError || !savedProfile) {
    if (missingProfileTable(saveError)) {
      return NextResponse.json({ error: PROFILE_MIGRATION_MESSAGE }, { status: 503 });
    }
    if (saveError?.code === "23514") {
      return NextResponse.json({ error: "Use up to 3 profile files, with no more than 10 MB combined." }, { status: 409 });
    }
    if (saveError?.code === "23505") {
      return NextResponse.json({ error: "This company profile file is already attached." }, { status: 409 });
    }
    return NextResponse.json({ error: "Could not save the company profile attachment." }, { status: 503 });
  }
  return NextResponse.json({
    profile: mapProfile(
      savedProfile,
      ownerScope,
      !ownerScope && Boolean((savedProfile as PresetProfileRecord).source_owner_attachment_id)
    ),
  }, { status: 201 });
}

export async function DELETE(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in to remove company profile attachments." }, { status: 401 });
  }

  const params = new URL(request.url).searchParams;
  const ownerScope = params.get("scope") === "owner";
  const attachmentId = params.get("id") ?? "";
  const presetId = params.get("presetId") ?? "";
  if (!UUID_PATTERN.test(attachmentId)) {
    return NextResponse.json({ error: "Choose a valid company profile attachment." }, { status: 400 });
  }

  if (ownerScope) {
    const ownerCheck = await isOwner(supabase, user.id);
    if (ownerCheck.error) {
      return NextResponse.json({ error: "Could not verify Owner access." }, { status: 503 });
    }
    if (!ownerCheck.authorized) {
      return NextResponse.json({ error: "Only an Owner or System Admin can manage company defaults." }, { status: 403 });
    }
    const { data: profile, error: lookupError } = await supabase
      .from("campaign_profile_attachments")
      .select("storage_path")
      .eq("id", attachmentId)
      .maybeSingle();
    if (missingProfileTable(lookupError)) {
      return NextResponse.json({ error: PROFILE_MIGRATION_MESSAGE }, { status: 503 });
    }
    if (lookupError) {
      return NextResponse.json({ error: "Could not load the Owner attachment." }, { status: 503 });
    }
    if (!profile) {
      return NextResponse.json({ error: "That Owner attachment no longer exists." }, { status: 404 });
    }
    const { error } = await supabase
      .from("campaign_profile_attachments")
      .delete()
      .eq("id", attachmentId);
    if (error) {
      return NextResponse.json({ error: "Could not remove the Owner attachment." }, { status: 503 });
    }
    const warning = await removeIfUnreferenced(supabase, profile.storage_path);
    return NextResponse.json({ ok: true, ...(warning ? { warning } : {}) });
  }

  if (!UUID_PATTERN.test(presetId)) {
    return NextResponse.json({ error: "Choose a valid personal campaign preset." }, { status: 400 });
  }
  const { data: preset, error: presetError } = await getPreset(supabase, presetId, user.id);
  if (presetError) {
    if (missingPresetAttachmentScope(presetError)) {
      return NextResponse.json({ error: PROFILE_MIGRATION_MESSAGE }, { status: 503 });
    }
    return NextResponse.json({ error: "Could not load the selected campaign preset." }, { status: 503 });
  }
  if (!preset) {
    return NextResponse.json({ error: "That personal campaign preset was not found." }, { status: 404 });
  }
  const { data: profile, error: lookupError } = await supabase
    .from("campaign_preset_profile_attachments")
    .select("storage_path")
    .eq("id", attachmentId)
    .eq("preset_id", presetId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (missingProfileTable(lookupError)) {
    return NextResponse.json({ error: PROFILE_MIGRATION_MESSAGE }, { status: 503 });
  }
  if (lookupError) {
    return NextResponse.json({ error: "Could not load this preset attachment." }, { status: 503 });
  }
  if (!profile) {
    return NextResponse.json({ error: "That preset attachment no longer exists." }, { status: 404 });
  }
  const { error } = await supabase
    .from("campaign_preset_profile_attachments")
    .delete()
    .eq("id", attachmentId)
    .eq("preset_id", presetId)
    .eq("user_id", user.id);
  if (error) {
    return NextResponse.json({ error: "Could not remove this preset attachment." }, { status: 503 });
  }
  const warning = await removeIfUnreferenced(supabase, profile.storage_path);
  return NextResponse.json({ ok: true, ...(warning ? { warning } : {}) });
}
