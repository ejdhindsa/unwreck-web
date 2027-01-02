import { defineStore } from "pinia";
import { ref } from "vue";
import { apiClient } from "../api/apiClient";
import type { OperatorCard, PinnedRepository } from "../api/overviewTypes";

export const useOverviewStore = defineStore("overview", () => {
    const operatorCard = ref<OperatorCard | null>(null);
    const pinnedRepositories = ref<PinnedRepository[]>([]);
    const isLoading = ref(false);
    const errorMessage = ref<string | null>(null);
    const canRetry = ref(false);
    const hasLoaded = ref(false);

    let activeController: AbortController | null = null;

    function abortOverviewLoad(): void {
        activeController?.abort();
        activeController = null;
        isLoading.value = false;
    }

    async function loadOverview(force = false): Promise<void> {
        abortOverviewLoad();

        errorMessage.value = null;
        canRetry.value = false;

        if (!force && hasLoaded.value) {
            isLoading.value = false;
            return;
        }

        const controller = new AbortController();
        activeController = controller;
        isLoading.value = true;

        try {
            const { data } = await apiClient.GET("/api/overview", {
                signal: controller.signal,
            });
            if (controller.signal.aborted) {
                return;
            }

            if (data) {
                operatorCard.value = data.operatorCard;
                pinnedRepositories.value = data.pinnedRepositories;
                hasLoaded.value = true;
            }
            else {
                errorMessage.value = "Could not load overview.";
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
        operatorCard,
        pinnedRepositories,
        isLoading,
        errorMessage,
        canRetry,
        hasLoaded,
        loadOverview,
        abortOverviewLoad,
    };
});
