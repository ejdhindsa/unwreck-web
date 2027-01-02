<script setup lang="ts">
import { ArrowRight, ArrowUpRight, Clock, RotateCw } from "@lucide/vue";
import { RouterLink } from "vue-router";
import type { RepositorySummary } from "../../api/repositoryTypes";
import { Routes } from "../../router/routes";
import {
    formatNumber,
    formatRelativeTime,
    formatShortDate,
} from "../../utils/formatters";
import skeletonBlock from "../common/skeletonBlock.vue";

const SKELETON_ROWS = 5;

defineProps<{
    repositories: RepositorySummary[];
    isLoading: boolean;
    errorMessage: string | null;
    canRetry: boolean;
    hasLoaded: boolean;
}>();

const emit = defineEmits<{
    retry: [];
}>();

function formatCommitCount(count: number): string {
    return count === 1 ? "1 commit" : `${formatNumber(count)} commits`;
}
</script>

<template>
    <section class="recentSection" aria-labelledby="recent-heading">
        <div class="sectionHeader">
            <h2 id="recent-heading" class="sectionTitle">
                <Clock
                    :size="17"
                    :stroke-width="2"
                    class="sectionIcon"
                    aria-hidden="true"
                />
                <span>Recently pushed</span>
            </h2>

            <RouterLink :to="{ name: Routes.Projects }" class="viewAllLink">
                <span>All projects</span>
                <ArrowRight
                    :size="14"
                    :stroke-width="2"
                    class="viewAllArrow"
                    aria-hidden="true"
                />
            </RouterLink>
        </div>

        <ul
            v-if="isLoading"
            class="recentList skeletonList"
            role="status"
            aria-label="Loading recently pushed repositories"
        >
            <li
                v-for="row in SKELETON_ROWS"
                :key="row"
                class="skeletonRow"
            >
                <skeletonBlock width="10rem" height="1rem" />
                <skeletonBlock width="76%" height="0.8rem" />
                <skeletonBlock width="12rem" height="0.72rem" />
            </li>
        </ul>

        <div v-else-if="errorMessage" class="errorPanel" role="alert">
            <p class="errorText">{{ errorMessage }}</p>
            <button
                v-if="canRetry"
                type="button"
                class="retryButton"
                @click="emit('retry')"
            >
                <RotateCw :size="14" :stroke-width="2" aria-hidden="true" />
                <span>Retry</span>
            </button>
        </div>

        <p
            v-else-if="hasLoaded && repositories.length === 0"
            class="emptyState"
        >
            No active repositories yet.
        </p>

        <ul v-else-if="hasLoaded" class="recentList">
            <li
                v-for="repo in repositories"
                :key="repo.id"
                class="recentItem"
            >
                <RouterLink
                    :to="{
                        name: Routes.ProjectDossier,
                        params: { repo: repo.slug },
                    }"
                    class="recentRow"
                >
                    <div class="rowBody">
                        <div class="nameRow">
                            <span class="repoName">{{ repo.name }}</span>
                            <ArrowUpRight
                                :size="15"
                                :stroke-width="2"
                                class="rowArrow"
                                aria-hidden="true"
                            />
                        </div>

                        <p v-if="repo.description" class="repoDescription">
                            {{ repo.description }}
                        </p>

                        <div class="repoMeta">
                            <span
                                v-if="repo.primaryLanguage?.trim()"
                                class="metaItem"
                            >
                                <span
                                    v-if="repo.primaryLanguageColor"
                                    class="languageDot"
                                    aria-hidden="true"
                                    :style="{
                                        backgroundColor:
                                            repo.primaryLanguageColor,
                                    }"
                                />
                                <span>{{ repo.primaryLanguage.trim() }}</span>
                            </span>

                            <span class="metaItem">
                                {{ formatCommitCount(repo.totalCommitCount) }}
                            </span>

                            <time
                                class="metaItem"
                                :datetime="repo.pushedAt"
                                :title="formatShortDate(repo.pushedAt)"
                            >
                                pushed {{ formatRelativeTime(repo.pushedAt) }}
                            </time>
                        </div>
                    </div>
                </RouterLink>
            </li>
        </ul>
    </section>
</template>

<style scoped lang="scss">
.recentSection {
    display: flex;
    flex-direction: column;
    width: 100%;
    height: 100%;
    min-width: 0;
    min-height: 0;
    container-type: inline-size;
    container-name: recentList;
}

.sectionHeader {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    min-height: 1.6rem;
    margin-bottom: 0.55rem;
    flex-shrink: 0;
}

.sectionTitle {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    margin: 0;
    font-family: var(--uw-font-display, var(--uw-font-sans));
    font-size: 1.0625rem;
    font-weight: var(--uw-font-weight-bold);
    letter-spacing: var(--uw-letter-spacing-tight);
    color: var(--uw-fg-heading);
}

.sectionIcon {
    color: var(--uw-brand-solid);
    flex-shrink: 0;
}

