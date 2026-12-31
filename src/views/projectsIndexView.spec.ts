import { createPinia } from "pinia";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, h, nextTick } from "vue";
import { createMemoryHistory, createRouter, RouterView } from "vue-router";
import { apiClient } from "../api/apiClient";
import type { RepositorySummary } from "../api/repositoryTypes";
import { Routes } from "../router/routes";
import projectsIndexView from "./projectsIndexView.vue";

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
        topics: ["fastify", "typescript"],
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

const sampleRepos: RepositorySummary[] = [
    createRepo({
        id: "1",
        slug: "zeta-service",
        name: "zeta-service",
        primaryLanguage: "Python",
        primaryLanguageColor: "#3572a5",
        totalCommitCount: 60,
        pushedAt: "2026-12-30T12:00:00.000Z",
        isPinned: true,
    }),
    createRepo({
        id: "2",
        slug: "alpha-tool",
        name: "alpha-tool",
        primaryLanguage: "TypeScript",
        primaryLanguageColor: "#3178c6",
        totalCommitCount: 25,
        pushedAt: "2026-12-28T12:00:00.000Z",
    }),
    createRepo({
        id: "3",
        slug: "legacy-site",
        name: "legacy-site",
        primaryLanguage: "TypeScript",
        primaryLanguageColor: "#3178c6",
        totalCommitCount: 140,
        pushedAt: "2026-12-20T12:00:00.000Z",
        isArchived: true,
    }),
];

