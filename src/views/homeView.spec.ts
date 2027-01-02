import { createPinia } from "pinia";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, h, nextTick } from "vue";
import { createMemoryHistory, createRouter, RouterView } from "vue-router";
import { apiClient } from "../api/apiClient";
import type { OverviewResponse } from "../api/overviewTypes";
import type { RepositorySummary } from "../api/repositoryTypes";
import { Routes } from "../router/routes";
import homeView from "./homeView.vue";

function createRepo(
    overrides: Partial<RepositorySummary> = {},
): RepositorySummary {
    return {
        id: "repo-1",
        slug: "unwreck-api",
        name: "unwreck-api",
        fullName: "ejdhindsa/unwreck-api",
        description: "Backend service for unwreck.dev",
        url: "https://github.com/ejdhindsa/unwreck-api",
        homepageUrl: null,
        defaultBranch: "main",
        primaryLanguage: "TypeScript",
        primaryLanguageColor: "#3178c6",
        topics: [
            "unwreck-pin",
            "fastify",
            "typescript",
            "drizzle",
            "postgres",
            "extra-topic",
        ],
        licenseSpdx: "GPL-3.0-or-later",
        starsCount: 12,
        forksCount: 1,
        openIssuesCount: 0,
        totalCommitCount: 84,
        mergedPrCount: 12,
        isArchived: false,
        isPinned: false,
        githubCreatedAt: "2026-12-01T00:00:00.000Z",
        githubUpdatedAt: "2026-12-30T00:00:00.000Z",
        pushedAt: "2026-12-30T00:00:00.000Z",
        syncedAt: "2026-12-30T00:05:00.000Z",
        ...overrides,
    };
}

function createOverview(
    overrides: Partial<OverviewResponse> = {},
): OverviewResponse {
    return {
        operatorCard: {
            name: "Ekamjot Singh",
            headline: "Full Stack Software Developer",
            summary:
                "unwreck.dev is my project hub where I host and showcase all my projects.",
            websiteUrl: "https://ekamjot.me",
            githubUrl: "https://github.com/ejdhindsa",
        },
        pinnedRepositories: [
            createRepo({
                id: "pin-1",
                slug: "unwreck-api",
                name: "unwreck-api",
                isPinned: true,
            }),
            createRepo({
                id: "pin-2",
                slug: "unwreck-web",
                name: "unwreck-web",
                primaryLanguage: "Vue",
                primaryLanguageColor: "#41b883",
                isPinned: true,
            }),
        ],
        ...overrides,
    };
}