.viewAllLink {
    display: inline-flex;
    align-items: center;
    gap: 0.3rem;
    padding: 0.25rem 0;
    font-family: var(--uw-font-mono, monospace);
    font-size: var(--uw-font-size-xs);
    color: var(--uw-fg-muted);
    text-decoration: none;
    transition: color var(--uw-duration-fast) var(--uw-easing-standard);

    &:hover {
        color: var(--uw-fg-link);

        .viewAllArrow {
            transform: translateX(2px);
        }
    }

    &:focus-visible {
        outline: 2px solid var(--uw-focus-ring);
        outline-offset: 2px;
        border-radius: var(--uw-radius-xs);
    }
}

.viewAllArrow {
    flex-shrink: 0;
    transition: transform var(--uw-duration-fast) var(--uw-easing-standard);
}

.recentList {
    flex: 1;
    display: flex;
    flex-direction: column;
    list-style: none;
    margin: 0;
    padding: 0;
    background: var(--uw-bg-surface);
    border: 1px solid var(--uw-border-default);
    border-radius: var(--uw-radius-md);
    overflow: hidden;
    box-sizing: border-box;

    @media (min-width: 56rem) and (min-height: 34rem) {
        min-height: 0;
        overflow-y: auto;
        scrollbar-gutter: stable;
        scrollbar-width: thin;
        scrollbar-color: var(--uw-border-strong) transparent;
    }
}

.skeletonList {
    background: var(--uw-bg-subtle);
}

.recentItem,
.skeletonRow {
    border-bottom: 1px solid var(--uw-border-subtle);

    &:last-child {
        border-bottom: 0;
    }
}

.skeletonRow {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
    padding: 0.65rem 0.95rem;
}

.recentRow {
    display: flex;
    align-items: center;
    width: 100%;
    padding: 0.64rem 0.95rem;
    color: inherit;
    text-decoration: none;
    box-sizing: border-box;
    transition:
        background-color var(--uw-duration-fast) var(--uw-easing-standard),
        box-shadow var(--uw-duration-fast) var(--uw-easing-standard);

    &:hover {
        background: var(--uw-bg-surface-hover);
        box-shadow: inset 3px 0 0 var(--uw-brand-solid);

        .repoName {
            color: var(--uw-fg-link);
        }

        .rowArrow {
            color: var(--uw-brand-solid);
            transform: translate(2px, -2px);
        }
    }

    &:focus-visible {
        outline: 2px solid var(--uw-focus-ring);
        outline-offset: -2px;
    }
}

.rowBody {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    flex: 1;
    min-width: 0;
}

.nameRow {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 0.5rem;
}

.repoName {
    font-family: var(--uw-font-display, var(--uw-font-sans));
    font-size: 0.95rem;
    font-weight: var(--uw-font-weight-semibold);
    color: var(--uw-fg-heading);
    overflow-wrap: anywhere;
    transition: color var(--uw-duration-fast) var(--uw-easing-standard);
}

.rowArrow {
    flex-shrink: 0;
    margin-top: 0.15rem;
    color: var(--uw-fg-subtle);
    transition:
        color var(--uw-duration-fast) var(--uw-easing-standard),
        transform var(--uw-duration-fast) var(--uw-easing-standard);
}

.repoDescription {
    margin: 0;
    font-size: var(--uw-font-size-sm);
    line-height: 1.45;
    color: var(--uw-fg-muted);
    display: -webkit-box;
    -webkit-line-clamp: 1;
    line-clamp: 1;
    -webkit-box-orient: vertical;
    overflow: hidden;
    overflow-wrap: anywhere;
}

.repoMeta {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.25rem 0.85rem;
    font-family: var(--uw-font-mono, monospace);
    font-size: var(--uw-font-size-xs);
    color: var(--uw-fg-muted);
    font-variant-numeric: tabular-nums;
}

.metaItem {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
}

.languageDot {
    width: 0.5rem;
    height: 0.5rem;
    border-radius: 50%;
    flex-shrink: 0;
    box-shadow: inset 0 0 0 1px rgb(0 0 0 / 0.14);
}

.errorPanel {
    flex: 1;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem 1rem;
    padding: 1rem 1.15rem;
    background: var(--uw-bg-surface);
    border: 2px solid var(--uw-danger-border);
    border-radius: var(--uw-radius-md);
    box-sizing: border-box;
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

.emptyState {
    flex: 1;
    margin: 0;
    padding: 1rem 1.15rem;
    font-family: var(--uw-font-mono, monospace);
    font-size: var(--uw-font-size-sm);
    color: var(--uw-fg-muted);
    background: var(--uw-bg-surface);
    border: 1px solid var(--uw-border-default);
    border-radius: var(--uw-radius-md);
    box-sizing: border-box;
}

@media (pointer: coarse) {
    .viewAllLink {
        min-height: 2.75rem;
        padding: 0.5rem 0;
    }

    .retryButton {
        min-height: 2.75rem;
        padding: 0.5rem 0.9rem;
    }
}

@container recentList (max-width: 24rem) {
    .recentRow {
        padding: 0.85rem 0.95rem;
    }
}
</style>
