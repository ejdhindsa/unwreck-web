import { defineStore } from "pinia";
import { ref } from "vue";
import { apiClient } from "../api/apiClient";
import type { RepositoryDossier } from "../api/repositoryTypes";

export const useRepositoryStore = defineStore("repository", () => {
    const isLoading = ref(false);
    const dossier = ref<RepositoryDossier | null>(null);
    const errorMessage = ref<string | null>(null);
    const canRetry = ref(false);

    let activeController: AbortController | null = null;
    const dossierBySlug = new Map<string, RepositoryDossier>();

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

        if (!slug) {
            dossier.value = null;
            isLoading.value = false;
            errorMessage.value = "No repository specified.";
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
            const { data, error, response } = await apiClient.GET("/api/repositories/{slug}", { params: { path: { slug } }, signal: controller.signal });
            if (controller.signal.aborted) {
                return;
            }

            if (data) {
                dossierBySlug.set(slug, data);
                dossierBySlug.set(data.slug.toLowerCase(), data);
                dossier.value = data;
            }
            else if (response.status === 404) {
                errorMessage.value = error?.detail ?? "Repository not found.";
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

    return {
        isLoading,
        dossier,
        errorMessage,
        canRetry,
        loadDossier,
        abortDossierLoad,
    };
});
