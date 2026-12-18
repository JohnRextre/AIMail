import { createClient } from "@/lib/supabase/client";
import { clearAuthPersistencePreference } from "@/lib/supabase/session-persistence";

export type AppRole = "employee" | "owner" | "admin";

export type SignedInProfile = {
  role: AppRole;
  label: string;
  fullName: string;
  employeeId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  department: string;
  photo: string | null;
  photoPath: string | null;
  photoError: string | null;
};

const PROFILE_PHOTO_BUCKET = "profile-photos";
const PROFILE_PHOTO_MAX_BYTES = 5 * 1024 * 1024;
const PROFILE_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

function validateProfilePhoto(file: File) {
  if (!PROFILE_PHOTO_TYPES.includes(file.type)) {
    throw new Error("Choose a JPG, PNG, or WebP profile photo.");
  }
  if (file.size > PROFILE_PHOTO_MAX_BYTES) {
    throw new Error("Profile photos must be 5 MB or smaller.");
  }
}

function mapRole(role: string | null | undefined): AppRole {
  if (role === "Owner") return "owner";
  if (role === "System Admin") return "admin";
  return "employee";
}

export async function loadSignedInProfile(): Promise<SignedInProfile | null> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, full_name, email, first_name, last_name, phone, department, employee_id, photo_url")
    .eq("id", user.id)
    .maybeSingle();

  const metadata = user.user_metadata ?? {};
  const metadataFullName =
    typeof metadata.full_name === "string" ? metadata.full_name.trim() : "";
  const storedFullName = profile?.full_name?.trim() || metadataFullName;
  const nameParts = storedFullName.split(/\s+/).filter(Boolean);
  const firstName =
    profile?.first_name?.trim() ||
    (typeof metadata.first_name === "string" ? metadata.first_name.trim() : "") ||
    nameParts[0] ||
    "";
  const lastName =
    profile?.last_name?.trim() ||
    (typeof metadata.last_name === "string" ? metadata.last_name.trim() : "") ||
    nameParts.slice(1).join(" ");
  const fullName = storedFullName || user.email || "Signed in";
  const photoPath = profile?.photo_url ?? null;
  let photo: string | null = photoPath?.startsWith("http") ? photoPath : null;
  let photoError: string | null = null;
  if (photoPath && !photo) {
    const { data: signedPhoto, error } = await supabase.storage
      .from(PROFILE_PHOTO_BUCKET)
      .createSignedUrl(photoPath, 60 * 60 * 24 * 7);
    if (error) {
      photoError = `Could not load the profile photo: ${error.message}`;
    } else {
      photo = signedPhoto.signedUrl;
    }
  }
  return {
    role: mapRole(profile?.role),
    fullName,
    label: `${fullName} • FSudoLab`,
    employeeId: profile?.employee_id ?? "",
    firstName,
    lastName,
    email: user.email ?? profile?.email ?? "",
    phone: profile?.phone ?? "",
    department: profile?.department ?? "",
    photo,
    photoPath,
    photoError,
  };
}

export async function changeSignedInPassword(currentPassword: string, newPassword: string) {
  if (!currentPassword) throw new Error("Enter your current password.");
  if (!newPassword) throw new Error("Please enter a new password.");
  if (newPassword.length < 8) throw new Error("New password must be at least 8 characters.");

  const supabase = createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError) throw new Error(`Could not verify your account: ${userError.message}`);
  if (!user?.email) throw new Error("Sign in again before changing your password.");

  const { error: reauthenticationError } = await supabase.auth.signInWithPassword({
    email: user.email,
    password: currentPassword,
  });
  if (reauthenticationError) {
    if (
      reauthenticationError.code === "invalid_credentials" ||
      reauthenticationError.message.toLowerCase().includes("invalid login credentials")
    ) {
      throw new Error("Current password is incorrect.");
    }
    throw new Error(`Could not verify your current password: ${reauthenticationError.message}`);
  }

  const { data, error: updateError } = await supabase.auth.updateUser({ password: newPassword });
  if (updateError) throw new Error(`Could not update your password: ${updateError.message}`);
  if (!data.user) throw new Error("Your password was not updated. Please try again.");
}

