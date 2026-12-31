import { describe, expect, it } from "vitest";
import {
    formatNumber,
    formatRelativeTime,
    formatShortDate,
    shortSha,
} from "./formatters";

describe("formatRelativeTime", () => {
    const now = new Date("2026-12-30T12:00:00.000Z");

    it("returns an empty string for invalid timestamps", () => {
        expect(formatRelativeTime("not-a-date", now)).toBe("");
        expect(formatRelativeTime("", now)).toBe("");
    });

    it("returns just now for differences under 60 seconds", () => {
        expect(formatRelativeTime("2026-12-30T11:59:01.000Z", now)).toBe(
            "just now",
        );
        expect(formatRelativeTime("2026-12-30T12:00:45.000Z", now)).toBe(
            "just now",
        );
    });

    it("formats past timestamps across minute, hour, day, week, month, and year buckets", () => {
        expect(formatRelativeTime("2026-12-30T11:55:00.000Z", now)).toBe(
            "5 minutes ago",
        );
        expect(formatRelativeTime("2026-12-30T09:00:00.000Z", now)).toBe(
            "3 hours ago",
        );
        expect(formatRelativeTime("2026-12-29T12:00:00.000Z", now)).toBe(
            "yesterday",
        );
        expect(formatRelativeTime("2026-12-26T12:00:00.000Z", now)).toBe(
            "4 days ago",
        );
        expect(formatRelativeTime("2026-12-16T12:00:00.000Z", now)).toBe(
            "2 weeks ago",
        );
        expect(formatRelativeTime("2026-10-30T12:00:00.000Z", now)).toBe(
            "2 months ago",
        );
        expect(formatRelativeTime("2024-12-30T12:00:00.000Z", now)).toBe(
            "2 years ago",
        );
    });

    it("formats future timestamps without flipping sign", () => {
        expect(formatRelativeTime("2026-12-31T12:00:00.000Z", now)).toBe(
            "tomorrow",
        );
        expect(formatRelativeTime("2027-01-02T12:00:00.000Z", now)).toBe(
            "in 3 days",
        );
    });
});

describe("formatShortDate", () => {
    it("formats valid ISO dates as Month Day, Year in UTC", () => {
        expect(formatShortDate("2026-07-12T00:00:00.000Z")).toBe(
            "July 12, 2026",
        );
        expect(formatShortDate("2026-12-30T23:59:59.000Z")).toBe(
            "December 30, 2026",
        );
    });

    it("returns an empty string for invalid dates", () => {
        expect(formatShortDate("invalid")).toBe("");
        expect(formatShortDate("")).toBe("");
    });
});

describe("formatNumber", () => {
    it("adds grouping separators for large numbers", () => {
        expect(formatNumber(0)).toBe("0");
        expect(formatNumber(12450)).toBe("12,450");
    });
});

describe("shortSha", () => {
    it("trims whitespace and returns at most 7 characters", () => {
        expect(shortSha("  a1b2c3d4e5f67890  ")).toBe("a1b2c3d");
        expect(shortSha("abc12")).toBe("abc12");
    });
});
