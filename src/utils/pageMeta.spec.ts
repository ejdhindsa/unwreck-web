import { afterEach, describe, expect, it } from "vitest";
import {
    applyPageMeta,
    DEFAULT_DESCRIPTION,
    formatCanonicalUrl,
    formatDossierDescription,
    formatPageTitle,
    SITE_NAME,
    SITE_ORIGIN,
} from "./pageMeta";

function getDescriptionTags(): HTMLMetaElement[] {
    return Array.from(
        document.head.querySelectorAll<HTMLMetaElement>(
            'meta[name="description"]',
        ),
    );
}

function getCanonicalTags(): HTMLLinkElement[] {
    return Array.from(
        document.head.querySelectorAll<HTMLLinkElement>(
            'link[rel="canonical"]',
        ),
    );
}

describe("pageMeta", () => {
    afterEach(() => {
        document.title = "";
        for (const tag of getDescriptionTags()) {
            tag.remove();
        }
        for (const tag of getCanonicalTags()) {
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

    it("formats canonical URLs without query strings, hashes, or trailing slashes", () => {
        expect(formatCanonicalUrl("/")).toBe(`${SITE_ORIGIN}/`);
        expect(formatCanonicalUrl("")).toBe(`${SITE_ORIGIN}/`);
        expect(formatCanonicalUrl("///")).toBe(`${SITE_ORIGIN}/`);
        expect(formatCanonicalUrl("/?unknown=ghost.unwreck.dev")).toBe(
            `${SITE_ORIGIN}/`,
        );
        expect(
            formatCanonicalUrl("/projects?sort=commits&language=TypeScript"),
        ).toBe(`${SITE_ORIGIN}/projects`);
        expect(formatCanonicalUrl("/projects/?sort=commits#top")).toBe(
            `${SITE_ORIGIN}/projects`,
        );
        expect(
            formatCanonicalUrl("/projects/unwreck-api?lens=developer#readme"),
        ).toBe(`${SITE_ORIGIN}/projects/unwreck-api`);
        expect(formatCanonicalUrl("/projects/unwreck-api///")).toBe(
            `${SITE_ORIGIN}/projects/unwreck-api`,
        );
        expect(formatCanonicalUrl("projects/unwreck-api#hash?q=1")).toBe(
            `${SITE_ORIGIN}/projects/unwreck-api`,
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

    it("creates, updates, preserves, and removes the canonical link tag", () => {
        applyPageMeta({
            title: "Projects",
            description: "All public repositories.",
            canonicalPath: "/projects?sort=commits",
        });

        expect(getCanonicalTags()).toHaveLength(1);
        expect(getCanonicalTags()[0]?.getAttribute("href")).toBe(
            `${SITE_ORIGIN}/projects`,
        );

        applyPageMeta({
            title: "unwreck-api",
            description: "API repo",
            canonicalPath: "/projects/unwreck-api/?lens=developer",
        });

        expect(getCanonicalTags()).toHaveLength(1);
        expect(getCanonicalTags()[0]?.getAttribute("href")).toBe(
            `${SITE_ORIGIN}/projects/unwreck-api`,
        );

        applyPageMeta({
            title: "unwreck-api",
            description: "Updated description only",
        });

        expect(getCanonicalTags()).toHaveLength(1);
        expect(getCanonicalTags()[0]?.getAttribute("href")).toBe(
            `${SITE_ORIGIN}/projects/unwreck-api`,
        );

        applyPageMeta({
            title: "404 Not Found",
            description: "Missing",
            canonicalPath: null,
        });

        expect(getCanonicalTags()).toHaveLength(0);
    });
});
