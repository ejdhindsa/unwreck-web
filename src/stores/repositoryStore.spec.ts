import { createPinia, setActivePinia } from "pinia";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { apiClient } from "../api/apiClient";
import type { RepositoryDossier } from "../api/repositoryTypes";
import { useRepositoryStore } from "./repositoryStore";

function createDossierFixture(
    overrides: Partial<RepositoryDossier> = {},
): RepositoryDossier {
    return {
        id: "repo-1",
        slug: "unwreck-api",
        name: "unwreck-api",
        fullName: "ejdhindsa/unwreck-api",
        description: "Backend service for unwreck.dev",
        url: "https://github.com/ejdhindsa/unwreck-api",
        homepageUrl: "https://unwreck.dev",
        defaultBranch: "main",
        primaryLanguage: "TypeScript",
        primaryLanguageColor: "#3178c6",
        topics: ["fastify", "typescript"],
        licenseSpdx: "GPL-3.0-or-later",
        starsCount: 12,
        forksCount: 1,
        openIssuesCount: 0,
        totalCommitCount: 84,
        mergedPrCount: 19,
        isArchived: false,
        isPinned: true,
        githubCreatedAt: "2026-12-01T00:00:00.000Z",
        githubUpdatedAt: "2026-12-30T00:00:00.000Z",
        pushedAt: "2026-12-30T00:00:00.000Z",
        syncedAt: "2026-12-30T00:05:00.000Z",
        readmeMarkdown: "# unwreck-api",
        pullRequests: [],
        commits: [],
        ...overrides,
    };
}

