export function formatInr(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatNumberIn(value: number): string {
  return new Intl.NumberFormat("en-IN").format(value);
}

export function formatLatency(ms: number): string {
  return `${ms} ms`;
}

export function safePrettyJson(data: unknown): string {
  try {
    return JSON.stringify(data, null, 2);
  } catch {
    return "{}";
  }
}

export function formatIstTime(isoString: string): string {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    }).format(new Date(isoString));
  } catch {
    return isoString;
  }
}
