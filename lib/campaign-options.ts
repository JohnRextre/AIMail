export const DEFAULT_CAMPAIGN_GOAL_OPTIONS = [
  "Website & Web System Offer",
  "Follow-Up",
  "Partnership",
];

export const DEFAULT_WRITING_TONE_OPTIONS = [
  "Friendly & Professional",
  "Direct & Short",
  "Warm & Helpful",
];

export const MAX_CAMPAIGN_OPTIONS = 30;
export const MAX_CAMPAIGN_OPTION_LENGTH = 120;

export function normalizeCampaignOptions(
  value: unknown,
  fallback: readonly string[],
  selectedValue: string
): string[] {
  const source = Array.isArray(value) ? value : fallback;
  const options: string[] = [];

  for (const candidate of source) {
    if (typeof candidate !== "string") continue;
    const option = candidate.trim();
    if (
      !option ||
      option.length > MAX_CAMPAIGN_OPTION_LENGTH ||
      options.some((existing) => existing.toLowerCase() === option.toLowerCase())
    ) {
      continue;
    }

    options.push(option);
    if (options.length === MAX_CAMPAIGN_OPTIONS) break;
  }

  if (options.length === 0) options.push(...fallback);

  const selected = selectedValue.trim();
  if (
    selected &&
    selected.length <= MAX_CAMPAIGN_OPTION_LENGTH &&
    !options.some((option) => option.toLowerCase() === selected.toLowerCase())
  ) {
    if (options.length === MAX_CAMPAIGN_OPTIONS) options.pop();
    options.unshift(selected);
  }

  return options.length > 0 ? options : [...fallback];
}
