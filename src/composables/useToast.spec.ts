import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ToastType, useToast } from "./useToast";

describe("useToast", () => {
    beforeEach(() => {
        vi.useFakeTimers();
        useToast().clearToasts();
    });

    afterEach(() => {
        useToast().clearToasts();
        vi.useRealTimers();
    });

    it("ignores empty or whitespace-only messages", () => {
        const { toasts, infoToast } = useToast();

        expect(infoToast("")).toBe("");
        expect(infoToast("   \n\t  ")).toBe("");
        expect(toasts.value).toHaveLength(0);
    });

    it("adds trimmed toasts across all four variants and shares state across callers", () => {
        const firstCaller = useToast();
        const secondCaller = useToast();

        firstCaller.successToast("  Copied  ");
        firstCaller.errorToast("Copy failed");
        firstCaller.infoToast("Synced");
        firstCaller.warningToast("Rate limit low");

        expect(secondCaller.toasts.value.map((t) => [t.type, t.message])).toEqual([
            [ToastType.Success, "Copied"],
            [ToastType.Error, "Copy failed"],
            [ToastType.Info, "Synced"],
            [ToastType.Warning, "Rate limit low"],
        ]);
    });

    it("auto-dismisses toasts after their duration and skips timers when duration is 0", () => {
        const { toasts, infoToast, warningToast } = useToast();

        infoToast("Temporary", 1500);
        warningToast("Sticky", 0);

        vi.advanceTimersByTime(1499);
        expect(toasts.value).toHaveLength(2);

        vi.advanceTimersByTime(1);
        expect(toasts.value.map((t) => t.message)).toEqual(["Sticky"]);
    });

    it("removes a toast manually and evicts the oldest when exceeding 5 visible toasts", () => {
        const { toasts, infoToast, removeToast } = useToast();

        const firstId = infoToast("One");
        infoToast("Two");
        infoToast("Three");
        infoToast("Four");
        infoToast("Five");
        infoToast("Six");

        expect(toasts.value.map((t) => t.message)).toEqual([
            "Two",
            "Three",
            "Four",
            "Five",
            "Six",
        ]);
        expect(toasts.value.some((t) => t.id === firstId)).toBe(false);

        const targetId = toasts.value[1]?.id ?? "";
        removeToast(targetId);

        expect(toasts.value.map((t) => t.message)).toEqual([
            "Two",
            "Four",
            "Five",
            "Six",
        ]);
    });
});