export async function updateEmployeeProfile(input: {
  firstName: string;
  lastName: string;
  employeeId: string;
  phone: string;
  department: string;
  photoFile: File | null;
  photoRemoved: boolean;
}) {
  const firstName = input.firstName.trim();
  const lastName = input.lastName.trim();
  const employeeId = input.employeeId.trim();
  const phone = input.phone.trim();
  const department = input.department.trim();

  if (!firstName || firstName.length > 80) {
    throw new Error("First name is required and must be 80 characters or fewer.");
  }
  if (!lastName || lastName.length > 80) {
    throw new Error("Last name is required and must be 80 characters or fewer.");
  }
  if (employeeId.length > 50) {
    throw new Error("Employee ID must be 50 characters or fewer.");
  }
  if (phone.length > 40) {
    throw new Error("Phone number must be 40 characters or fewer.");
  }
  if (department.length > 100) {
    throw new Error("Department or team must be 100 characters or fewer.");
  }

  if (input.photoFile) validateProfilePhoto(input.photoFile);

  const supabase = createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError) throw new Error(`Could not verify your account: ${authError.message}`);
  if (!user) throw new Error("Sign in again before saving your profile.");

  const { data: currentProfile, error: currentProfileError } = await supabase
    .from("profiles")
    .select("photo_url")
    .eq("id", user.id)
    .maybeSingle();
  if (currentProfileError) {
    throw new Error(`Could not load your existing profile: ${currentProfileError.message}`);
  }
  if (!currentProfile) throw new Error("Your workspace profile was not found.");

  const previousPhotoPath = currentProfile.photo_url;
  let photoPath = previousPhotoPath;
  let uploadedPhotoPath: string | null = null;
  if (input.photoFile) {
    uploadedPhotoPath = `${user.id}/${crypto.randomUUID()}`;
    const { error: uploadError } = await supabase.storage
      .from(PROFILE_PHOTO_BUCKET)
      .upload(uploadedPhotoPath, input.photoFile, {
        cacheControl: "3600",
        contentType: input.photoFile.type,
        upsert: false,
      });
    if (uploadError) {
      throw new Error(`Could not upload the profile photo: ${uploadError.message}`);
    }
    photoPath = uploadedPhotoPath;
  } else if (input.photoRemoved) {
    photoPath = null;
  }

  const { data, error } = await supabase
    .from("profiles")
    .update({
      first_name: firstName,
      last_name: lastName,
      full_name: `${firstName} ${lastName}`,
      employee_id: employeeId || null,
      phone,
      department,
      photo_url: photoPath,
    })
    .eq("id", user.id)
    .select("id")
    .maybeSingle();

  if (error) {
    let message = error.code === "23505"
      ? "That Employee ID is already in use."
      : `Could not save your profile: ${error.message}`;
    if (uploadedPhotoPath) {
      const { error: cleanupError } = await supabase.storage
        .from(PROFILE_PHOTO_BUCKET)
        .remove([uploadedPhotoPath]);
      if (cleanupError) {
        message += ` The uploaded photo could not be cleaned up: ${cleanupError.message}`;
      }
    }
    throw new Error(message);
  }
  if (!data) {
    let message = "Your workspace profile was not found.";
    if (uploadedPhotoPath) {
      const { error: cleanupError } = await supabase.storage
        .from(PROFILE_PHOTO_BUCKET)
        .remove([uploadedPhotoPath]);
      if (cleanupError) {
        message += ` The uploaded photo could not be cleaned up: ${cleanupError.message}`;
      }
    }
    throw new Error(message);
  }

  const warnings: string[] = [];
  if (
    previousPhotoPath &&
    previousPhotoPath !== photoPath &&
    !previousPhotoPath.startsWith("http")
  ) {
    const { error: removeError } = await supabase.storage
      .from(PROFILE_PHOTO_BUCKET)
      .remove([previousPhotoPath]);
    if (removeError) {
      warnings.push(`Profile saved, but the previous photo could not be removed: ${removeError.message}`);
    }
  }

  let photo: string | null = photoPath?.startsWith("http") ? photoPath : null;
  let photoError: string | null = null;
  if (photoPath && !photo) {
    const { data: signedPhoto, error: signedUrlError } = await supabase.storage
      .from(PROFILE_PHOTO_BUCKET)
      .createSignedUrl(photoPath, 60 * 60 * 24 * 7);
    if (signedUrlError) {
      photoError = `Could not display the saved profile photo: ${signedUrlError.message}`;
      warnings.push(photoError);
    } else {
      photo = signedPhoto.signedUrl;
    }
  }

  return { employeeId, photo, photoPath, photoError, warnings };
}

export async function updateEmployeeProfilePhoto(file: File) {
  validateProfilePhoto(file);

  const supabase = createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError) throw new Error(`Could not verify your account: ${authError.message}`);
  if (!user) throw new Error("Sign in again before saving your profile photo.");

  const { data: currentProfile, error: currentProfileError } = await supabase
    .from("profiles")
    .select("photo_url")
    .eq("id", user.id)
    .maybeSingle();
  if (currentProfileError) {
    throw new Error(`Could not load your existing profile: ${currentProfileError.message}`);
  }
  if (!currentProfile) throw new Error("Your workspace profile was not found.");

  const previousPhotoPath = currentProfile.photo_url;
  const photoPath = `${user.id}/${crypto.randomUUID()}`;
  const { error: uploadError } = await supabase.storage
    .from(PROFILE_PHOTO_BUCKET)
    .upload(photoPath, file, {
      cacheControl: "3600",
      contentType: file.type,
      upsert: false,
    });
  if (uploadError) {
    throw new Error(`Could not upload the profile photo: ${uploadError.message}`);
  }

  const { data, error: updateError } = await supabase
    .from("profiles")
    .update({ photo_url: photoPath })
    .eq("id", user.id)
    .select("id")
    .maybeSingle();

  if (updateError || !data) {
    let message = updateError
      ? `Could not save your profile photo: ${updateError.message}`
      : "Your workspace profile was not found.";
    const { error: cleanupError } = await supabase.storage
      .from(PROFILE_PHOTO_BUCKET)
      .remove([photoPath]);
    if (cleanupError) {
      message += ` The uploaded photo could not be cleaned up: ${cleanupError.message}`;
    }
    throw new Error(message);
  }

  const warnings: string[] = [];
  if (
    previousPhotoPath &&
    previousPhotoPath !== photoPath &&
    !previousPhotoPath.startsWith("http")
  ) {
    const { error: removeError } = await supabase.storage
      .from(PROFILE_PHOTO_BUCKET)
      .remove([previousPhotoPath]);
    if (removeError) {
      warnings.push(`Photo saved, but the previous photo could not be removed: ${removeError.message}`);
    }
  }

  const { data: signedPhoto, error: signedUrlError } = await supabase.storage
    .from(PROFILE_PHOTO_BUCKET)
    .createSignedUrl(photoPath, 60 * 60 * 24 * 7);
  const photoError = signedUrlError
    ? `Could not display the saved profile photo: ${signedUrlError.message}`
    : null;
  if (photoError) warnings.push(photoError);

  return {
    photo: signedPhoto?.signedUrl ?? null,
    photoPath,
    photoError,
    warnings,
  };
}

export async function signOut() {
  const supabase = createClient();
  await supabase.auth.signOut();
  clearAuthPersistencePreference();
}
