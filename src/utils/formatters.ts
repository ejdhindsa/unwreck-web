const SHORT_SHA_LENGTH = 7;
const relativeTimeFormatter = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
const shortDateFormatter = new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
});
const numberFormatter = new Intl.NumberFormat("en-US");
const TIME_UNITS = [
    ["year", 31_536_000],
    ["month", 2_592_000],
    ["week", 604_800],
    ["day", 86_400],
    ["hour", 3_600],
    ["minute", 60]
] as const;

export function formatRelativeTime(isoDate: string, now: Date = new Date()): string {
    const timestamp = Date.parse(isoDate);
    if (Number.isNaN(timestamp)) {
        return "";
    }

    const diffSeconds = Math.round((timestamp - now.getTime()) / 1000);
    if (Math.abs(diffSeconds) < 60) {
        return "just now";
    }

    for (const [unit, secondsPerUnit] of TIME_UNITS) {
        if (Math.abs(diffSeconds) >= secondsPerUnit) {
            const amount = Math.trunc(diffSeconds / secondsPerUnit);
            return relativeTimeFormatter.format(amount, unit);
        }
    }
    return "just now";
}

export function formatShortDate(isoDate: string): string {
    const date = new Date(isoDate);
    if (Number.isNaN(date.getTime())) {
        return "";
    }

    return shortDateFormatter.format(date);
}

export function formatNumber(value: number): string {
    return numberFormatter.format(value);
}

export function shortSha(sha: string): string {
    return sha.trim().slice(0, SHORT_SHA_LENGTH);
}
