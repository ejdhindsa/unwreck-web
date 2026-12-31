<script setup lang="ts">
import { ArrowUpRight, FolderGit2, Pin, RotateCw } from "@lucide/vue";
import { storeToRefs } from "pinia";
import { computed, onBeforeUnmount } from "vue";
import { RouterLink, useRoute, useRouter } from "vue-router";
import selectMenu, {
    type SelectMenuItem,
} from "../components/common/selectMenu.vue";
import skeletonBlock from "../components/common/skeletonBlock.vue";
import { Routes } from "../router/routes";
import { useRepositoryStore } from "../stores/repositoryStore";
import {
    formatNumber,
    formatRelativeTime,
    formatShortDate,
} from "../utils/formatters";

const SortBy = {
    Updated: "updated",
    Commits: "commits",
    Name: "name",
} as const;
type SortOption = (typeof SortBy)[keyof typeof SortBy];

const SORT_OPTIONS: readonly { value: SortOption; label: string }[] = [
    { value: SortBy.Updated, label: "Updated" },
    { value: SortBy.Commits, label: "Commits" },
    { value: SortBy.Name, label: "Name" },
];

const SKELETON_ROWS = 6;
const MAX_TOPICS = 5;
const nameCollator = new Intl.Collator("en", { sensitivity: "base" });

const route = useRoute();
const router = useRouter();
const repositoryStore = useRepositoryStore();
const {
    repositories,
    isListLoading,
    listErrorMessage,
    canRetryList,
    hasLoadedList,
} = storeToRefs(repositoryStore);

function readQueryParam(value: unknown): string | null {
    const first = Array.isArray(value) ? value[0] : value;
    if (typeof first !== "string") {
        return null;
    }
    const trimmed = first.trim();
    return trimmed.length > 0 ? trimmed : null;
}

const activeSort = computed<SortOption>(() => {
    const raw = readQueryParam(route.query.sort)?.toLowerCase();
    if (raw === SortBy.Commits || raw === SortBy.Name) {
        return raw;
    }
    return SortBy.Updated;
});

const activeLanguage = computed(() => readQueryParam(route.query.language));

const languageOptions = computed(() => {
    const counts = new Map<
        string,
        { name: string; color: string | null; count: number }
    >();

    for (const repo of repositories.value) {
        const lang = repo.primaryLanguage?.trim();
        if (!lang) {
            continue;
        }
        const key = lang.toLowerCase();
        const color = repo.primaryLanguageColor?.trim() || null;
        const existing = counts.get(key);
        if (existing) {
            existing.count += 1;
            if (!existing.color && color) {
                existing.color = color;
            }
        }
        else {
            counts.set(key, { name: lang, color, count: 1 });
        }
    }

    return Array.from(counts.values()).sort(
        (a, b) => b.count - a.count || nameCollator.compare(a.name, b.name),
    );
});

const matchedLanguageOption = computed(() => {
    if (!activeLanguage.value) {
        return null;
    }
    const target = activeLanguage.value.toLowerCase();
    return (
        languageOptions.value.find(
            (option) => option.name.toLowerCase() === target,
        ) ?? null
    );
});

const languageMenuItems = computed<SelectMenuItem[]>(() => [
    {
        value: "",
        label: "All languages",
        meta: formatNumber(repositories.value.length),
    },
    ...languageOptions.value.map((option) => ({
        value: option.name,
        label: option.name,
        color: option.color,
        meta: formatNumber(option.count),
    })),
]);

const selectedLanguage = computed<string>({
    get() {
        if (!activeLanguage.value) {
            return "";
        }
        return matchedLanguageOption.value?.name ?? activeLanguage.value;
    },
    set(value) {
        setLanguage(value || null);
    },
});

const activeLanguageLabel = computed(
    () => matchedLanguageOption.value?.name ?? activeLanguage.value ?? "",
);

function comparePushedAtDesc(a: string, b: string): number {
    const aTime = Date.parse(a);
    const bTime = Date.parse(b);
    const aValid = !Number.isNaN(aTime);
    const bValid = !Number.isNaN(bTime);
    if (aValid && bValid) {
        return bTime - aTime;
    }
    if (aValid !== bValid) {
        return bValid ? 1 : -1;
    }
    return 0;
}

