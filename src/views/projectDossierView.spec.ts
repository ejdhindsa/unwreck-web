import { createPinia } from "pinia";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createApp, h, nextTick } from "vue";
import { createMemoryHistory, createRouter, RouterView } from "vue-router";
import { apiClient } from "../api/apiClient";
import type { RepositoryDossier } from "../api/repositoryTypes";
import { Routes } from "../router/routes";
import {
    applyPageMeta,
    NOT_FOUND_DESCRIPTION,
    NOT_FOUND_TITLE,
    SITE_ORIGIN,
} from "../utils/pageMeta";
import projectDossierView from "./projectDossierView.vue";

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
        mergedPrCount: 12,
        isArchived: false,
        isPinned: true,
        githubCreatedAt: "2026-12-01T00:00:00.000Z",
        githubUpdatedAt: "2026-12-30T00:00:00.000Z",
        pushedAt: "2026-12-30T00:00:00.000Z",
        syncedAt: "2026-12-30T00:05:00.000Z",
        readmeMarkdown: "# unwreck-api\n\nHello from README.",
        pullRequests: Array.from({ length: 12 }, (_, index) => ({
            id: `pr-${index + 1}`,
            number: index + 1,
            title: `Ship feature ${index + 1}`,
            body: null,
            url: `https://github.com/ejdhindsa/unwreck-api/pull/${index + 1}`,
            authorLogin: "ejdhindsa",
            mergedAt: "2026-12-29T12:00:00.000Z",
            mergeCommitSha: "abcdef1234567890",
            additions: (index + 1) * 10,
            deletions: index + 1,
            changedFiles: 2,
        })),
        commits: Array.from({ length: 7 }, (_, index) => ({
            sha: `${index + 1}234567890abcdef`,
            messageHeadline: `Commit headline ${index + 1}`,
            messageBody: null,
            url: `https://github.com/ejdhindsa/unwreck-api/commit/${index + 1}234567890abcdef`,
            authorName: "Ekamjot Singh",
            authorLogin: "ejdhindsa",
            additions: 15,
            deletions: 4,
            committedAt: "2026-12-30T10:00:00.000Z",
        })),
        ...overrides,
    };
}

async function mountDossierAt(path: string) {
    const router = createRouter({
        history: createMemoryHistory(),
        routes: [
            {
                path: "/",
                name: Routes.Home,
                component: { render: () => null },
            },
            {
                path: "/projects/:repo",
                name: Routes.ProjectDossier,
                component: projectDossierView,
                meta: {
                    title: "Project",
                    description:
                        "Repository README, merged pull requests, and recent commits on unwreck.dev.",
                },
            },
        ],
    });

    router.afterEach((to, _from, failure) => {
        if (failure) {
            return;
        }
        applyPageMeta({
            title: to.meta.title,
            description: to.meta.description,
            canonicalPath: to.path,
        });
    });

    await router.push(path);
    await router.isReady();

    const host = document.createElement("div");
    document.body.appendChild(host);

    const app = createApp({
        render: () => h(RouterView),
    });
    app.use(createPinia());
    app.use(router);
    app.mount(host);

    return {
        host,
        router,
        unmount() {
            app.unmount();
            host.remove();
        },
    };
}

