import { palettes, setPalette, setTheme } from "@unwreck/core/theme";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
    applyThemeFavicon,
    buildFaviconSvg,
    initThemeFavicon,
} from "./favicon";

function stubMatchMedia(isDark = false): void {
    vi.stubGlobal(
        "matchMedia",
        vi.fn().mockImplementation((query: string) => ({
            matches: isDark && query.includes("dark"),
            media: query,
            addEventListener: vi.fn(),
            removeEventListener: vi.fn(),
        })),
    );
}

function getIconLinks(): HTMLLinkElement[] {
    return Array.from(
        document.head.querySelectorAll<HTMLLinkElement>('link[rel="icon"]'),
    );
}

describe("favicon", () => {
    let cleanup: (() => void) | null = null;

    beforeEach(() => {
        localStorage.clear();
        delete document.documentElement.dataset.theme;
        delete document.documentElement.dataset.palette;
    });

    afterEach(() => {
        cleanup?.();
        cleanup = null;
        vi.unstubAllGlobals();
        for (const link of getIconLinks()) {
            link.remove();
        }
    });

    it("uses each @unwreck/core palette brand color in the generated SVG", () => {
        for (const palette of palettes) {
            const lightSvg = buildFaviconSvg("light", palette.name);
            const darkSvg = buildFaviconSvg("dark", palette.name);

            expect(lightSvg).toContain(`fill="${palette.brand.light}"`);
            expect(darkSvg).toContain(`fill="${palette.brand.dark}"`);
        }
    });

    it("creates and updates a single SVG icon link in place", () => {
        applyThemeFavicon("light", "unburnt");

        const linksAfterFirst = getIconLinks();
        expect(linksAfterFirst).toHaveLength(1);
        expect(linksAfterFirst[0]?.type).toBe("image/svg+xml");
        expect(decodeURIComponent(linksAfterFirst[0]?.href ?? "")).toContain(
            'fill="#aa2704"',
        );

        applyThemeFavicon("dark", "unlit");

        const linksAfterSecond = getIconLinks();
        expect(linksAfterSecond).toHaveLength(1);
        expect(decodeURIComponent(linksAfterSecond[0]?.href ?? "")).toContain(
            'fill="#a5d0f8"',
        );
    });

    it("syncs the favicon on init and updates when palette or theme changes", () => {
        stubMatchMedia(false);

        const initialLink = document.createElement("link");
        initialLink.rel = "icon";
        initialLink.type = "image/svg+xml";
        initialLink.href = "/favicon.svg";
        document.head.appendChild(initialLink);

        cleanup = initThemeFavicon();
        expect(decodeURIComponent(initialLink.href)).toContain(
            'fill="#469428"',
        );
        expect(decodeURIComponent(initialLink.href)).toContain(
            'stroke="#0a1008"',
        );

        setPalette("unburnt");
        expect(decodeURIComponent(initialLink.href)).toContain(
            'fill="#aa2704"',
        );
        expect(decodeURIComponent(initialLink.href)).toContain(
            'stroke="#ffffff"',
        );

        setTheme("dark");
        expect(decodeURIComponent(initialLink.href)).toContain(
            'fill="#76b68c"',
        );
        expect(decodeURIComponent(initialLink.href)).toContain(
            'stroke="#09140e"',
        );

        cleanup();
        cleanup = null;

        setPalette("unlit");
        expect(decodeURIComponent(initialLink.href)).toContain(
            'fill="#76b68c"',
        );
    });
});
