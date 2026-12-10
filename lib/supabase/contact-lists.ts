import type {
  ContactRow,
  FilteredContactRow,
  SavedContactList,
} from "@/components/dashboard/types";
import { createClient } from "@/lib/supabase/client";

type ContactRecord = {
  id: string;
  name: string;
  email: string;
  company: string;
  context: string;
};

type FilteredRecord = {
  id: string;
  name: string;
  email: string;
  company: string;
  reason: FilteredContactRow["reason"];
};

type ListRecord = {
  id: string;
  name: string;
  created_at: string;
  contacts: ContactRecord[] | null;
  filtered_contacts: FilteredRecord[] | null;
};

function formatUploadedAt(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function mapList(row: ListRecord): SavedContactList {
  return {
    id: row.id,
    name: row.name,
    uploadedAt: formatUploadedAt(row.created_at),
    contacts: row.contacts ?? [],
    filteredContacts: row.filtered_contacts ?? [],
  };
}

export async function fetchSavedContactLists(): Promise<SavedContactList[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("contact_lists")
    .select(
      "id, name, created_at, contacts(id, name, email, company, context), filtered_contacts(id, name, email, company, reason)"
    )
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return ((data ?? []) as ListRecord[]).map(mapList);
}

export async function createSavedContactList(
  name: string,
  contacts: ContactRow[],
  filteredContacts: FilteredContactRow[]
): Promise<SavedContactList> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: list, error } = await supabase
    .from("contact_lists")
    .insert({ name, created_by: user?.id ?? null })
    .select("id, name, created_at")
    .single();

  if (error || !list) {
    throw new Error(error?.message ?? "Could not save the contact list.");
  }

  if (contacts.length > 0) {
    const { error: contactError } = await supabase.from("contacts").insert(
      contacts.map((contact) => ({
        list_id: list.id,
        name: contact.name,
        email: contact.email,
        company: contact.company,
        context: contact.context,
      }))
    );
    if (contactError) throw new Error(contactError.message);
  }

  if (filteredContacts.length > 0) {
    const { error: filteredError } = await supabase.from("filtered_contacts").insert(
      filteredContacts.map((contact) => ({
        list_id: list.id,
        name: contact.name,
        email: contact.email,
        company: contact.company,
        reason: contact.reason,
      }))
    );
    if (filteredError) throw new Error(filteredError.message);
  }

  const saved = await fetchSavedContactLists();
  return saved.find((item) => item.id === list.id) ?? mapList({ ...list, contacts: [], filtered_contacts: [] });
}

export async function renameSavedContactList(id: string, name: string) {
  const supabase = createClient();
  const { error } = await supabase.from("contact_lists").update({ name }).eq("id", id);
  if (error) throw new Error(error.message);
}

export async function deleteSavedContactList(id: string) {
  const supabase = createClient();
  const { error } = await supabase.from("contact_lists").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export async function addListContact(
  listId: string,
  contact: Omit<ContactRow, "id">
): Promise<ContactRow> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("contacts")
    .insert({
      list_id: listId,
      name: contact.name,
      email: contact.email,
      company: contact.company,
      context: contact.context,
    })
    .select("id, name, email, company, context")
    .single();

  if (error || !data) throw new Error(error?.message ?? "Could not add the contact.");
  return data;
}

export async function updateListContact(
  contactId: string,
  updates: Partial<ContactRow>
) {
  const supabase = createClient();
  const { error } = await supabase
    .from("contacts")
    .update({
      ...(updates.name !== undefined ? { name: updates.name } : {}),
      ...(updates.email !== undefined ? { email: updates.email } : {}),
      ...(updates.company !== undefined ? { company: updates.company } : {}),
      ...(updates.context !== undefined ? { context: updates.context } : {}),
    })
    .eq("id", contactId);

  if (error) throw new Error(error.message);
}

export async function removeListContact(
  contactId: string,
  listId: string,
  contact: Pick<ContactRow, "name" | "email" | "company">,
  reason: FilteredContactRow["reason"]
): Promise<FilteredContactRow> {
  const supabase = createClient();
  const { error: deleteError } = await supabase.from("contacts").delete().eq("id", contactId);
  if (deleteError) throw new Error(deleteError.message);

  const { data, error } = await supabase
    .from("filtered_contacts")
    .insert({
      list_id: listId,
      name: contact.name,
      email: contact.email,
      company: contact.company,
      reason,
    })
    .select("id, name, email, company, reason")
    .single();

  if (error || !data) throw new Error(error?.message ?? "Could not move the contact.");
  return data;
}

export async function restoreFilteredContact(
  filteredId: string,
  listId: string,
  contact: Pick<FilteredContactRow, "name" | "email" | "company">
): Promise<ContactRow> {
  const supabase = createClient();
  const { error: deleteError } = await supabase
    .from("filtered_contacts")
    .delete()
    .eq("id", filteredId);
  if (deleteError) throw new Error(deleteError.message);

  const { data, error } = await supabase
    .from("contacts")
    .insert({
      list_id: listId,
      name: contact.name,
      email: contact.email,
      company: contact.company,
      context: "Restored contact",
    })
    .select("id, name, email, company, context")
    .single();

  if (error || !data) throw new Error(error?.message ?? "Could not restore the contact.");
  return data;
}

export async function deleteFilteredContact(filteredId: string) {
  const supabase = createClient();
  const { error } = await supabase.from("filtered_contacts").delete().eq("id", filteredId);
  if (error) throw new Error(error.message);
}
