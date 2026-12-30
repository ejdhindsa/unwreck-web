import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { effectScope } from "vue";
import { useTheme } from "./useTheme";

function installMatchMediaStub(prefersDark = false) {
    const listeners = new Set<EventListener>();

    const mediaQuery = {
        matches: prefersDark,
        media: "(prefers-color-scheme: dark)",
        addEventListener: vi.fn((_event: string, listener: EventListener) => {
            listeners.add(listener);
        }),
        removeEventListener: vi.fn(
            (_event: string, listener: EventListener) => {
                listeners.delete(listener);
            },
        ),
    };

    Object.defineProperty(window, "matchMedia", {
        configurable: true,
        writable: true,
        value: vi.fn(() => mediaQuery),
    });

    return { mediaQuery, listeners };
}

describe("useTheme", () => {
    beforeEach(() => {
        localStorage.clear();
        delete document.documentElement.dataset.theme;
        delete document.documentElement.dataset.palette;
        Reflect.deleteProperty(document, "startViewTransition");
        installMatchMediaStub(false);
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it("derives mode-aware labels, descriptions, and swatches when toggling light and dark mode", () => {
        const scope = effectScope();
        const theme = scope.run(() => useTheme())!;

        expect(theme.currentTheme.value).toBe("light");
        expect(theme.currentPalette.value).toBe("unmown");
        expect(theme.themeOptions.value.map((option) => option.label)).toEqual([
            "Unmown",
            "Unburnt",
            "Unclouded",
        ]);
        expect(
            theme.themeOptions.value.find((option) => option.isActive)?.name,
        ).toBe("unmown");

        theme.toggleTheme();

        expect(theme.currentTheme.value).toBe("dark");
        expect(document.documentElement.dataset.theme).toBe("dark");
        expect(localStorage.getItem("uw-theme")).toBe("dark");
        expect(theme.themeOptions.value.map((option) => option.label)).toEqual([
            "Untamed",
            "Unmoored",
            "Unlit",
        ]);

        scope.stop();
    });

    it("persists palette changes through startViewTransition and skips no-op selections", () => {
        const startViewTransition = vi.fn((callback: () => void) => {
            callback();
            return {} as ViewTransition;
        });

        Object.defineProperty(document, "startViewTransition", {
            configurable: true,
            writable: true,
            value: startViewTransition,
        });

        const scope = effectScope();
        const theme = scope.run(() => useTheme())!;

        theme.selectPalette("unlit");

        expect(startViewTransition).toHaveBeenCalledTimes(1);
        expect(theme.currentPalette.value).toBe("unlit");
        expect(document.documentElement.dataset.palette).toBe("unlit");
        expect(localStorage.getItem("uw-palette")).toBe("unlit");
        expect(
            theme.themeOptions.value.find((option) => option.isActive)?.name,
        ).toBe("unlit");

        theme.selectPalette("unlit");
        expect(startViewTransition).toHaveBeenCalledTimes(1);

        scope.stop();
    });

    it("syncs across browser tabs and unsubscribes on scope dispose", () => {
        const { mediaQuery } = installMatchMediaStub(false);
        const scope = effectScope();
        const theme = scope.run(() => useTheme())!;

        localStorage.setItem("uw-palette", "unburnt");
        window.dispatchEvent(
            new StorageEvent("storage", {
                key: "uw-palette",
                newValue: "unburnt",
            }),
        );

        expect(theme.currentPalette.value).toBe("unburnt");

        scope.stop();
        expect(mediaQuery.removeEventListener).toHaveBeenCalledTimes(1);

        localStorage.setItem("uw-palette", "unmown");
        window.dispatchEvent(
            new StorageEvent("storage", {
                key: "uw-palette",
                newValue: "unmown",
            }),
        );

        expect(theme.currentPalette.value).toBe("unburnt");
    });
});