const visibleRepositories = computed(() => {
    const targetLang = activeLanguage.value?.toLowerCase() ?? null;
    const filtered = targetLang
        ? repositories.value.filter(
            (repo) =>
                repo.primaryLanguage?.trim().toLowerCase() === targetLang,
        )
        : repositories.value;

    if (activeSort.value === SortBy.Updated) {
        return filtered;
    }

    const sorted = filtered.slice();
    if (activeSort.value === SortBy.Commits) {
        sorted.sort(
            (a, b) =>
                b.totalCommitCount - a.totalCommitCount ||
                comparePushedAtDesc(a.pushedAt, b.pushedAt) ||
                nameCollator.compare(a.name, b.name) ||
                a.slug.localeCompare(b.slug),
        );
    }
    else {
        sorted.sort(
            (a, b) =>
                nameCollator.compare(a.name, b.name) ||
                a.slug.localeCompare(b.slug),
        );
    }

    return sorted;
});

const totalVisibleCommits = computed(() =>
    visibleRepositories.value.reduce(
        (sum, repo) => sum + repo.totalCommitCount,
        0,
    ),
);

function setSort(nextSort: SortOption): void {
    const query = { ...route.query };
    if (nextSort === SortBy.Updated) {
        delete query.sort;
    }
    else {
        query.sort = nextSort;
    }
    void router.replace({ query });
}

function setLanguage(nextLanguage: string | null): void {
    const query = { ...route.query };
    if (!nextLanguage) {
        delete query.language;
    }
    else {
        query.language = nextLanguage;
    }
    void router.replace({ query });
}

function formatCommitCount(count: number): string {
    return count === 1 ? "1 commit" : `${formatNumber(count)} commits`;
}

function formatRowIndex(index: number): string {
    return String(index + 1).padStart(2, "0");
}

void repositoryStore.loadRepositories();

onBeforeUnmount(() => {
    repositoryStore.abortRepositoriesLoad();
});
</script>

<template>
    <div class="projectsContainer">
        <header class="pageHeader">
            <div class="titleLine">
                <FolderGit2
                    :size="24"
                    :stroke-width="2"
                    class="titleIcon"
                />
                <h1 class="pageTitle">Projects</h1>
            </div>

            <p
                v-if="hasLoadedList && !isListLoading && !listErrorMessage"
                class="indexSummary"
            >
                <template v-if="activeLanguage">
                    {{ formatNumber(visibleRepositories.length) }} of
                    {{ formatNumber(repositories.length) }} repos in
                    {{ activeLanguageLabel }}
                </template>
                <template v-else>
                    {{ formatNumber(repositories.length) }}
                    {{ repositories.length === 1 ? "repo" : "repos" }}
                    <span class="summaryDivider">/</span>
                    {{ formatNumber(totalVisibleCommits) }} commits
                    <template v-if="languageOptions.length > 0">
                        <span class="summaryDivider">/</span>
                        {{ formatNumber(languageOptions.length) }}
                        {{
                            languageOptions.length === 1
                                ? "language"
                                : "languages"
                        }}
                    </template>
                </template>
            </p>
        </header>

        <div
            v-if="
                hasLoadedList &&
                    !isListLoading &&
                    !listErrorMessage &&
                    repositories.length > 0
            "
            class="controlsBar"
        >
            <div class="sortGroup">
                <span class="controlLabel">sort</span>
                <div class="sortLinks">
                    <button
                        v-for="option in SORT_OPTIONS"
                        :key="option.value"
                        type="button"
                        class="sortLink"
                        :class="{ active: activeSort === option.value }"
                        @click="setSort(option.value)"
                    >
                        {{ option.label }}
                    </button>
                </div>
            </div>

            <selectMenu
                v-if="languageOptions.length > 0"
                v-model="selectedLanguage"
                :items="languageMenuItems"
                class="languageMenu"
            />
        </div>

        <ul v-if="isListLoading" class="repoList">
            <li
                v-for="row in SKELETON_ROWS"
                :key="row"
                class="skeletonRow"
            >
                <skeletonBlock width="12rem" height="1.05rem" />
                <skeletonBlock width="68%" height="0.85rem" />
                <skeletonBlock width="16rem" height="0.75rem" />
            </li>
        </ul>

        <div v-else-if="listErrorMessage" class="errorPanel">
            <p class="errorText">{{ listErrorMessage }}</p>
            <button
                v-if="canRetryList"
                type="button"
                class="retryButton"
                @click="repositoryStore.loadRepositories(true)"
            >
                <RotateCw :size="15" :stroke-width="2" />
                <span>Retry</span>
            </button>
        </div>

        <p
            v-else-if="hasLoadedList && repositories.length === 0"
            class="emptyState"
        >
            No repositories yet.
        </p>

        <div
            v-else-if="hasLoadedList && visibleRepositories.length === 0"
            class="emptyState"
        >
            <span>No repositories in {{ activeLanguage }}.</span>
            <button
                type="button"
                class="clearButton"
                @click="setLanguage(null)"
            >
                Show all
            </button>
        </div>

        <ul v-else-if="hasLoadedList" class="repoList">
            <li
                v-for="(repo, index) in visibleRepositories"
                :key="repo.id"
                class="repoItem"
            >
                <RouterLink
                    :to="{
                        name: Routes.ProjectDossier,
                        params: { repo: repo.slug },
                    }"
                    class="repoRow"
                    :class="{ pinned: repo.isPinned }"
                >
                    <span class="rowIndex">{{ formatRowIndex(index) }}</span>

                    <div class="rowBody">
                        <div class="rowHeader">
                            <span class="repoName">{{ repo.name }}</span>
                            <span v-if="repo.isPinned" class="pinnedTag">
                                <Pin :size="11" :stroke-width="2.25" />
                                <span>pinned</span>
                            </span>
                            <span v-if="repo.isArchived" class="archivedTag">
                                archived
                            </span>
                        </div>

                        <p v-if="repo.description" class="repoDescription">
                            {{ repo.description }}
                        </p>

                        <ul v-if="repo.topics.length > 0" class="topicList">
                            <li
                                v-for="topic in repo.topics.slice(
                                    0,
                                    MAX_TOPICS,
                                )"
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
                                updated {{ formatRelativeTime(repo.pushedAt) }}
                            </time>
                        </div>
                    </div>

                    <ArrowUpRight
                        :size="16"
                        :stroke-width="2"
                        class="rowArrow"
                    />
                </RouterLink>
            </li>
        </ul>
    </div>
