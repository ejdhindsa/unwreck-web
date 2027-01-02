import { afterEach, describe, expect, it } from "vitest";
import {
    applyPageMeta,
    DEFAULT_DESCRIPTION,
    formatDossierDescription,
    formatPageTitle,
    SITE_NAME,
} from "./pageMeta";

function getDescriptionTags(): HTMLMetaElement[] {
    return Array.from(
        document.head.querySelectorAll<HTMLMetaElement>(
            'meta[name="description"]',
        ),
    );
}

describe("pageMeta", () => {
    afterEach(() => {
        document.title = "";
        for (const tag of getDescriptionTags()) {
            tag.remove();
        }
    });

    it("formats page titles cleanly for home and subpages", () => {
        expect(formatPageTitle()).toBe(SITE_NAME);
        expect(formatPageTitle("")).toBe(SITE_NAME);
        expect(formatPageTitle("   ")).toBe(SITE_NAME);
        expect(formatPageTitle(SITE_NAME)).toBe(SITE_NAME);
        expect(formatPageTitle("  Projects  ")).toBe(`Projects | ${SITE_NAME}`);
    });

    it("formats dossier descriptions with whitespace cleanup and fallback copy", () => {
        expect(
            formatDossierDescription(
                "unwreck-api",
                "  Backend\n  service  for unwreck.dev  ",
            ),
        ).toBe("Backend service for unwreck.dev");

        expect(formatDossierDescription("unwreck-api", null)).toBe(
            "README, merged pull requests, and recent commits for unwreck-api on unwreck.dev.",
        );
        expect(formatDossierDescription("unwreck-api", "   ")).toBe(
            "README, merged pull requests, and recent commits for unwreck-api on unwreck.dev.",
        );
    });

    it("creates and updates a single meta description tag in place", () => {
        applyPageMeta({
            title: "Projects",
            description: "All public repositories.",
        });

        expect(document.title).toBe("Projects | unwreck.dev");
        expect(getDescriptionTags()).toHaveLength(1);
        expect(getDescriptionTags()[0]?.content).toBe(
            "All public repositories.",
        );

        applyPageMeta({ title: null, description: "   " });

        expect(document.title).toBe("unwreck.dev");
        expect(getDescriptionTags()).toHaveLength(1);
        expect(getDescriptionTags()[0]?.content).toBe(DEFAULT_DESCRIPTION);
    });
});