describe("useRepositoryStore", () => {
    beforeEach(() => {
        setActivePinia(createPinia());
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it("rejects empty slugs without calling the API", async () => {
        const getSpy = vi.spyOn(apiClient, "GET");
        const store = useRepositoryStore();

        await store.loadDossier("   ");

        expect(getSpy).not.toHaveBeenCalled();
        expect(store.dossier).toBeNull();
        expect(store.isLoading).toBe(false);
        expect(store.isNotFound).toBe(true);
        expect(store.errorMessage).toBeNull();
        expect(store.canRetry).toBe(false);
    });

    it("loads a dossier, caches by normalized and canonical slug, and bypasses cache when forced", async () => {
        const fixture = createDossierFixture({ slug: "unwreck-api" });
        const getSpy = vi.spyOn(apiClient, "GET").mockResolvedValue({
            data: fixture,
            error: undefined,
            response: new Response(null, { status: 200 }),
        } as Awaited<ReturnType<typeof apiClient.GET>>);

        const store = useRepositoryStore();

        await store.loadDossier("  Old-Slug ");
        expect(store.dossier).toEqual(fixture);
        expect(store.isLoading).toBe(false);
        expect(store.errorMessage).toBeNull();
        expect(getSpy).toHaveBeenCalledTimes(1);

        await store.loadDossier("old-slug");
        await store.loadDossier("UNWRECK-API");
        expect(getSpy).toHaveBeenCalledTimes(1);

        await store.loadDossier("unwreck-api", true);
        expect(getSpy).toHaveBeenCalledTimes(2);
    });

    it("marks 404 responses as not found, evicts stale cache entries, and resets on subsequent loads", async () => {
        const fixture = createDossierFixture({ slug: "ephemeral" });
        const getSpy = vi
            .spyOn(apiClient, "GET")
            .mockResolvedValueOnce({
                data: fixture,
                error: undefined,
                response: new Response(null, { status: 200 }),
            } as Awaited<ReturnType<typeof apiClient.GET>>)
            .mockResolvedValueOnce({
                data: undefined,
                error: {
                    type: "about:blank",
                    title: "Repository not found",
                    status: 404,
                    detail: 'No repository found for slug "ephemeral"',
                    code: "REPOSITORY_NOT_FOUND",
                },
                response: new Response(null, { status: 404 }),
            } as Awaited<ReturnType<typeof apiClient.GET>>)
            .mockResolvedValueOnce({
                data: undefined,
                error: {
                    type: "about:blank",
                    title: "Repository not found",
                    status: 404,
                    detail: 'No repository found for slug "ephemeral"',
                    code: "REPOSITORY_NOT_FOUND",
                },
                response: new Response(null, { status: 404 }),
            } as Awaited<ReturnType<typeof apiClient.GET>>)
            .mockResolvedValueOnce({
                data: createDossierFixture({ slug: "unwreck-api" }),
                error: undefined,
                response: new Response(null, { status: 200 }),
            } as Awaited<ReturnType<typeof apiClient.GET>>);

        const store = useRepositoryStore();

        await store.loadDossier("ephemeral");
        expect(store.dossier).toEqual(fixture);
        expect(store.isNotFound).toBe(false);

        await store.loadDossier("ephemeral", true);
        expect(store.dossier).toBeNull();
        expect(store.isNotFound).toBe(true);
        expect(store.errorMessage).toBeNull();
        expect(store.canRetry).toBe(false);
        expect(store.isLoading).toBe(false);

        await store.loadDossier("ephemeral");
        expect(getSpy).toHaveBeenCalledTimes(3);
        expect(store.dossier).toBeNull();
        expect(store.isNotFound).toBe(true);

        await store.loadDossier("unwreck-api");
        expect(store.isNotFound).toBe(false);
        expect(store.dossier?.slug).toBe("unwreck-api");
    });

    it("enables retry on 5xx responses and network failures", async () => {
        const getSpy = vi.spyOn(apiClient, "GET").mockResolvedValueOnce({
            data: undefined,
            error: undefined,
            response: new Response(null, { status: 503 }),
        } as Awaited<ReturnType<typeof apiClient.GET>>);

        const store = useRepositoryStore();
        await store.loadDossier("unwreck-api");

        expect(store.errorMessage).toBe("Could not load repository dossier.");
        expect(store.canRetry).toBe(true);

        getSpy.mockRejectedValueOnce(new TypeError("Failed to fetch"));
        await store.loadDossier("unwreck-api", true);

        expect(store.errorMessage).toBe("Could not reach unwreck-api.");
        expect(store.canRetry).toBe(true);
        expect(store.isLoading).toBe(false);
    });

    it("aborts an older in-flight request so a stale response cannot overwrite a newer slug", async () => {
        const firstFixture = createDossierFixture({ slug: "repo-a" });
        const secondFixture = createDossierFixture({ slug: "repo-b" });

        let resolveFirst:
            | ((value: Awaited<ReturnType<typeof apiClient.GET>>) => void)
            | undefined;
        let firstSignal: AbortSignal | undefined;

        vi.spyOn(apiClient, "GET")
            .mockImplementationOnce(((_path: unknown, init?: { signal?: AbortSignal }) => {
                firstSignal = init?.signal;
                return new Promise((resolve) => {
                    resolveFirst = resolve;
                });
            }) as unknown as typeof apiClient.GET)
            .mockResolvedValueOnce({
                data: secondFixture,
                error: undefined,
                response: new Response(null, { status: 200 }),
            } as Awaited<ReturnType<typeof apiClient.GET>>);

        const store = useRepositoryStore();

        const firstRequest = store.loadDossier("repo-a");
        const secondRequest = store.loadDossier("repo-b");

        expect(firstSignal?.aborted).toBe(true);

        await secondRequest;
        expect(store.dossier?.slug).toBe("repo-b");

        resolveFirst?.({
            data: firstFixture,
            error: undefined,
            response: new Response(null, { status: 200 }),
        } as Awaited<ReturnType<typeof apiClient.GET>>);
        await firstRequest;

        expect(store.dossier?.slug).toBe("repo-b");
        expect(store.isLoading).toBe(false);
    });

    it("resets isLoading immediately when abortDossierLoad is called during an in-flight request", async () => {
        let resolveFirst:
            | ((value: Awaited<ReturnType<typeof apiClient.GET>>) => void)
            | undefined;
        let rejectSecond: ((reason?: unknown) => void) | undefined;
        let firstSignal: AbortSignal | undefined;
        let secondSignal: AbortSignal | undefined;

        vi.spyOn(apiClient, "GET")
            .mockImplementationOnce(((_path: unknown, init?: { signal?: AbortSignal }) => {
                firstSignal = init?.signal;
                return new Promise((resolve) => {
                    resolveFirst = resolve;
                });
            }) as unknown as typeof apiClient.GET)
            .mockImplementationOnce(((_path: unknown, init?: { signal?: AbortSignal }) => {
                secondSignal = init?.signal;
                return new Promise((_resolve, reject) => {
                    rejectSecond = reject;
                });
            }) as unknown as typeof apiClient.GET);

        const store = useRepositoryStore();

        const firstRequest = store.loadDossier("repo-a");
        expect(store.isLoading).toBe(true);

        store.abortDossierLoad();
        expect(firstSignal?.aborted).toBe(true);
        expect(store.isLoading).toBe(false);

        resolveFirst?.({
            data: createDossierFixture({ slug: "repo-a" }),
            error: undefined,
            response: new Response(null, { status: 200 }),
        } as Awaited<ReturnType<typeof apiClient.GET>>);
        await firstRequest;

        expect(store.isLoading).toBe(false);
        expect(store.dossier).toBeNull();
        expect(store.errorMessage).toBeNull();

        const secondRequest = store.loadDossier("repo-b");
        expect(store.isLoading).toBe(true);

        store.abortDossierLoad();
        expect(secondSignal?.aborted).toBe(true);
        expect(store.isLoading).toBe(false);

        rejectSecond?.(new DOMException("Aborted", "AbortError"));
        await secondRequest;

        expect(store.isLoading).toBe(false);
        expect(store.dossier).toBeNull();
        expect(store.errorMessage).toBeNull();
    });
});
