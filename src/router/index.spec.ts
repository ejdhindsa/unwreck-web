import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createMemoryHistory } from "vue-router";
import {
    DEFAULT_DESCRIPTION,
    NOT_FOUND_DESCRIPTION,
    NOT_FOUND_TITLE,
    SITE_NAME,
    SITE_ORIGIN,
} from "../utils/pageMeta";
import { createAppRouter } from "./index";

function getDescription(): string | null {
    return (
        document.head.querySelector<HTMLMetaElement>('meta[name="description"]')
            ?.content ?? null
    );
}

function getCanonical(): string | null {
    return (
        document.head
            .querySelector<HTMLLinkElement>('link[rel="canonical"]')
            ?.getAttribute("href") ?? null
    );
}

describe("router page metadata", () => {
    beforeEach(() => {
        vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    });

    afterEach(() => {
        vi.restoreAllMocks();
        document.title = "";
        for (const tag of document.head.querySelectorAll(
            'meta[name="description"], link[rel="canonical"]',
        )) {
            tag.remove();
        }
    });

    it("applies distinct titles, descriptions, and canonical links on every route", async () => {
        const router = createAppRouter(createMemoryHistory());

        await router.push("/?unknown=ghost.unwreck.dev");
        await router.isReady();
        expect(document.title).toBe(SITE_NAME);
        expect(getDescription()).toBe(DEFAULT_DESCRIPTION);
        expect(getCanonical()).toBe(`${SITE_ORIGIN}/`);

        await router.push("/projects?sort=commits&language=TypeScript");
        expect(document.title).toBe(`Projects | ${SITE_NAME}`);
        expect(getDescription()).toBe(
            "Browse Ekamjot Singh's public GitHub repositories by language, commit count, and recent activity.",
        );
        expect(getCanonical()).toBe(`${SITE_ORIGIN}/projects`);

        await router.push("/projects/unwreck-api?lens=developer#readme");
        expect(document.title).toBe(`Project | ${SITE_NAME}`);
        expect(getDescription()).toBe(
            "Repository README, merged pull requests, and recent commits on unwreck.dev.",
        );
        expect(getCanonical()).toBe(`${SITE_ORIGIN}/projects/unwreck-api`);

        await router.push("/nonexistent-path");
        expect(document.title).toBe(`${NOT_FOUND_TITLE} | ${SITE_NAME}`);
        expect(getDescription()).toBe(NOT_FOUND_DESCRIPTION);
        expect(getCanonical()).toBeNull();

        expect(
            document.head.querySelectorAll('meta[name="description"]'),
        ).toHaveLength(1);
    });

    it("does not overwrite metadata when a navigation is aborted", async () => {
        const router = createAppRouter(createMemoryHistory());

        await router.push("/projects");
        await router.isReady();
        expect(document.title).toBe(`Projects | ${SITE_NAME}`);
        expect(getCanonical()).toBe(`${SITE_ORIGIN}/projects`);

        router.beforeEach(() => false);
        await router.push("/");

        expect(document.title).toBe(`Projects | ${SITE_NAME}`);
        expect(getCanonical()).toBe(`${SITE_ORIGIN}/projects`);
    });
});