describe("projectDossierView", () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.restoreAllMocks();
        vi.useRealTimers();
        document.body.innerHTML = "";
        document.title = "";
        for (const tag of document.head.querySelectorAll(
            'meta[name="description"], link[rel="canonical"]',
        )) {
            tag.remove();
        }
    });

    it("delays showing the skeleton for 150ms and renders README, at most 10 PRs, and at most 5 commits", async () => {
        let resolveRequest:
            | ((value: Awaited<ReturnType<typeof apiClient.GET>>) => void)
            | undefined;

        vi.spyOn(apiClient, "GET").mockImplementationOnce(
            () =>
                new Promise((resolve) => {
                    resolveRequest = resolve;
                }) as ReturnType<typeof apiClient.GET>,
        );

        const mounted = await mountDossierAt("/projects/unwreck-api");
        await nextTick();

        expect(
            mounted.host.querySelector('[aria-label="Loading repository dossier"]'),
        ).toBeNull();

        vi.advanceTimersByTime(149);
        await nextTick();
        expect(
            mounted.host.querySelector('[aria-label="Loading repository dossier"]'),
        ).toBeNull();

        vi.advanceTimersByTime(1);
        await nextTick();
        expect(
            mounted.host.querySelector('[aria-label="Loading repository dossier"]'),
        ).not.toBeNull();

        resolveRequest?.({
            data: createDossierFixture(),
            error: undefined,
            response: new Response(null, { status: 200 }),
        } as Awaited<ReturnType<typeof apiClient.GET>>);
        await Promise.resolve();
        await Promise.resolve();
        await nextTick();

        expect(
            mounted.host.querySelector('[aria-label="Loading repository dossier"]'),
        ).toBeNull();
        expect(mounted.host.querySelector(".archivedBanner")).toBeNull();
        expect(mounted.host.textContent).toContain("Hello from README.");
        expect(mounted.host.querySelectorAll(".prItem")).toHaveLength(10);
        expect(mounted.host.querySelectorAll(".commitItem")).toHaveLength(5);
        expect(mounted.host.textContent).toContain("+10");
        expect(mounted.host.textContent).toContain("-1");
        expect(mounted.host.textContent).not.toContain("Explain PR");

        mounted.unmount();
    });

    it("supports retrying transient failures and renders notFoundView on 404 responses", async () => {
        const getSpy = vi
            .spyOn(apiClient, "GET")
            .mockResolvedValueOnce({
                data: undefined,
                error: undefined,
                response: new Response(null, { status: 503 }),
            } as Awaited<ReturnType<typeof apiClient.GET>>)
            .mockResolvedValueOnce({
                data: createDossierFixture({ name: "recovered-repo" }),
                error: undefined,
                response: new Response(null, { status: 200 }),
            } as Awaited<ReturnType<typeof apiClient.GET>>)
            .mockResolvedValueOnce({
                data: undefined,
                error: {
                    type: "about:blank",
                    title: "Repository not found",
                    status: 404,
                    detail: 'No repository found for slug "ghost"',
                    code: "REPOSITORY_NOT_FOUND",
                },
                response: new Response(null, { status: 404 }),
            } as Awaited<ReturnType<typeof apiClient.GET>>);

        const mounted = await mountDossierAt("/projects/unwreck-api");
        await Promise.resolve();
        await Promise.resolve();
        await nextTick();

        const retryButton =
            mounted.host.querySelector<HTMLButtonElement>(".retryButton");
        expect(retryButton).not.toBeNull();

        retryButton?.click();
        await Promise.resolve();
        await Promise.resolve();
        await nextTick();

        expect(getSpy).toHaveBeenCalledTimes(2);
        expect(mounted.host.textContent).toContain("recovered-repo");

        await mounted.router.push("/projects/ghost");
        await Promise.resolve();
        await Promise.resolve();
        await nextTick();

        expect(mounted.host.querySelector(".notFoundView")).not.toBeNull();
        expect(mounted.host.querySelector(".errorPanel")).toBeNull();
        expect(mounted.host.querySelector(".retryButton")).toBeNull();
        expect(mounted.router.currentRoute.value.fullPath).toBe(
            "/projects/ghost",
        );

        mounted.unmount();
    });

    it("clears the skeleton timer and aborts in-flight requests on unmount", async () => {
        let signal: AbortSignal | undefined;

        vi.spyOn(apiClient, "GET").mockImplementationOnce(((_path: unknown, init?: { signal?: AbortSignal }) => {
            signal = init?.signal;
            return new Promise(() => {});
        }) as unknown as typeof apiClient.GET);

        const mounted = await mountDossierAt("/projects/unwreck-api");
        await nextTick();

        expect(vi.getTimerCount()).toBe(1);

        mounted.unmount();

        expect(signal?.aborted).toBe(true);
        expect(vi.getTimerCount()).toBe(0);
    });

    it("resets the 150ms skeleton timer when switching routes mid-load", async () => {
        vi.spyOn(apiClient, "GET").mockImplementation(
            () => new Promise(() => {}) as ReturnType<typeof apiClient.GET>,
        );

        const mounted = await mountDossierAt("/projects/repo-a");
        await nextTick();

        vi.advanceTimersByTime(120);
        await nextTick();
        expect(
            mounted.host.querySelector('[aria-label="Loading repository dossier"]'),
        ).toBeNull();

        await mounted.router.push("/projects/repo-b");
        await nextTick();

        vi.advanceTimersByTime(149);
        await nextTick();
        expect(
            mounted.host.querySelector('[aria-label="Loading repository dossier"]'),
        ).toBeNull();

        vi.advanceTimersByTime(1);
        await nextTick();
        expect(
            mounted.host.querySelector('[aria-label="Loading repository dossier"]'),
        ).not.toBeNull();

        await mounted.router.push("/projects/repo-c");
        await nextTick();

        expect(
            mounted.host.querySelector('[aria-label="Loading repository dossier"]'),
        ).toBeNull();

        vi.advanceTimersByTime(149);
        await nextTick();
        expect(
            mounted.host.querySelector('[aria-label="Loading repository dossier"]'),
        ).toBeNull();

        vi.advanceTimersByTime(1);
        await nextTick();
        expect(
            mounted.host.querySelector('[aria-label="Loading repository dossier"]'),
        ).not.toBeNull();

        mounted.unmount();
    });

    it("omits unsafe header links and renders unsafe PR and commit URLs as plain text", async () => {
        const fixture = createDossierFixture({
            url: "javascript:alert(1)",
            homepageUrl: "data:text/html,<script>alert(1)</script>",
            pullRequests: [
                {
                    id: "pr-unsafe",
                    number: 99,
                    title: "Unsafe PR link",
                    body: null,
                    url: "javascript:alert('pr')",
                    authorLogin: "ejdhindsa",
                    mergedAt: "2026-12-29T12:00:00.000Z",
                    mergeCommitSha: "abcdef1234567890",
                    additions: 5,
                    deletions: 2,
                    changedFiles: 1,
                },
            ],
            commits: [
                {
                    sha: "9876543210abcdef",
                    messageHeadline: "Unsafe commit link",
                    messageBody: null,
                    url: "vbscript:msgbox(1)",
                    authorName: "Ekamjot Singh",
                    authorLogin: "ejdhindsa",
                    additions: 3,
                    deletions: 1,
                    committedAt: "2026-12-30T10:00:00.000Z",
                },
            ],
        });

        vi.spyOn(apiClient, "GET").mockResolvedValueOnce({
            data: fixture,
            error: undefined,
            response: new Response(null, { status: 200 }),
        } as Awaited<ReturnType<typeof apiClient.GET>>);

        const mounted = await mountDossierAt("/projects/unwreck-api");
        await Promise.resolve();
        await Promise.resolve();
        await nextTick();

        expect(mounted.host.querySelectorAll(".headerLink")).toHaveLength(0);
        expect(mounted.host.querySelector(".prTitleLink")).toBeNull();
        expect(mounted.host.querySelector(".prTitleText")?.textContent).toContain(
            "Unsafe PR link",
        );
        expect(mounted.host.querySelector(".commitTitleLink")).toBeNull();
        expect(
            mounted.host.querySelector(".commitTitleText")?.textContent,
        ).toContain("Unsafe commit link");

        mounted.unmount();
    });

    it("switches mobile tabs between README/Overview, PRs, and Commits and renders metadata fallback when README is absent", async () => {
        vi.spyOn(apiClient, "GET")
            .mockResolvedValueOnce({
                data: createDossierFixture({ id: "repo-with-readme" }),
                error: undefined,
                response: new Response(null, { status: 200 }),
            } as Awaited<ReturnType<typeof apiClient.GET>>)
            .mockResolvedValueOnce({
                data: createDossierFixture({
                    id: "repo-no-readme",
                    slug: "no-readme",
                    description: null,
                    readmeMarkdown: null,
                }),
                error: undefined,
                response: new Response(null, { status: 200 }),
            } as Awaited<ReturnType<typeof apiClient.GET>>);

        const mounted = await mountDossierAt("/projects/unwreck-api");
        await Promise.resolve();
        await Promise.resolve();
        await nextTick();

        const tabs = Array.from(
            mounted.host.querySelectorAll<HTMLButtonElement>(".mobileTab"),
        );
        expect(tabs).toHaveLength(3);
        expect(tabs[0]?.textContent).toContain("README");
        expect(tabs[0]?.getAttribute("aria-pressed")).toBe("true");
        expect(
            mounted.host
                .querySelector(".readmeSection")
                ?.classList.contains("mobileHidden"),
        ).toBe(false);

        tabs[1]?.click();
        await nextTick();

        expect(tabs[1]?.getAttribute("aria-pressed")).toBe("true");
        expect(
            mounted.host
                .querySelector(".readmeSection")
                ?.classList.contains("mobileHidden"),
        ).toBe(true);

        await mounted.router.push("/projects/no-readme");
        await Promise.resolve();
        await Promise.resolve();
        await nextTick();

        const tabsWithoutReadme = Array.from(
            mounted.host.querySelectorAll<HTMLButtonElement>(".mobileTab"),
        );
        expect(tabsWithoutReadme).toHaveLength(3);
        expect(tabsWithoutReadme[0]?.textContent).toContain("Overview");
        expect(tabsWithoutReadme[0]?.getAttribute("aria-pressed")).toBe("true");
        expect(mounted.host.querySelector(".readmeSection")).toBeNull();

        const metadataFallback = mounted.host.querySelector(".metadataSection");
        expect(metadataFallback).not.toBeNull();
        expect(metadataFallback?.classList.contains("mobileHidden")).toBe(
            false,
        );
        expect(metadataFallback?.textContent).toContain(
            "This repository has no README on GitHub.",
        );
        expect(metadataFallback?.textContent).toContain(
            "No description provided.",
        );
        expect(metadataFallback?.textContent).toContain("GPL-3.0-or-later");

        mounted.unmount();
    });

    it("shows the ARCHIVED banner only for archived repositories", async () => {
        vi.spyOn(apiClient, "GET")
            .mockResolvedValueOnce({
                data: createDossierFixture({
                    id: "repo-archived",
                    slug: "ejdhindsa.github.io",
                    name: "ejdhindsa.github.io",
                    isArchived: true,
                }),
                error: undefined,
                response: new Response(null, { status: 200 }),
            } as Awaited<ReturnType<typeof apiClient.GET>>)
            .mockResolvedValueOnce({
                data: createDossierFixture({
                    id: "repo-active",
                    slug: "unwreck-api",
                    isArchived: false,
                }),
                error: undefined,
                response: new Response(null, { status: 200 }),
            } as Awaited<ReturnType<typeof apiClient.GET>>);

        const mounted = await mountDossierAt("/projects/ejdhindsa.github.io");
        await Promise.resolve();
        await Promise.resolve();
        await nextTick();

        const banner = mounted.host.querySelector(".archivedBanner");
        expect(banner).not.toBeNull();
        expect(banner?.getAttribute("role")).toBe("status");
        expect(banner?.textContent).toContain("ARCHIVED");

        await mounted.router.push("/projects/unwreck-api");
        await Promise.resolve();
        await Promise.resolve();
        await nextTick();

        expect(mounted.host.querySelector(".archivedBanner")).toBeNull();

        mounted.unmount();
    });

    it("replaces the URL with the canonical slug on rename redirects without re-fetching", async () => {
        vi.useRealTimers();

        const getSpy = vi.spyOn(apiClient, "GET").mockResolvedValueOnce({
            data: createDossierFixture({
                id: "repo-renamed",
                slug: "new-slug",
                name: "new-slug",
            }),
            error: undefined,
            response: new Response(null, { status: 200 }),
        } as Awaited<ReturnType<typeof apiClient.GET>>);

        const mounted = await mountDossierAt(
            "/projects/old-slug?lens=developer#overview",
        );

        await vi.waitFor(() => {
            expect(mounted.router.currentRoute.value.fullPath).toBe(
                "/projects/new-slug?lens=developer#overview",
            );
        });
        await nextTick();

        expect(getSpy).toHaveBeenCalledTimes(1);
        expect(mounted.host.textContent).toContain("new-slug");
        expect(document.title).toBe("new-slug | unwreck.dev");
        expect(
            document.head.querySelector<HTMLMetaElement>(
                'meta[name="description"]',
            )?.content,
        ).toBe("Backend service for unwreck.dev");
        expect(
            document.head
                .querySelector<HTMLLinkElement>('link[rel="canonical"]')
                ?.getAttribute("href"),
        ).toBe(`${SITE_ORIGIN}/projects/new-slug`);

        mounted.unmount();
    });

    it("updates document title, description, and canonical link for loaded dossiers, missing descriptions, and 404s", async () => {
        vi.spyOn(apiClient, "GET")
            .mockResolvedValueOnce({
                data: createDossierFixture({
                    id: "repo-described",
                    slug: "unwreck-api",
                    name: "unwreck-api",
                    description: "Fastify API powering unwreck.dev",
                }),
                error: undefined,
                response: new Response(null, { status: 200 }),
            } as Awaited<ReturnType<typeof apiClient.GET>>)
            .mockResolvedValueOnce({
                data: createDossierFixture({
                    id: "repo-no-desc",
                    slug: "minimal-repo",
                    name: "minimal-repo",
                    description: null,
                }),
                error: undefined,
                response: new Response(null, { status: 200 }),
            } as Awaited<ReturnType<typeof apiClient.GET>>)
            .mockResolvedValueOnce({
                data: undefined,
                error: undefined,
                response: new Response(null, { status: 404 }),
            } as Awaited<ReturnType<typeof apiClient.GET>>);

        const mounted = await mountDossierAt("/projects/unwreck-api");
        await Promise.resolve();
        await Promise.resolve();
        await nextTick();

        expect(document.title).toBe("unwreck-api | unwreck.dev");
        expect(
            document.head.querySelector<HTMLMetaElement>(
                'meta[name="description"]',
            )?.content,
        ).toBe("Fastify API powering unwreck.dev");
        expect(
            document.head
                .querySelector<HTMLLinkElement>('link[rel="canonical"]')
                ?.getAttribute("href"),
        ).toBe(`${SITE_ORIGIN}/projects/unwreck-api`);

        await mounted.router.push("/projects/minimal-repo?lens=recruiter");
        await Promise.resolve();
        await Promise.resolve();
        await nextTick();

        expect(document.title).toBe("minimal-repo | unwreck.dev");
        expect(
            document.head.querySelector<HTMLMetaElement>(
                'meta[name="description"]',
            )?.content,
        ).toBe(
            "README, merged pull requests, and recent commits for minimal-repo on unwreck.dev.",
        );
        expect(
            document.head
                .querySelector<HTMLLinkElement>('link[rel="canonical"]')
                ?.getAttribute("href"),
        ).toBe(`${SITE_ORIGIN}/projects/minimal-repo`);

        await mounted.router.push("/projects/missing-repo");
        await Promise.resolve();
        await Promise.resolve();
        await nextTick();

        expect(document.title).toBe(`${NOT_FOUND_TITLE} | unwreck.dev`);
        expect(
            document.head.querySelector<HTMLMetaElement>(
                'meta[name="description"]',
            )?.content,
        ).toBe(NOT_FOUND_DESCRIPTION);
        expect(
            document.head.querySelector('link[rel="canonical"]'),
        ).toBeNull();

        mounted.unmount();
    });
});