</template>

<style scoped lang="scss">
.projectsContainer {
    width: 100%;
    max-width: var(--uw-breakpoint-lg);
    margin: 0 auto;
    padding: 1.5rem 16px 3rem;
    box-sizing: border-box;
    container-type: inline-size;
    container-name: projects;

    @media (min-width: 40rem) {
        padding: 2.25rem 24px 4rem;
    }
}

.pageHeader {
    display: flex;
    flex-direction: column;
    gap: 0.65rem;
    margin-bottom: 1.25rem;
}

.titleLine {
    display: inline-flex;
    align-items: center;
    gap: 0.6rem;
}

.titleIcon {
    color: var(--uw-brand-solid);
    flex-shrink: 0;
}

.pageTitle {
    margin: 0;
    font-family: var(--uw-font-display, var(--uw-font-sans));
    font-size: clamp(1.5rem, 3.5vw, 2rem);
    font-weight: 700;
    letter-spacing: -0.02em;
    line-height: 1.15;
    color: var(--uw-fg-heading);
}

.indexSummary {
    margin: 0;
    padding-left: 0.75rem;
    border-left: 2px solid var(--uw-brand-solid);
    font-family: var(--uw-font-mono, monospace);
    font-size: var(--uw-font-size-xs);
    color: var(--uw-fg-muted);
    font-variant-numeric: tabular-nums;
}

.summaryDivider {
    margin: 0 0.45rem;
    color: var(--uw-border-strong);
}

.controlsBar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem 1.25rem;
    padding: 0.55rem 0.9rem;
    margin-bottom: 1.125rem;
    background: var(--uw-bg-surface);
    border: 2px solid var(--uw-border-default);
    border-radius: var(--uw-radius-md);
}

.sortGroup {
    display: flex;
    align-items: center;
    gap: 0.85rem;
    min-width: 0;
}

.controlLabel {
    font-family: var(--uw-font-mono, monospace);
    font-size: var(--uw-font-size-xs);
    color: var(--uw-fg-subtle);
    user-select: none;
}

.sortLinks {
    display: inline-flex;
    align-items: center;
    gap: 0.9rem;
}

.sortLink {
    padding: 0.4rem 0;
    font-family: var(--uw-font-sans);
    font-size: var(--uw-font-size-sm);
    font-weight: var(--uw-font-weight-medium);
    color: var(--uw-fg-muted);
    background: transparent;
    border: 0;
    border-bottom: 2px solid transparent;
    cursor: pointer;
    transition:
        color var(--uw-duration-fast) var(--uw-easing-standard),
        border-color var(--uw-duration-fast) var(--uw-easing-standard);

    &:hover {
        color: var(--uw-fg-heading);
    }

    &.active {
        color: var(--uw-fg-heading);
        border-bottom-color: var(--uw-brand-solid);
    }

    &:focus-visible {
        outline: 2px solid var(--uw-focus-ring);
        outline-offset: 2px;
        border-radius: var(--uw-radius-xs);
    }
}

.repoList {
    list-style: none;
    margin: 0;
    padding: 0;
    background: var(--uw-bg-surface);
    border: 1px solid var(--uw-border-default);
    border-radius: var(--uw-radius-md);
    overflow: hidden;
}

