import { createClient } from "@/lib/supabase/client";

export type AppRole = "employee" | "owner" | "admin";

export type SignedInProfile = {
  role: AppRole;
  label: string;
  fullName: string;
};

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
    .select("role, full_name, email")
    .eq("id", user.id)
    .single();

  const fullName = profile?.full_name || user.email || "Signed in";
  return {
    role: mapRole(profile?.role),
    fullName,
    label: `${fullName} • FSudoLab`,
  };
}

export async function signOut() {
  const supabase = createClient();
  await supabase.auth.signOut();
}
