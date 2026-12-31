import { createRouter, createWebHistory } from "vue-router";
import homeView from "../views/homeView.vue";
import notFoundView from "../views/notFoundView.vue";
import projectDossierView from "../views/projectDossierView.vue";
import { Routes } from "./routes";

export const router = createRouter({
    history: createWebHistory(import.meta.env.BASE_URL),
    routes: [
        {
            path: "/",
            component: homeView,
            name: Routes.Home,
            meta: { title: "Home" },
        },
        {
            path: "/projects/:repo",
            component: projectDossierView,
            name: Routes.ProjectDossier,
            meta: { title: "Project" },
        },
        {
            path: "/:pathMatch(.*)*",
            component: notFoundView,
            name: Routes.NotFound,
            meta: { title: "404 Not Found" },
        },
    ],
    scrollBehavior(_to, _from, savedPosition) {
        if (savedPosition) {
            return savedPosition;
        }
        return { top: 0, behavior: "smooth" };
    },
});

router.afterEach((to, _from, failure) => {
    if (!failure && typeof to.meta.title === "string") {
        document.title =
            to.meta.title === "Home"
                ? "unwreck.dev"
                : `${to.meta.title} | unwreck.dev`;
    }
});