async function mountHome() {
    const router = createRouter({
        history: createMemoryHistory(),
        routes: [
            {
                path: "/",
                name: Routes.Home,
                component: homeView,
            },
            {
                path: "/projects",
                name: Routes.Projects,
                component: { render: () => null },
            },
            {
                path: "/projects/:repo",
                name: Routes.ProjectDossier,
                component: { render: () => null },
            },
        ],
    });

    await router.push("/");
    await router.isReady();

    const host = document.createElement("div");
    document.body.appendChild(host);

    const app = createApp({ render: () => h(RouterView) });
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

function mockHomeApi(
    overviewResponse: Awaited<ReturnType<typeof apiClient.GET>>,
    repositoriesResponse: Awaited<ReturnType<typeof apiClient.GET>>,
) {
    return vi.spyOn(apiClient, "GET").mockImplementation(((path: string) => {
        if (path === "/api/overview") {
            return Promise.resolve(overviewResponse);
        }
        return Promise.resolve(repositoriesResponse);
    }) as unknown as typeof apiClient.GET);
}

describe("homeView", () => {
    afterEach(() => {
        vi.restoreAllMocks();
        document.body.innerHTML = "";
    });

    it("renders operator card links with rel=me, pinned shelf, and 5 most recently pushed non-archived repos including pinned ones", async () => {
        const repos: RepositorySummary[] = [
            createRepo({
                id: "pin-1",
                slug: "unwreck-api",
                name: "unwreck-api",
                isPinned: true,
            }),
            createRepo({
                id: "arch-1",
                slug: "archived-repo",
                name: "archived-repo",
                isArchived: true,
            }),
            createRepo({ id: "r-2", slug: "repo-two", name: "repo-two" }),
            createRepo({ id: "r-3", slug: "repo-three", name: "repo-three" }),
            createRepo({ id: "r-4", slug: "repo-four", name: "repo-four" }),
            createRepo({ id: "r-5", slug: "repo-five", name: "repo-five" }),
            createRepo({ id: "r-6", slug: "repo-six", name: "repo-six" }),
        ];

        mockHomeApi(
            {
                data: createOverview(),
                error: undefined,
                response: new Response(null, { status: 200 }),
            } as Awaited<ReturnType<typeof apiClient.GET>>,
            {
                data: { repositories: repos },
                error: undefined,
                response: new Response(null, { status: 200 }),
            } as Awaited<ReturnType<typeof apiClient.GET>>,
        );

        const mounted = await mountHome();

        await vi.waitFor(() => {
            expect(mounted.host.querySelector(".operatorName")?.textContent).toBe(
                "Ekamjot Singh",
            );
            expect(
                mounted.host.querySelectorAll(".recentRow"),
            ).toHaveLength(5);
        });

        const operatorLinks = Array.from(
            mounted.host.querySelectorAll<HTMLAnchorElement>(".operatorLink"),
        );
        expect(operatorLinks.map((a) => a.textContent?.trim())).toEqual([
            "Portfolio",
            "GitHub",
        ]);
        expect(operatorLinks.map((a) => a.getAttribute("href"))).toEqual([
            "https://ekamjot.me/",
            "https://github.com/ejdhindsa",
        ]);
        expect(operatorLinks.map((a) => a.getAttribute("rel"))).toEqual([
            "noopener noreferrer me",
            "noopener noreferrer me",
        ]);

        const pinnedLinks = Array.from(
            mounted.host.querySelectorAll<HTMLAnchorElement>(".pinnedLink"),
        ).map((a) => a.getAttribute("href"));
        expect(pinnedLinks).toEqual([
            "/projects/unwreck-api",
            "/projects/unwreck-web",
        ]);

        const firstPinnedTopics = Array.from(
            mounted.host.querySelectorAll(".pinnedItem:first-child .topicChip"),
        ).map((el) => el.textContent?.trim());
        expect(firstPinnedTopics).toEqual([
            "fastify",
            "typescript",
            "drizzle",
            "postgres",
        ]);

        const recentLinks = Array.from(
            mounted.host.querySelectorAll<HTMLAnchorElement>(".recentRow"),
        ).map((a) => a.getAttribute("href"));
        expect(recentLinks).toEqual([
            "/projects/unwreck-api",
            "/projects/repo-two",
            "/projects/repo-three",
            "/projects/repo-four",
            "/projects/repo-five",
        ]);
        expect(mounted.host.querySelectorAll(".recentRow .topicChip")).toHaveLength(
            0,
        );

        expect(
            mounted.host
                .querySelector<HTMLAnchorElement>(".viewAllLink")
                ?.getAttribute("href"),
        ).toBe("/projects");

        mounted.unmount();
    });

    it("hides the pinned shelf and collapses to a single column when zero repos are pinned", async () => {
        mockHomeApi(
            {
                data: createOverview({ pinnedRepositories: [] }),
                error: undefined,
                response: new Response(null, { status: 200 }),
            } as Awaited<ReturnType<typeof apiClient.GET>>,
            {
                data: {
                    repositories: [createRepo({ id: "r-1", slug: "alpha", name: "alpha" })],
                },
                error: undefined,
                response: new Response(null, { status: 200 }),
            } as Awaited<ReturnType<typeof apiClient.GET>>,
        );

        const mounted = await mountHome();

        await vi.waitFor(() => {
            expect(mounted.host.querySelector(".operatorName")).not.toBeNull();
            expect(mounted.host.querySelectorAll(".recentRow")).toHaveLength(1);
        });

        expect(mounted.host.querySelector(".pinnedSection")).toBeNull();
        expect(
            mounted.host
                .querySelector(".reposGrid")
                ?.classList.contains("singleColumn"),
        ).toBe(true);

        mounted.unmount();
    });

    it("keeps sections independent when one endpoint fails and supports per-section retry", async () => {
        let overviewAttempts = 0;

        vi.spyOn(apiClient, "GET").mockImplementation(((path: string) => {
            if (path === "/api/overview") {
                overviewAttempts += 1;
                if (overviewAttempts === 1) {
                    return Promise.resolve({
                        data: undefined,
                        error: undefined,
                        response: new Response(null, { status: 503 }),
                    });
                }
                return Promise.resolve({
                    data: createOverview(),
                    error: undefined,
                    response: new Response(null, { status: 200 }),
                });
            }

            return Promise.resolve({
                data: {
                    repositories: [
                        createRepo({ id: "r-1", slug: "alpha", name: "alpha" }),
                    ],
                },
                error: undefined,
                response: new Response(null, { status: 200 }),
            });
        }) as unknown as typeof apiClient.GET);

        const mounted = await mountHome();

        await vi.waitFor(() => {
            expect(mounted.host.querySelector(".operatorSlot .retryButton")).not.toBeNull();
            expect(mounted.host.querySelectorAll(".recentRow")).toHaveLength(1);
        });

        expect(mounted.host.querySelector(".pinnedSection")).toBeNull();

        mounted.host
            .querySelector<HTMLButtonElement>(".operatorSlot .retryButton")
            ?.click();

        await vi.waitFor(() => {
            expect(mounted.host.querySelector(".operatorName")?.textContent).toBe(
                "Ekamjot Singh",
            );
            expect(mounted.host.querySelectorAll(".pinnedLink")).toHaveLength(2);
        });

        mounted.unmount();
    });

    it("sanitizes unsafe operator URLs and aborts in-flight requests on unmount", async () => {
        mockHomeApi(
            {
                data: createOverview({
                    operatorCard: {
                        name: "Ekamjot Singh",
                        headline: "Developer",
                        summary: "Hub summary.",
                        websiteUrl: "javascript:alert(1)",
                        githubUrl: "https://github.com/ejdhindsa",
                    },
                }),
                error: undefined,
                response: new Response(null, { status: 200 }),
            } as Awaited<ReturnType<typeof apiClient.GET>>,
            {
                data: { repositories: [] },
                error: undefined,
                response: new Response(null, { status: 200 }),
            } as Awaited<ReturnType<typeof apiClient.GET>>,
        );

        const mounted = await mountHome();

        await vi.waitFor(() => {
            expect(mounted.host.querySelectorAll(".operatorLink")).toHaveLength(1);
        });
        expect(
            mounted.host
                .querySelector<HTMLAnchorElement>(".operatorLink")
                ?.getAttribute("href"),
        ).toBe("https://github.com/ejdhindsa");
        mounted.unmount();

        const signals: AbortSignal[] = [];
        vi.spyOn(apiClient, "GET").mockImplementation(
            ((_path: string, init?: { signal?: AbortSignal }) => {
                if (init?.signal) {
                    signals.push(init.signal);
                }
                return new Promise(() => {});
            }) as unknown as typeof apiClient.GET,
        );

        const pending = await mountHome();
        await nextTick();
        pending.unmount();

        expect(signals).toHaveLength(2);
        expect(signals.every((signal) => signal.aborted)).toBe(true);
    });

    it("hides stale pinned repos when a forced overview reload fails", async () => {
        let overviewAttempts = 0;

        vi.spyOn(apiClient, "GET").mockImplementation(((path: string) => {
            if (path === "/api/overview") {
                overviewAttempts += 1;
                if (overviewAttempts === 1) {
                    return Promise.resolve({
                        data: createOverview(),
                        error: undefined,
                        response: new Response(null, { status: 200 }),
                    });
                }
                return Promise.resolve({
                    data: undefined,
                    error: undefined,
                    response: new Response(null, { status: 503 }),
                });
            }

            return Promise.resolve({
                data: {
                    repositories: [
                        createRepo({ id: "r-1", slug: "alpha", name: "alpha" }),
                    ],
                },
                error: undefined,
                response: new Response(null, { status: 200 }),
            });
        }) as unknown as typeof apiClient.GET);

        const router = createRouter({
            history: createMemoryHistory(),
            routes: [
                { path: "/", name: Routes.Home, component: homeView },
                { path: "/projects", name: Routes.Projects, component: { render: () => null } },
                { path: "/projects/:repo", name: Routes.ProjectDossier, component: { render: () => null } },
            ],
        });
        await router.push("/");
        await router.isReady();

        const pinia = createPinia();
        const host = document.createElement("div");
        document.body.appendChild(host);

        const app = createApp({ render: () => h(RouterView) });
        app.use(pinia);
        app.use(router);
        app.mount(host);

        await vi.waitFor(() => {
            expect(host.querySelectorAll(".pinnedLink")).toHaveLength(2);
        });

        const { useOverviewStore } = await import("../stores/overviewStore");
        await useOverviewStore(pinia).loadOverview(true);
        await nextTick();

        expect(host.querySelector(".operatorSlot .errorPanel")).not.toBeNull();
        expect(host.querySelector(".pinnedSection")).toBeNull();

        app.unmount();
        host.remove();
    });
});
