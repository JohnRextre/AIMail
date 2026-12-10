import { createClient } from "@/lib/supabase/client";

export async function isAdminSetupComplete() {
  const supabase = createClient();
  const { data, error } = await supabase.rpc("is_admin_setup_complete");
  if (error) return false;
  return data === true;
}