async function mountProjectsAt(path = "/projects") {
    const router = createRouter({
        history: createMemoryHistory(),
        routes: [
            {
                path: "/projects",
                name: Routes.Projects,
                component: projectsIndexView,
            },
            {
                path: "/projects/:repo",
                name: Routes.ProjectDossier,
                component: { render: () => null },
            },
        ],
    });

    await router.push(path);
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

function renderedNames(host: HTMLElement): string[] {
    return Array.from(host.querySelectorAll(".repoName")).map(
        (el) => el.textContent?.trim() ?? "",
    );
}

describe("projectsIndexView", () => {
    afterEach(() => {
        vi.restoreAllMocks();
        document.body.innerHTML = "";
    });

    it("lists visible repos with dossier links and switches sort while syncing URL query", async () => {
        vi.spyOn(apiClient, "GET").mockResolvedValueOnce({
            data: { repositories: sampleRepos },
            error: undefined,
            response: new Response(null, { status: 200 }),
        } as Awaited<ReturnType<typeof apiClient.GET>>);

        const mounted = await mountProjectsAt("/projects?ref=nav");
        await vi.waitFor(() => {
            expect(renderedNames(mounted.host)).toEqual([
                "zeta-service",
                "alpha-tool",
                "legacy-site",
            ]);
        });

        const links = Array.from(
            mounted.host.querySelectorAll<HTMLAnchorElement>(".repoRow"),
        ).map((link) => link.getAttribute("href"));
        expect(links).toEqual([
            "/projects/zeta-service",
            "/projects/alpha-tool",
            "/projects/legacy-site",
        ]);

        const sortButtons = Array.from(
            mounted.host.querySelectorAll<HTMLButtonElement>(".sortLink"),
        );

        sortButtons[1]?.click();
        await vi.waitFor(() => {
            expect(mounted.router.currentRoute.value.query).toEqual({
                ref: "nav",
                sort: "commits",
            });
        });
        await nextTick();
        expect(renderedNames(mounted.host)).toEqual([
            "legacy-site",
            "zeta-service",
            "alpha-tool",
        ]);

        sortButtons[2]?.click();
        await vi.waitFor(() => {
            expect(mounted.router.currentRoute.value.query).toEqual({
                ref: "nav",
                sort: "name",
            });
        });
        await nextTick();
        expect(renderedNames(mounted.host)).toEqual([
            "alpha-tool",
            "legacy-site",
            "zeta-service",
        ]);

        sortButtons[0]?.click();
        await vi.waitFor(() => {
            expect(mounted.router.currentRoute.value.query).toEqual({
                ref: "nav",
            });
        });
        await nextTick();
        expect(renderedNames(mounted.host)).toEqual([
            "zeta-service",
            "alpha-tool",
            "legacy-site",
        ]);

        mounted.unmount();
    });

    it("hydrates sort and language from URL query and filters via the language menu", async () => {
        vi.spyOn(apiClient, "GET").mockResolvedValueOnce({
            data: { repositories: sampleRepos },
            error: undefined,
            response: new Response(null, { status: 200 }),
        } as Awaited<ReturnType<typeof apiClient.GET>>);

        const mounted = await mountProjectsAt(
            "/projects?sort=commits&language=typescript",
        );
        await vi.waitFor(() => {
            expect(renderedNames(mounted.host)).toEqual([
                "legacy-site",
                "alpha-tool",
            ]);
        });

        const trigger =
            mounted.host.querySelector<HTMLButtonElement>(".selectTrigger");
        expect(trigger?.textContent).toContain("TypeScript");

        trigger?.click();
        await nextTick();

        const options = Array.from(
            mounted.host.querySelectorAll<HTMLButtonElement>(".selectOption"),
        );
        const pythonOption = options.find((opt) =>
            opt.textContent?.includes("Python"),
        );
        expect(pythonOption).toBeDefined();
        pythonOption?.click();

        await vi.waitFor(() => {
            expect(mounted.router.currentRoute.value.query).toEqual({
                sort: "commits",
                language: "Python",
            });
        });
        await nextTick();
        expect(renderedNames(mounted.host)).toEqual(["zeta-service"]);
        expect(trigger?.getAttribute("aria-expanded")).toBe("false");

        trigger?.click();
        await nextTick();
        expect(trigger?.getAttribute("aria-expanded")).toBe("true");

        document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
        await nextTick();
        expect(trigger?.getAttribute("aria-expanded")).toBe("false");

        mounted.unmount();
    });

    it("shows an empty filter state for unmatched languages and lets the user reset", async () => {
        vi.spyOn(apiClient, "GET").mockResolvedValueOnce({
            data: { repositories: sampleRepos },
            error: undefined,
            response: new Response(null, { status: 200 }),
        } as Awaited<ReturnType<typeof apiClient.GET>>);

        const mounted = await mountProjectsAt("/projects?language=Rust");
        await vi.waitFor(() => {
            expect(mounted.host.textContent).toContain(
                "No repositories in Rust.",
            );
        });

        expect(
            mounted.host.querySelector(".selectTrigger")?.textContent,
        ).toContain("Rust");

        mounted.host.querySelector<HTMLButtonElement>(".clearButton")?.click();

        await vi.waitFor(() => {
            expect(mounted.router.currentRoute.value.query).toEqual({});
        });
        await nextTick();
        expect(renderedNames(mounted.host)).toHaveLength(3);

        mounted.unmount();
    });

    it("supports retry after a transient failure and aborts in-flight requests on unmount", async () => {
        const getSpy = vi
            .spyOn(apiClient, "GET")
            .mockResolvedValueOnce({
                data: undefined,
                error: undefined,
                response: new Response(null, { status: 503 }),
            } as Awaited<ReturnType<typeof apiClient.GET>>)
            .mockResolvedValueOnce({
                data: { repositories: sampleRepos },
                error: undefined,
                response: new Response(null, { status: 200 }),
            } as Awaited<ReturnType<typeof apiClient.GET>>);

        const mounted = await mountProjectsAt();
        await vi.waitFor(() => {
            expect(mounted.host.querySelector(".retryButton")).not.toBeNull();
        });

        mounted.host.querySelector<HTMLButtonElement>(".retryButton")?.click();
        await vi.waitFor(() => {
            expect(renderedNames(mounted.host)).toHaveLength(3);
        });
        expect(getSpy).toHaveBeenCalledTimes(2);
        mounted.unmount();

        let signal: AbortSignal | undefined;
        getSpy.mockImplementationOnce(((_path: unknown, init?: { signal?: AbortSignal }) => {
            signal = init?.signal;
            return new Promise(() => {});
        }) as unknown as typeof apiClient.GET);

        const pending = await mountProjectsAt();
        await nextTick();
        pending.unmount();

        expect(signal?.aborted).toBe(true);
    });

    it("breaks equal commit ties by pushedAt descending and sorts invalid dates last", async () => {
        const tiedRepos: RepositorySummary[] = [
            createRepo({
                id: "1",
                slug: "invalid-date",
                name: "aaa-invalid",
                totalCommitCount: 50,
                pushedAt: "not-a-date",
            }),
            createRepo({
                id: "2",
                slug: "older-valid",
                name: "bbb-older",
                totalCommitCount: 50,
                pushedAt: "2026-12-01T00:00:00.000Z",
            }),
            createRepo({
                id: "3",
                slug: "newer-valid",
                name: "ccc-newer",
                totalCommitCount: 50,
                pushedAt: "2026-12-29T00:00:00.000Z",
            }),
        ];

        vi.spyOn(apiClient, "GET").mockResolvedValueOnce({
            data: { repositories: tiedRepos },
            error: undefined,
            response: new Response(null, { status: 200 }),
        } as Awaited<ReturnType<typeof apiClient.GET>>);

        const mounted = await mountProjectsAt("/projects?sort=commits");
        await vi.waitFor(() => {
            expect(renderedNames(mounted.host)).toEqual([
                "ccc-newer",
                "bbb-older",
                "aaa-invalid",
            ]);
        });

        mounted.unmount();
    });
});
