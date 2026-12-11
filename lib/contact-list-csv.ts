import type { ContactRow, FilteredContactRow } from "@/components/dashboard/types";

interface ParsedContactList {
  contacts: ContactRow[];
  filteredContacts: FilteredContactRow[];
}

function parseCsvRecords(input: string): string[][] {
  const records: string[][] = [];
  let record: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let index = 0; index < input.length; index += 1) {
    const character = input[index];

    if (character === '"') {
      if (inQuotes && input[index + 1] === '"') {
        field += '"';
        index += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (character === "," && !inQuotes) {
      record.push(field);
      field = "";
    } else if ((character === "\n" || character === "\r") && !inQuotes) {
      record.push(field);
      records.push(record);
      record = [];
      field = "";
      if (character === "\r" && input[index + 1] === "\n") index += 1;
    } else {
      field += character;
    }
  }

  if (inQuotes) throw new Error("The CSV contains an unclosed quoted field.");

  if (field.length > 0 || record.length > 0) {
    record.push(field);
    records.push(record);
  }

  return records;
}

export function parseContactListCsv(input: string): ParsedContactList {
  const records = parseCsvRecords(input.replace(/^\uFEFF/, ""));
  const header = records.shift()?.map((value) => value.trim().toLowerCase());
  if (!header) throw new Error("The CSV file is empty.");

  const nameIndex = header.indexOf("name");
  const emailIndex = header.indexOf("email");
  const companyIndex = header.indexOf("company");
  const contextIndex = header.indexOf("context");

  if (nameIndex < 0 || emailIndex < 0 || companyIndex < 0) {
    throw new Error("The CSV must include Name, Email, and Company columns. Context is optional.");
  }

  const rows = records.filter((row) => row.some((value) => value.trim().length > 0));
  if (rows.length === 0) throw new Error("The CSV contains no contact rows.");

  const contacts: ContactRow[] = [];
  const filteredContacts: FilteredContactRow[] = [];
  const seenEmails = new Set<string>();
  const importId = Date.now().toString(36);

  rows.forEach((row, rowIndex) => {
    const name = row[nameIndex]?.trim() ?? "";
    const email = row[emailIndex]?.trim() ?? "";
    const company = row[companyIndex]?.trim() ?? "";
    const context = contextIndex < 0 ? "" : row[contextIndex]?.trim() ?? "";
    const rowNumber = rowIndex + 2;

    if (!name || !email || !company) {
      throw new Error(`Row ${rowNumber}: Name, Email, and Company are required.`);
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error(`Row ${rowNumber}: "${email}" is not a valid email address.`);
    }

    const normalizedEmail = email.toLowerCase();
    if (seenEmails.has(normalizedEmail)) {
      filteredContacts.push({
        id: `csv-filtered-${importId}-${rowIndex}`,
        name,
        email,
        company,
        reason: "Duplicate Email",
      });
      return;
    }

    seenEmails.add(normalizedEmail);
    contacts.push({
      id: `csv-contact-${importId}-${rowIndex}`,
      name,
      email,
      company,
      context,
    });
  });

  return { contacts, filteredContacts };
}
