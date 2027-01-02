import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createMemoryHistory } from "vue-router";
import {
    DEFAULT_DESCRIPTION,
    NOT_FOUND_DESCRIPTION,
    NOT_FOUND_TITLE,
    SITE_NAME,
} from "../utils/pageMeta";
import { createAppRouter } from "./index";

function getDescription(): string | null {
    return (
        document.head.querySelector<HTMLMetaElement>('meta[name="description"]')
            ?.content ?? null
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
            'meta[name="description"]',
        )) {
            tag.remove();
        }
    });

    it("applies distinct titles and descriptions on every route", async () => {
        const router = createAppRouter(createMemoryHistory());

        await router.push("/");
        await router.isReady();
        expect(document.title).toBe(SITE_NAME);
        expect(getDescription()).toBe(DEFAULT_DESCRIPTION);

        await router.push("/projects");
        expect(document.title).toBe(`Projects | ${SITE_NAME}`);
        expect(getDescription()).toBe(
            "Browse Ekamjot Singh's public GitHub repositories by language, commit count, and recent activity.",
        );

        await router.push("/projects/unwreck-api");
        expect(document.title).toBe(`Project | ${SITE_NAME}`);
        expect(getDescription()).toBe(
            "Repository README, merged pull requests, and recent commits on unwreck.dev.",
        );

        await router.push("/nonexistent-path");
        expect(document.title).toBe(`${NOT_FOUND_TITLE} | ${SITE_NAME}`);
        expect(getDescription()).toBe(NOT_FOUND_DESCRIPTION);

        expect(
            document.head.querySelectorAll('meta[name="description"]'),
        ).toHaveLength(1);
    });

    it("does not overwrite metadata when a navigation is aborted", async () => {
        const router = createAppRouter(createMemoryHistory());

        await router.push("/projects");
        await router.isReady();
        expect(document.title).toBe(`Projects | ${SITE_NAME}`);

        router.beforeEach(() => false);
        await router.push("/");

        expect(document.title).toBe(`Projects | ${SITE_NAME}`);
    });
});
