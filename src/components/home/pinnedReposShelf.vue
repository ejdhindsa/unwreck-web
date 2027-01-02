<script setup lang="ts">
import { ArrowUpRight, Pin } from "@lucide/vue";
import { RouterLink } from "vue-router";
import type { PinnedRepository } from "../../api/overviewTypes";
import { Routes } from "../../router/routes";
import {
    formatNumber,
    formatRelativeTime,
    formatShortDate,
} from "../../utils/formatters";
import skeletonBlock from "../common/skeletonBlock.vue";

const MAX_TOPICS = 4;
const SKELETON_ROWS = 3;
const INTERNAL_TOPICS = new Set(["unwreck-pin", "unwreck-ignore"]);

defineProps<{
    repositories: PinnedRepository[];
    isLoading: boolean;
}>();

function visibleTopics(topics: string[]): string[] {
    const result: string[] = [];

    for (const topic of topics) {
        if (INTERNAL_TOPICS.has(topic.trim().toLowerCase())) {
            continue;
        }
        result.push(topic);
        if (result.length === MAX_TOPICS) {
            break;
        }
    }

    return result;
}

function formatCommitCount(count: number): string {
    return count === 1 ? "1 commit" : `${formatNumber(count)} commits`;
}

function formatIndex(index: number): string {
    return String(index + 1).padStart(2, "0");
}
</script>

<template>
    <section class="pinnedSection" aria-labelledby="pinned-heading">
        <div class="sectionHeader">
            <h2 id="pinned-heading" class="sectionTitle">
                <Pin
                    :size="17"
                    :stroke-width="2"
                    class="sectionIcon"
                    aria-hidden="true"
                />
                <span>Pinned</span>
            </h2>
        </div>

        <ul
            v-if="isLoading"
            class="shelfList skeletonList"
            role="status"
            aria-label="Loading pinned repositories"
        >
            <li
                v-for="row in SKELETON_ROWS"
                :key="row"
                class="skeletonRow"
            >
                <skeletonBlock width="10rem" height="1.05rem" />
                <skeletonBlock width="84%" height="0.85rem" />
                <skeletonBlock width="13rem" height="0.75rem" />
            </li>
        </ul>

        <ul v-else class="shelfList">
            <li
                v-for="(repo, index) in repositories"
                :key="repo.id"
                class="pinnedItem"
            >
                <RouterLink
                    :to="{
                        name: Routes.ProjectDossier,
                        params: { repo: repo.slug },
                    }"
                    class="pinnedLink"
                >
                    <span class="indexGutter" aria-hidden="true">
                        {{ formatIndex(index) }}
                    </span>

                    <div class="pinnedBody">
                        <div class="nameRow">
                            <span class="repoName">{{ repo.name }}</span>
                            <ArrowUpRight
                                :size="16"
                                :stroke-width="2"
                                class="rowArrow"
                                aria-hidden="true"
                            />
                        </div>

                        <p v-if="repo.description" class="repoDescription">
                            {{ repo.description }}
                        </p>

                        <ul
                            v-if="visibleTopics(repo.topics).length > 0"
                            class="topicList"
                        >
                            <li
                                v-for="topic in visibleTopics(repo.topics)"
                                :key="topic"
                                class="topicChip"
                            >
                                {{ topic }}
                            </li>
                        </ul>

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
.pinnedSection {
    display: flex;
    flex-direction: column;
    width: 100%;
    height: 100%;
    min-width: 0;
    min-height: 0;
    container-type: inline-size;
    container-name: pinnedShelf;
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

.shelfList {
    flex: 1;
    display: flex;
    flex-direction: column;
    list-style: none;
    margin: 0;
    padding: 0;
    background: var(--uw-bg-surface);
    border: 1px solid var(--uw-brand-border);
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
    border-color: var(--uw-border-default);
}

.pinnedItem,
.skeletonRow {
    border-bottom: 1px solid var(--uw-border-subtle);

    &:last-child {
        border-bottom: 0;
    }
}

.skeletonRow {
    display: flex;
    flex-direction: column;
    gap: 0.55rem;
    padding: 1rem 1.15rem;
}

.pinnedLink {
    display: flex;
    align-items: stretch;
    width: 100%;
    color: inherit;
    text-decoration: none;
    background-color: var(--uw-bg-surface);
    box-shadow: inset 3px 0 0 var(--uw-brand-solid);
    box-sizing: border-box;
    transition:
        background-color var(--uw-duration-fast) var(--uw-easing-standard),
        box-shadow var(--uw-duration-fast) var(--uw-easing-standard);

    &:hover {
        background-color: var(--uw-brand-bg);
        box-shadow: inset 4px 0 0 var(--uw-brand-solid-hover);

        .indexGutter {
            background-color: var(--uw-brand-bg-hover);
            color: var(--uw-fg-link-hover);
        }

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

.indexGutter {
    display: flex;
    align-items: flex-start;
    justify-content: center;
    flex-shrink: 0;
    width: 2.65rem;
    padding: 0.85rem 0 0.8rem 0.2rem;
    background-color: var(--uw-brand-bg);
    border-right: 1px solid var(--uw-border-subtle);
    font-family: var(--uw-font-mono, monospace);
    font-size: var(--uw-font-size-xs);
    font-weight: var(--uw-font-weight-semibold);
    color: var(--uw-brand-fg);
    font-variant-numeric: tabular-nums;
    user-select: none;
    box-sizing: border-box;
    transition:
        background-color var(--uw-duration-fast) var(--uw-easing-standard),
        color var(--uw-duration-fast) var(--uw-easing-standard);
}

.pinnedBody {
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
    flex: 1;
    min-width: 0;
    padding: 0.78rem 1.05rem;
}

.nameRow {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 0.5rem;
}

.repoName {
    font-family: var(--uw-font-display, var(--uw-font-sans));
    font-size: 1.0625rem;
    font-weight: var(--uw-font-weight-bold);
    letter-spacing: -0.01em;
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
    line-height: 1.5;
    color: var(--uw-fg-muted);
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    overflow-wrap: anywhere;
}

.topicList {
    list-style: none;
    display: flex;
    flex-wrap: wrap;
    gap: 0.35rem;
    margin: 0.15rem 0 0;
    padding: 0;
}

.topicChip {
    font-family: var(--uw-font-mono, monospace);
    font-size: var(--uw-font-size-xs);
    color: var(--uw-fg-muted);
    background: var(--uw-bg-subtle);
    border: 1px solid var(--uw-border-subtle);
    border-radius: var(--uw-radius-xs);
    padding: 0.1rem 0.45rem;
}

.repoMeta {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.3rem 0.85rem;
    margin-top: 0.2rem;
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

@container pinnedShelf (max-width: 24rem) {
    .indexGutter {
        display: none;
    }

    .pinnedBody {
        padding: 0.85rem 0.95rem;
    }
}
</style>
