import {
    createRouter,
    createWebHistory,
    type Router,
    type RouterHistory,
    type RouteRecordRaw,
} from "vue-router";
import {
    applyPageMeta,
    DEFAULT_DESCRIPTION,
    NOT_FOUND_DESCRIPTION,
    NOT_FOUND_TITLE,
} from "../utils/pageMeta";
import homeView from "../views/homeView.vue";
import notFoundView from "../views/notFoundView.vue";
import projectDossierView from "../views/projectDossierView.vue";
import projectsIndexView from "../views/projectsIndexView.vue";
import { Routes } from "./routes";

declare module "vue-router" {
    interface RouteMeta {
        title?: string;
        description?: string;
    }
}

export const routes: RouteRecordRaw[] = [
    {
        path: "/",
        component: homeView,
        name: Routes.Home,
        meta: {
            description: DEFAULT_DESCRIPTION,
        },
    },
    {
        path: "/projects",
        component: projectsIndexView,
        name: Routes.Projects,
        meta: {
            title: "Projects",
            description:
                "Browse Ekamjot Singh's public GitHub repositories by language, commit count, and recent activity.",
        },
    },
    {
        path: "/projects/:repo",
        component: projectDossierView,
        name: Routes.ProjectDossier,
        meta: {
            title: "Project",
            description:
                "Repository README, merged pull requests, and recent commits on unwreck.dev.",
        },
    },
    {
        path: "/:pathMatch(.*)*",
        component: notFoundView,
        name: Routes.NotFound,
        meta: {
            title: NOT_FOUND_TITLE,
            description: NOT_FOUND_DESCRIPTION,
        },
    },
];

export function createAppRouter(
    history: RouterHistory = createWebHistory(import.meta.env.BASE_URL),
): Router {
    const appRouter = createRouter({
        history,
        routes,
        scrollBehavior(to, from, savedPosition) {
            if (savedPosition) {
                return savedPosition;
            }
            if (to.path === from.path && !to.hash) {
                return false;
            }
            return { top: 0, behavior: "smooth" };
        },
    });

    appRouter.afterEach((to, _from, failure) => {
        if (failure) {
            return;
        }
        applyPageMeta({
            title: to.meta.title,
            description: to.meta.description,
            canonicalPath: to.name === Routes.NotFound ? null : to.path,
        });
    });

    return appRouter;
}

export const router = createAppRouter();
