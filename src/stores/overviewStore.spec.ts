import { createPinia, setActivePinia } from "pinia";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { apiClient } from "../api/apiClient";
import type { OverviewResponse } from "../api/overviewTypes";
import { useOverviewStore } from "./overviewStore";

function createOverviewFixture(
    overrides: Partial<OverviewResponse> = {},
): OverviewResponse {
    return {
        operatorCard: {
            name: "Ekamjot Singh",
            headline: "Full Stack Software Developer",
            summary:
                "unwreck.dev is my project hub where I host and showcase my projects.",
            websiteUrl: "https://ekamjot.me",
            githubUrl: "https://github.com/ejdhindsa",
        },
        pinnedRepositories: [
            {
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
            },
        ],
        ...overrides,
    };
}

describe("useOverviewStore", () => {
    beforeEach(() => {
        setActivePinia(createPinia());
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it("loads overview once, reuses cached payload, and refreshes when forced", async () => {
        const firstPayload = createOverviewFixture();
        const refreshedPayload = createOverviewFixture({
            pinnedRepositories: [],
        });

        const getSpy = vi
            .spyOn(apiClient, "GET")
            .mockResolvedValueOnce({
                data: firstPayload,
                error: undefined,
                response: new Response(null, { status: 200 }),
            } as Awaited<ReturnType<typeof apiClient.GET>>)
            .mockResolvedValueOnce({
                data: refreshedPayload,
                error: undefined,
                response: new Response(null, { status: 200 }),
            } as Awaited<ReturnType<typeof apiClient.GET>>);

        const store = useOverviewStore();

        await store.loadOverview();
        expect(getSpy).toHaveBeenCalledTimes(1);
        expect(getSpy).toHaveBeenCalledWith(
            "/api/overview",
            expect.objectContaining({
                signal: expect.any(AbortSignal),
            }),
        );
        expect(store.operatorCard).toEqual(firstPayload.operatorCard);
        expect(store.pinnedRepositories).toEqual(
            firstPayload.pinnedRepositories,
        );
        expect(store.hasLoaded).toBe(true);
        expect(store.isLoading).toBe(false);
        expect(store.errorMessage).toBeNull();
        expect(store.canRetry).toBe(false);

        await store.loadOverview();
        expect(getSpy).toHaveBeenCalledTimes(1);
        expect(store.isLoading).toBe(false);

        await store.loadOverview(true);
        expect(getSpy).toHaveBeenCalledTimes(2);
        expect(store.pinnedRepositories).toEqual([]);
        expect(store.hasLoaded).toBe(true);
        expect(store.isLoading).toBe(false);
    });

    it("enables retry on 5xx responses and network failures, then clears error state on recovery", async () => {
        const recovered = createOverviewFixture();
        const getSpy = vi
            .spyOn(apiClient, "GET")
            .mockResolvedValueOnce({
                data: undefined,
                error: undefined,
                response: new Response(null, { status: 503 }),
            } as Awaited<ReturnType<typeof apiClient.GET>>)
            .mockRejectedValueOnce(new TypeError("Failed to fetch"))
            .mockResolvedValueOnce({
                data: recovered,
                error: undefined,
                response: new Response(null, { status: 200 }),
            } as Awaited<ReturnType<typeof apiClient.GET>>);

        const store = useOverviewStore();

        await store.loadOverview();
        expect(store.errorMessage).toBe("Could not load overview.");
        expect(store.canRetry).toBe(true);
        expect(store.hasLoaded).toBe(false);
        expect(store.isLoading).toBe(false);

        await store.loadOverview();
        expect(store.errorMessage).toBe("Could not reach unwreck-api.");
        expect(store.canRetry).toBe(true);
        expect(store.hasLoaded).toBe(false);
        expect(store.isLoading).toBe(false);

        await store.loadOverview();
        expect(getSpy).toHaveBeenCalledTimes(3);
        expect(store.operatorCard).toEqual(recovered.operatorCard);
        expect(store.hasLoaded).toBe(true);
        expect(store.errorMessage).toBeNull();
        expect(store.canRetry).toBe(false);
    });

    it("aborts an older in-flight request so a stale payload cannot overwrite a newer load", async () => {
        const stalePayload = createOverviewFixture({
            operatorCard: {
                name: "Stale Name",
                headline: "Old",
                summary: "Old summary",
                websiteUrl: "https://ekamjot.me",
                githubUrl: "https://github.com/ejdhindsa",
            },
        });
        const freshPayload = createOverviewFixture();

        let resolveFirst:
            | ((value: Awaited<ReturnType<typeof apiClient.GET>>) => void)
            | undefined;
        let firstSignal: AbortSignal | undefined;

        vi.spyOn(apiClient, "GET")
            .mockImplementationOnce(
                ((_path: unknown, init?: { signal?: AbortSignal }) => {
                    firstSignal = init?.signal;
                    return new Promise((resolve) => {
                        resolveFirst = resolve;
                    });
                }) as unknown as typeof apiClient.GET,
            )
            .mockResolvedValueOnce({
                data: freshPayload,
                error: undefined,
                response: new Response(null, { status: 200 }),
            } as Awaited<ReturnType<typeof apiClient.GET>>);

        const store = useOverviewStore();

        const firstRequest = store.loadOverview();
        const secondRequest = store.loadOverview(true);

        expect(firstSignal?.aborted).toBe(true);

        await secondRequest;
        expect(store.operatorCard?.name).toBe("Ekamjot Singh");

        resolveFirst?.({
            data: stalePayload,
            error: undefined,
            response: new Response(null, { status: 200 }),
        } as Awaited<ReturnType<typeof apiClient.GET>>);
        await firstRequest;

        expect(store.operatorCard?.name).toBe("Ekamjot Singh");
        expect(store.isLoading).toBe(false);
        expect(store.errorMessage).toBeNull();
    });

    it("resets isLoading immediately when abortOverviewLoad is called during an in-flight request", async () => {
        let resolveFirst:
            | ((value: Awaited<ReturnType<typeof apiClient.GET>>) => void)
            | undefined;
        let rejectSecond: ((reason?: unknown) => void) | undefined;
        let firstSignal: AbortSignal | undefined;
        let secondSignal: AbortSignal | undefined;

        vi.spyOn(apiClient, "GET")
            .mockImplementationOnce(
                ((_path: unknown, init?: { signal?: AbortSignal }) => {
                    firstSignal = init?.signal;
                    return new Promise((resolve) => {
                        resolveFirst = resolve;
                    });
                }) as unknown as typeof apiClient.GET,
            )
            .mockImplementationOnce(
                ((_path: unknown, init?: { signal?: AbortSignal }) => {
                    secondSignal = init?.signal;
                    return new Promise((_resolve, reject) => {
                        rejectSecond = reject;
                    });
                }) as unknown as typeof apiClient.GET,
            );

        const store = useOverviewStore();

        const firstRequest = store.loadOverview();
        expect(store.isLoading).toBe(true);

        store.abortOverviewLoad();
        expect(firstSignal?.aborted).toBe(true);
        expect(store.isLoading).toBe(false);

        resolveFirst?.({
            data: createOverviewFixture(),
            error: undefined,
            response: new Response(null, { status: 200 }),
        } as Awaited<ReturnType<typeof apiClient.GET>>);
        await firstRequest;

        expect(store.operatorCard).toBeNull();
        expect(store.hasLoaded).toBe(false);
        expect(store.isLoading).toBe(false);
        expect(store.errorMessage).toBeNull();

        const secondRequest = store.loadOverview();
        expect(store.isLoading).toBe(true);

        store.abortOverviewLoad();
        expect(secondSignal?.aborted).toBe(true);
        expect(store.isLoading).toBe(false);

        rejectSecond?.(new DOMException("Aborted", "AbortError"));
        await secondRequest;

        expect(store.operatorCard).toBeNull();
        expect(store.hasLoaded).toBe(false);
        expect(store.isLoading).toBe(false);
        expect(store.errorMessage).toBeNull();
        expect(store.canRetry).toBe(false);
    });
});
