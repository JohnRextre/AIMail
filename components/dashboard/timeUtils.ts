export interface TimeParts {
  hour: number;
  minute: string;
  period: "AM" | "PM";
}

export function toTimeInputValue(time: string) {
  const normalizedTime = time.trim();
  const twentyFourHourMatch = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(normalizedTime);
  if (twentyFourHourMatch) {
    return `${twentyFourHourMatch[1]}:${twentyFourHourMatch[2]}`;
  }

  const match = /^(\d{1,2}):([0-5]\d)\s*(AM|PM)$/i.exec(normalizedTime);
  if (!match) return "";
  const hour = Number(match[1]);
  if (hour < 1 || hour > 12) return "";

  const hour24 = (hour % 12) + (match[3].toUpperCase() === "PM" ? 12 : 0);
  return `${String(hour24).padStart(2, "0")}:${match[2]}`;
}

export function toDisplayTime(time: string) {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time);
  if (!match) return "";

  const hour24 = Number(match[1]);
  const hour12 = hour24 % 12 || 12;
  const period = hour24 < 12 ? "AM" : "PM";
  return `${hour12}:${match[2]} ${period}`;
}

export function isValidDailySendingTimes(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const times = value.split(",").map((time) => time.trim());
  const normalizedTimes = times.map(toTimeInputValue);
  return (
    times.length >= 1 &&
    times.length <= 10 &&
    normalizedTimes.every(Boolean) &&
    new Set(normalizedTimes).size === normalizedTimes.length
  );
}

export function getTimeParts(time: string): TimeParts {
  const [hourText, minute] = (toTimeInputValue(time) || "09:00").split(":");
  const hour24 = Number(hourText);
  return {
    hour: hour24 % 12 || 12,
    minute,
    period: hour24 < 12 ? "AM" : "PM",
  };
}
