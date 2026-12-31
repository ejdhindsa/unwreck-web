import { defineStore } from "pinia";
import { ref } from "vue";
import { apiClient } from "../api/apiClient";
import type { RepositoryDossier, RepositorySummary } from "../api/repositoryTypes";

export const useRepositoryStore = defineStore("repository", () => {
    const isLoading = ref(false);
    const dossier = ref<RepositoryDossier | null>(null);
    const errorMessage = ref<string | null>(null);
    const canRetry = ref(false);
    const isNotFound = ref(false);

    let activeController: AbortController | null = null;
    const dossierBySlug = new Map<string, RepositoryDossier>();

    const repositories = ref<RepositorySummary[]>([]);
    const isListLoading = ref(false);
    const listErrorMessage = ref<string | null>(null);
    const canRetryList = ref(false);
    const hasLoadedList = ref(false);

    let activeListController: AbortController | null = null;

    function abortDossierLoad(): void {
        activeController?.abort();
        activeController = null;
        isLoading.value = false;
    }

    async function loadDossier(rawSlug: string, force = false): Promise<void> {
        abortDossierLoad();

        const slug = rawSlug.trim().toLowerCase();
        errorMessage.value = null;
        canRetry.value = false;
        isNotFound.value = false;

        if (!slug) {
            dossier.value = null;
            isLoading.value = false;
            isNotFound.value = true;
            return;
        }

        if (!force) {
            const cached = dossierBySlug.get(slug);
            if (cached) {
                dossier.value = cached;
                isLoading.value = false;
                return;
            }
        }

        const controller = new AbortController();
        activeController = controller;
        isLoading.value = true;
        dossier.value = null;

        try {
            const { data, response } = await apiClient.GET("/api/repositories/{slug}", { params: { path: { slug } }, signal: controller.signal });
            if (controller.signal.aborted) {
                return;
            }

            if (data) {
                dossierBySlug.set(slug, data);
                dossierBySlug.set(data.slug.toLowerCase(), data);
                dossier.value = data;
            }
            else if (response.status === 404) {
                dossierBySlug.delete(slug);
                isNotFound.value = true;
            }
            else {
                errorMessage.value = "Could not load repository dossier.";
                canRetry.value = true;
            }
        }
        catch {
            if (controller.signal.aborted) {
                return;
            }

            errorMessage.value = "Could not reach unwreck-api.";
            canRetry.value = true;
        }
        finally {
            if (activeController === controller) {
                isLoading.value = false;
                activeController = null;
            }
        }
    }

    function abortRepositoriesLoad(): void {
        activeListController?.abort();
        activeListController = null;
        isListLoading.value = false;
    }

    async function loadRepositories(force = false): Promise<void> {
        abortRepositoriesLoad();

        listErrorMessage.value = null;
        canRetryList.value = false;

        if (!force && hasLoadedList.value) {
            isListLoading.value = false;
            return;
        }

        const controller = new AbortController();
        activeListController = controller;
        isListLoading.value = true;

        try {
            const { data } = await apiClient.GET("/api/repositories", {
                params: {
                    query: {
                        sort: "updated",
                        includeArchived: "true",
                    },
                },
                signal: controller.signal,
            });
            if (controller.signal.aborted) {
                return;
            }

            if (data) {
                repositories.value = data.repositories;
                hasLoadedList.value = true;
            }
            else {
                listErrorMessage.value = "Could not load repositories.";
                canRetryList.value = true;
            }
        }
        catch {
            if (controller.signal.aborted) {
                return;
            }

            listErrorMessage.value = "Could not reach unwreck-api.";
            canRetryList.value = true;
        }
        finally {
            if (activeListController === controller) {
                isListLoading.value = false;
                activeListController = null;
            }
        }
    }

    return {
        isLoading,
        dossier,
        errorMessage,
        canRetry,
        isNotFound,
        loadDossier,
        abortDossierLoad,
        repositories,
        isListLoading,
        listErrorMessage,
        canRetryList,
        hasLoadedList,
        loadRepositories,
        abortRepositoriesLoad,
    };
});