.repoItem,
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
    padding: 0.95rem 1.1rem;
}

.repoRow {
    display: flex;
    align-items: flex-start;
    gap: 0.9rem;
    padding: 1rem 1.15rem;
    color: inherit;
    text-decoration: none;
    transition:
        background-color var(--uw-duration-fast) var(--uw-easing-standard),
        box-shadow var(--uw-duration-fast) var(--uw-easing-standard);

    &.pinned {
        background: var(--uw-brand-bg);
        box-shadow: inset 3px 0 0 var(--uw-brand-solid);

        .rowIndex {
            color: var(--uw-brand-fg);
        }

        &:hover {
            background: var(--uw-brand-bg-hover);
            box-shadow: inset 3px 0 0 var(--uw-brand-solid-hover);
        }
    }

    &:hover {
        background: var(--uw-bg-surface-hover);
        box-shadow: inset 3px 0 0 var(--uw-brand-solid);

        .repoName {
            color: var(--uw-fg-link);
        }

        .rowIndex {
            color: var(--uw-brand-fg);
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

.rowIndex {
    flex-shrink: 0;
    padding-top: 0.15rem;
    font-family: var(--uw-font-mono, monospace);
    font-size: var(--uw-font-size-xs);
    color: var(--uw-fg-subtle);
    font-variant-numeric: tabular-nums;
    user-select: none;
    transition: color var(--uw-duration-fast) var(--uw-easing-standard);
}

.rowBody {
    display: flex;
    flex-direction: column;
    gap: 0.45rem;
    flex: 1;
    min-width: 0;
}

.rowHeader {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.45rem;
}

.repoName {
    font-family: var(--uw-font-display, var(--uw-font-sans));
    font-size: 1.03125rem;
    font-weight: var(--uw-font-weight-semibold);
    color: var(--uw-fg-heading);
    overflow-wrap: anywhere;
    transition: color var(--uw-duration-fast) var(--uw-easing-standard);
}

.pinnedTag {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    font-family: var(--uw-font-mono, monospace);
    font-size: 0.7rem;
    line-height: 1.2;
    padding: 0.1rem 0.4rem;
    color: var(--uw-brand-fg);
    background: var(--uw-bg-surface);
    border: 1px solid var(--uw-brand-border);
    border-radius: var(--uw-radius-xs);
    flex-shrink: 0;
}

.archivedTag {
    font-family: var(--uw-font-mono, monospace);
    font-size: 0.7rem;
    line-height: 1.2;
    padding: 0.1rem 0.35rem;
    color: var(--uw-warning-fg);
    background: var(--uw-warning-bg);
    border: 1px solid var(--uw-warning-border);
    border-radius: var(--uw-radius-xs);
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
    margin: 0.1rem 0 0;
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
    gap: 0.3rem 0.9rem;
    margin-top: 0.15rem;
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
}

.rowArrow {
    flex-shrink: 0;
    margin-top: 0.15rem;
    color: var(--uw-fg-subtle);
    transition:
        color var(--uw-duration-fast) var(--uw-easing-standard),
        transform var(--uw-duration-fast) var(--uw-easing-standard);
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

.emptyState {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.75rem;
    margin: 0;
    padding: 1.1rem;
    font-family: var(--uw-font-mono, monospace);
    font-size: var(--uw-font-size-sm);
    color: var(--uw-fg-muted);
    background: var(--uw-bg-subtle);
    border: 1px solid var(--uw-border-subtle);
    border-radius: var(--uw-radius-md);
    overflow-wrap: anywhere;
}

.clearButton {
    padding: 0;
    font-family: inherit;
    font-size: inherit;
    color: var(--uw-fg-link);
    background: transparent;
    border: 0;
    cursor: pointer;

    &:hover {
        text-decoration: underline;
    }

    &:focus-visible {
        outline: 2px solid var(--uw-focus-ring);
        outline-offset: 2px;
        border-radius: var(--uw-radius-xs);
    }
}

@container projects (max-width: 34rem) {
    .controlsBar {
        flex-direction: column;
        align-items: stretch;
        gap: 0.65rem;
        padding: 0.65rem 0.8rem;
    }

    .sortGroup {
        justify-content: space-between;
    }

    .languageMenu {
        width: 100%;
    }

    .rowIndex,
    .rowArrow {
        display: none;
    }

    .repoRow,
    .skeletonRow {
        padding: 0.85rem 0.9rem;
    }
}

@media (prefers-reduced-motion: reduce) {
    .sortLink,
    .repoRow,
    .rowIndex,
    .repoName,
    .rowArrow {
        transition: none;
    }
}
</style>
