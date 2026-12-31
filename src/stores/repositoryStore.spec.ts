import { createPinia, setActivePinia } from "pinia";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { apiClient } from "../api/apiClient";
import type { RepositoryDossier, RepositorySummary } from "../api/repositoryTypes";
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

function createSummaryFixture(
    overrides: Partial<RepositorySummary> = {},
): RepositorySummary {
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

    it("loads repositories once, reuses cached list on subsequent calls, and refreshes when forced", async () => {
        const initialList = [
            createSummaryFixture({ id: "repo-1", slug: "unwreck-api" }),
            createSummaryFixture({ id: "repo-2", slug: "unwreck-web", isArchived: true }),
        ];
        const refreshedList = [
            ...initialList,
            createSummaryFixture({ id: "repo-3", slug: "unwreck-core" }),
        ];

        const getSpy = vi
            .spyOn(apiClient, "GET")
            .mockResolvedValueOnce({
                data: { repositories: initialList },
                error: undefined,
                response: new Response(null, { status: 200 }),
            } as Awaited<ReturnType<typeof apiClient.GET>>)
            .mockResolvedValueOnce({
                data: { repositories: refreshedList },
                error: undefined,
                response: new Response(null, { status: 200 }),
            } as Awaited<ReturnType<typeof apiClient.GET>>);

        const store = useRepositoryStore();

        await store.loadRepositories();

        expect(getSpy).toHaveBeenCalledTimes(1);
        expect(getSpy).toHaveBeenCalledWith(
            "/api/repositories",
            expect.objectContaining({
                params: {
                    query: {
                        sort: "updated",
                        includeArchived: "true",
                    },
                },
                signal: expect.any(AbortSignal),
            }),
        );
        expect(store.repositories).toEqual(initialList);
        expect(store.hasLoadedList).toBe(true);
        expect(store.isListLoading).toBe(false);
        expect(store.listErrorMessage).toBeNull();
        expect(store.canRetryList).toBe(false);

        await store.loadRepositories();
        expect(getSpy).toHaveBeenCalledTimes(1);
        expect(store.isListLoading).toBe(false);

        await store.loadRepositories(true);
        expect(getSpy).toHaveBeenCalledTimes(2);
        expect(store.repositories).toEqual(refreshedList);
        expect(store.hasLoadedList).toBe(true);
        expect(store.isListLoading).toBe(false);
    });

    it("enables list retry on 5xx responses and network failures, then clears error state on recovery", async () => {
        const recoveredList = [createSummaryFixture({ slug: "unwreck-api" })];
        const getSpy = vi
            .spyOn(apiClient, "GET")
            .mockResolvedValueOnce({
                data: undefined,
                error: undefined,
                response: new Response(null, { status: 503 }),
            } as Awaited<ReturnType<typeof apiClient.GET>>)
            .mockRejectedValueOnce(new TypeError("Failed to fetch"))
            .mockResolvedValueOnce({
                data: { repositories: recoveredList },
                error: undefined,
                response: new Response(null, { status: 200 }),
            } as Awaited<ReturnType<typeof apiClient.GET>>);

        const store = useRepositoryStore();

        await store.loadRepositories();
        expect(store.listErrorMessage).toBe("Could not load repositories.");
        expect(store.canRetryList).toBe(true);
        expect(store.hasLoadedList).toBe(false);
        expect(store.isListLoading).toBe(false);

        await store.loadRepositories();
        expect(store.listErrorMessage).toBe("Could not reach unwreck-api.");
        expect(store.canRetryList).toBe(true);
        expect(store.hasLoadedList).toBe(false);
        expect(store.isListLoading).toBe(false);

        await store.loadRepositories();
        expect(getSpy).toHaveBeenCalledTimes(3);
        expect(store.repositories).toEqual(recoveredList);
        expect(store.hasLoadedList).toBe(true);
        expect(store.listErrorMessage).toBeNull();
        expect(store.canRetryList).toBe(false);
    });

    it("aborts an older in-flight list request so a stale response cannot overwrite a newer list", async () => {
        const staleList = [createSummaryFixture({ id: "stale", slug: "stale-repo" })];
        const freshList = [createSummaryFixture({ id: "fresh", slug: "fresh-repo" })];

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
                data: { repositories: freshList },
                error: undefined,
                response: new Response(null, { status: 200 }),
            } as Awaited<ReturnType<typeof apiClient.GET>>);

        const store = useRepositoryStore();

        const firstRequest = store.loadRepositories();
        const secondRequest = store.loadRepositories(true);

        expect(firstSignal?.aborted).toBe(true);

        await secondRequest;
        expect(store.repositories).toEqual(freshList);

        resolveFirst?.({
            data: { repositories: staleList },
            error: undefined,
            response: new Response(null, { status: 200 }),
        } as Awaited<ReturnType<typeof apiClient.GET>>);
        await firstRequest;

        expect(store.repositories).toEqual(freshList);
        expect(store.isListLoading).toBe(false);
        expect(store.listErrorMessage).toBeNull();
    });

    it("resets isListLoading immediately when abortRepositoriesLoad is called during an in-flight request", async () => {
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

        const firstRequest = store.loadRepositories();
        expect(store.isListLoading).toBe(true);

        store.abortRepositoriesLoad();
        expect(firstSignal?.aborted).toBe(true);
        expect(store.isListLoading).toBe(false);

        resolveFirst?.({
            data: { repositories: [createSummaryFixture({ slug: "repo-a" })] },
            error: undefined,
            response: new Response(null, { status: 200 }),
        } as Awaited<ReturnType<typeof apiClient.GET>>);
        await firstRequest;

        expect(store.isListLoading).toBe(false);
        expect(store.repositories).toEqual([]);
        expect(store.hasLoadedList).toBe(false);
        expect(store.listErrorMessage).toBeNull();

        const secondRequest = store.loadRepositories();
        expect(store.isListLoading).toBe(true);

        store.abortRepositoriesLoad();
        expect(secondSignal?.aborted).toBe(true);
        expect(store.isListLoading).toBe(false);

        rejectSecond?.(new DOMException("Aborted", "AbortError"));
        await secondRequest;

        expect(store.isListLoading).toBe(false);
        expect(store.repositories).toEqual([]);
        expect(store.hasLoadedList).toBe(false);
        expect(store.listErrorMessage).toBeNull();
        expect(store.canRetryList).toBe(false);
    });
});
