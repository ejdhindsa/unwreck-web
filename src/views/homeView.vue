<script setup lang="ts">
import { RotateCw } from "@lucide/vue";
import { storeToRefs } from "pinia";
import { computed, onBeforeUnmount } from "vue";
import type { RepositorySummary } from "../api/repositoryTypes";
import skeletonBlock from "../components/common/skeletonBlock.vue";
import operatorCard from "../components/home/operatorCard.vue";
import pinnedReposShelf from "../components/home/pinnedReposShelf.vue";
import recentReposList from "../components/home/recentReposList.vue";
import { useOverviewStore } from "../stores/overviewStore";
import { useRepositoryStore } from "../stores/repositoryStore";

const RECENT_REPO_LIMIT = 5;

const overviewStore = useOverviewStore();
const {
    operatorCard: operatorCardData,
    pinnedRepositories,
    isLoading: isOverviewLoading,
    errorMessage: overviewErrorMessage,
    canRetry: canRetryOverview,
    hasLoaded: hasLoadedOverview,
} = storeToRefs(overviewStore);

const repositoryStore = useRepositoryStore();
const {
    repositories,
    isListLoading,
    listErrorMessage,
    canRetryList,
    hasLoadedList,
} = storeToRefs(repositoryStore);

const recentRepositories = computed<RepositorySummary[]>(() => {
    const recent: RepositorySummary[] = [];

    for (const repo of repositories.value) {
        if (repo.isArchived) {
            continue;
        }
        recent.push(repo);
        if (recent.length === RECENT_REPO_LIMIT) {
            break;
        }
    }

    return recent;
});

const showPinnedColumn = computed(
    () =>
        isOverviewLoading.value ||
        (!overviewErrorMessage.value &&
            hasLoadedOverview.value &&
            pinnedRepositories.value.length > 0),
);

void overviewStore.loadOverview();
void repositoryStore.loadRepositories();

onBeforeUnmount(() => {
    overviewStore.abortOverviewLoad();
    repositoryStore.abortRepositoriesLoad();
});
</script>

<template>
    <div class="homeContainer">
        <div class="operatorSlot">
            <div
                v-if="isOverviewLoading"
                class="operatorSkeleton"
                role="status"
                aria-label="Loading operator card"
            >
                <skeletonBlock width="14rem" height="1.5rem" />
                <skeletonBlock width="78%" height="0.95rem" />
                <skeletonBlock width="11rem" height="0.8rem" />
            </div>

            <div
                v-else-if="overviewErrorMessage"
                class="errorPanel"
                role="alert"
            >
                <p class="errorText">{{ overviewErrorMessage }}</p>
                <button
                    v-if="canRetryOverview"
                    type="button"
                    class="retryButton"
                    @click="overviewStore.loadOverview(true)"
                >
                    <RotateCw :size="14" :stroke-width="2" aria-hidden="true" />
                    <span>Retry</span>
                </button>
            </div>

            <operatorCard
                v-else-if="operatorCardData"
                :card="operatorCardData"
            />
        </div>

        <div
            class="reposGrid"
            :class="{ singleColumn: !showPinnedColumn }"
        >
            <div v-if="showPinnedColumn" class="gridSlot">
                <pinnedReposShelf
                    :repositories="pinnedRepositories"
                    :is-loading="isOverviewLoading"
                />
            </div>

            <div class="gridSlot">
                <recentReposList
                    :repositories="recentRepositories"
                    :is-loading="isListLoading"
                    :error-message="listErrorMessage"
                    :can-retry="canRetryList"
                    :has-loaded="hasLoadedList"
                    @retry="repositoryStore.loadRepositories(true)"
                />
            </div>
        </div>
    </div>
</template>

<style scoped lang="scss">
.homeContainer {
    width: 100%;
    max-width: var(--uw-breakpoint-xl);
    margin: 0 auto;
    padding: 1.25rem 16px 2.5rem;
    display: flex;
    flex-direction: column;
    gap: 1.35rem;
    box-sizing: border-box;
    container-type: inline-size;
    container-name: homePage;

    @media (min-width: 40rem) {
        padding: 1.25rem 24px 1.5rem;
        gap: 1.25rem;
    }

    @media (min-width: 56rem) and (min-height: 34rem) {
        height: calc(100dvh - 7rem);
        overflow: hidden;
    }
}

.operatorSlot {
    width: 100%;
    flex-shrink: 0;
}

.operatorSkeleton {
    display: flex;
    flex-direction: column;
    gap: 0.7rem;
    padding: 1.35rem 1.5rem;
    background: var(--uw-bg-subtle);
    border: 1px solid var(--uw-border-default);
    border-radius: var(--uw-radius-md);
    box-shadow: inset 4px 0 0 var(--uw-brand-solid);
}

.reposGrid {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 1.75rem;
    align-items: stretch;

    @media (min-width: 56rem) and (min-height: 34rem) {
        flex: 1;
        min-height: 0;
    }
}

.gridSlot {
    display: flex;
    flex-direction: column;
    min-width: 0;

    @media (min-width: 56rem) and (min-height: 34rem) {
        min-height: 0;
        height: 100%;
    }
}

@container homePage (min-width: 56rem) {
    .reposGrid:not(.singleColumn) {
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 1.5rem;
    }
}

.errorPanel {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem 1rem;
    padding: 1rem 1.25rem;
    background: var(--uw-bg-surface);
    border: 2px solid var(--uw-danger-border);
    border-radius: var(--uw-radius-md);
}

.errorText {
    margin: 0;
    font-family: var(--uw-font-mono, monospace);
    font-size: var(--uw-font-size-sm);
    color: var(--uw-danger-fg);
}

.retryButton {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    font-family: var(--uw-font-mono, monospace);
    font-size: var(--uw-font-size-xs);
    padding: 0.45rem 0.8rem;
    color: var(--uw-fg-heading);
    background: var(--uw-bg-subtle);
    border: 1px solid var(--uw-border-control);
    border-radius: var(--uw-radius-sm);
    cursor: pointer;

    &:hover {
        background: var(--uw-bg-surface-hover);
    }

    &:focus-visible {
        outline: 2px solid var(--uw-focus-ring);
        outline-offset: 2px;
    }
}

@media (pointer: coarse) {
    .retryButton {
        min-height: 2.75rem;
        padding: 0.5rem 0.9rem;
    }
}
</style>
