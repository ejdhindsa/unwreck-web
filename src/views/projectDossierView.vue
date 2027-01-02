<script setup lang="ts">
import {
    ArrowUpRight,
    BookOpen,
    Globe,
    RotateCw,
    Scale,
    Star,
} from "@lucide/vue";
import { storeToRefs } from "pinia";
import { computed, onBeforeUnmount, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import archivedBanner from "../components/project/archivedBanner.vue";
import commitFallbackList from "../components/project/commitFallbackList.vue";
import projectDossierSkeleton from "../components/project/projectDossierSkeleton.vue";
import projectMetadataFallback from "../components/project/projectMetadataFallback.vue";
import pullRequestList from "../components/project/pullRequestList.vue";
import readmeRenderer from "../components/project/readmeRenderer.vue";
import { Routes } from "../router/routes";
import { useRepositoryStore } from "../stores/repositoryStore";
import notFoundView from "./notFoundView.vue";
import {
    formatNumber,
    formatRelativeTime,
    formatShortDate,
} from "../utils/formatters";
import {
    applyPageMeta,
    formatDossierDescription,
    NOT_FOUND_DESCRIPTION,
    NOT_FOUND_TITLE,
} from "../utils/pageMeta";
import { sanitizeExternalUrl } from "../utils/url";

const SKELETON_REVEAL_DELAY_MS = 150;
const MAX_PULL_REQUESTS = 10;
const MAX_COMMITS = 5;

const DossierTab = {
    Overview: "overview",
    PullRequests: "prs",
    Commits: "commits",
} as const;
type DossierTabValue = (typeof DossierTab)[keyof typeof DossierTab];

const route = useRoute();
const router = useRouter();
const repositoryStore = useRepositoryStore();
const { isLoading, dossier, errorMessage, canRetry, isNotFound } =
    storeToRefs(repositoryStore);

const showSkeleton = ref(false);
const activeMobileTab = ref<DossierTabValue>(DossierTab.Overview);
let skeletonTimer: ReturnType<typeof setTimeout> | null = null;

const hasReadme = computed(() =>
    Boolean(dossier.value?.readmeMarkdown?.trim()),
);
const safeRepoUrl = computed(() => sanitizeExternalUrl(dossier.value?.url));
const safeHomepageUrl = computed(() =>
    sanitizeExternalUrl(dossier.value?.homepageUrl),
);
const displayedPrCount = computed(() =>
    Math.min(dossier.value?.pullRequests.length ?? 0, MAX_PULL_REQUESTS),
);
const displayedCommitCount = computed(() =>
    Math.min(dossier.value?.commits.length ?? 0, MAX_COMMITS),
);

function clearSkeletonTimer(): void {
    if (skeletonTimer !== null) {
        clearTimeout(skeletonTimer);
        skeletonTimer = null;
    }
}

function normalizeSlug(param: string | string[] | undefined): string {
    return (Array.isArray(param) ? (param[0] ?? "") : (param ?? "")).trim();
}

async function syncDossier(
    requestedSlug: string,
    force = false,
): Promise<void> {
    await repositoryStore.loadDossier(requestedSlug, force);

    if (normalizeSlug(route.params.repo) !== requestedSlug) {
        return;
    }

    const canonicalSlug = repositoryStore.dossier?.slug;
    if (canonicalSlug && canonicalSlug !== requestedSlug) {
        void router.replace({
            name: Routes.ProjectDossier,
            params: {
                repo: canonicalSlug,
            },
            query: route.query,
            hash: route.hash,
        });
    }
}

function retryLoad(): void {
    void syncDossier(normalizeSlug(route.params.repo), true);
}

watch(
    () => route.params.repo,
    (nextRepo) => {
        void syncDossier(normalizeSlug(nextRepo));
    },
    { immediate: true },
);

watch(
    [isLoading, () => route.params.repo],
    ([loading]) => {
        clearSkeletonTimer();

        if (!loading) {
            showSkeleton.value = false;
            return;
        }

        showSkeleton.value = false;
        skeletonTimer = setTimeout(() => {
            skeletonTimer = null;
            if (isLoading.value) {
                showSkeleton.value = true;
            }
        }, SKELETON_REVEAL_DELAY_MS);
    },
    { immediate: true },
);

watch(
    () => dossier.value?.id,
    () => {
        activeMobileTab.value = DossierTab.Overview;
    },
    { immediate: true },
);

watch(
    [dossier, isLoading, isNotFound, () => route.fullPath],
    ([currentDossier, loading, notFound]) => {
        if (route.name !== Routes.ProjectDossier || loading) {
            return;
        }

        if (notFound) {
            applyPageMeta({
                title: NOT_FOUND_TITLE,
                description: NOT_FOUND_DESCRIPTION,
                canonicalPath: null,
            });
            return;
        }

        if (currentDossier) {
            applyPageMeta({
                title: currentDossier.name,
                description: formatDossierDescription(
                    currentDossier.name,
                    currentDossier.description,
                ),
                canonicalPath: `/projects/${encodeURIComponent(currentDossier.slug)}`,
            });
        }
    },
    { immediate: true, flush: "post" },
);

onBeforeUnmount(() => {
    clearSkeletonTimer();
    repositoryStore.abortDossierLoad();
});
</script>

<template>
    <notFoundView v-if="!isLoading && isNotFound" />

    <div v-else class="dossierContainer">
        <projectDossierSkeleton v-if="isLoading && showSkeleton" />

        <div
            v-else-if="isLoading"
            class="loadingPlaceholder"
            aria-hidden="true"
        />

        <div
            v-else-if="errorMessage || !dossier"
            class="errorPanel"
            role="alert"
        >
            <p class="errorText">
                {{ errorMessage ?? "Repository not found." }}
            </p>
            <button
                v-if="canRetry"
                type="button"
                class="retryButton"
                @click="retryLoad"
            >
                <RotateCw :size="15" :stroke-width="2" aria-hidden="true" />
                <span>Retry</span>
            </button>
        </div>

        <div v-else class="dossierContent">
            <archivedBanner v-if="dossier.isArchived" />

            <header class="dossierHeader">
                <div class="titleRow">
                    <h1 class="repoName">{{ dossier.name }}</h1>

                    <div
                        v-if="safeRepoUrl || safeHomepageUrl"
                        class="headerLinks"
                    >
                        <a
                            v-if="safeRepoUrl"
                            :href="safeRepoUrl"
                            target="_blank"
                            rel="noopener noreferrer"
                            class="headerLink"
                        >
                            <span>GitHub</span>
                            <ArrowUpRight
                                :size="15"
                                :stroke-width="2"
                                aria-hidden="true"
                            />
                        </a>

                        <a
                            v-if="safeHomepageUrl"
                            :href="safeHomepageUrl"
                            target="_blank"
                            rel="noopener noreferrer"
                            class="headerLink"
                        >
                            <Globe
                                :size="15"
                                :stroke-width="2"
                                aria-hidden="true"
                            />
                            <span>Website</span>
                            <ArrowUpRight
                                :size="15"
                                :stroke-width="2"
                                aria-hidden="true"
                            />
                        </a>
                    </div>
                </div>

                <p v-if="dossier.description" class="repoDescription">
                    {{ dossier.description }}
                </p>

                <div class="metaStrip">
                    <span v-if="dossier.primaryLanguage" class="metaItem">
                        <span
                            v-if="dossier.primaryLanguageColor"
                            class="languageDot"
                            :style="{
                                backgroundColor: dossier.primaryLanguageColor,
                            }"
                            aria-hidden="true"
                        />
                        <span>{{ dossier.primaryLanguage }}</span>
                    </span>

                    <span class="metaItem">
                        <Star :size="14" :stroke-width="2" aria-hidden="true" />
                        <span>
                            {{ formatNumber(dossier.starsCount) }}
                            <span class="srOnly">
                                {{
                                    dossier.starsCount === 1 ? "star" : "stars"
                                }}
                            </span>
                        </span>
                    </span>

                    <span class="metaItem">
                        {{ formatNumber(dossier.totalCommitCount) }} commits
                    </span>

                    <span class="metaItem">
                        {{ formatNumber(dossier.mergedPrCount) }} merged PRs
                    </span>

                    <span v-if="dossier.licenseSpdx" class="metaItem">
                        <Scale
                            :size="14"
                            :stroke-width="2"
                            aria-hidden="true"
                        />
                        <span>{{ dossier.licenseSpdx }}</span>
                    </span>

                    <span class="metaItem">
                        pushed
                        <time
                            :datetime="dossier.pushedAt"
                            :title="formatShortDate(dossier.pushedAt)"
                        >
                            {{ formatRelativeTime(dossier.pushedAt) }}
                        </time>
                    </span>
                </div>

                <ul v-if="dossier.topics.length > 0" class="topicList">
                    <li
                        v-for="topic in dossier.topics"
                        :key="topic"
                        class="topicChip"
                    >
                        {{ topic }}
                    </li>
                </ul>
            </header>

            <div
                class="mobileTabs"
                role="group"
                aria-label="Dossier sections"
            >
                <button
                    type="button"
                    class="mobileTab"
                    :class="{ active: activeMobileTab === DossierTab.Overview }"
                    :aria-pressed="activeMobileTab === DossierTab.Overview"
                    @click="activeMobileTab = DossierTab.Overview"
                >
                    <span>{{ hasReadme ? "README" : "Overview" }}</span>
                </button>

                <button
                    type="button"
                    class="mobileTab"
                    :class="{
                        active: activeMobileTab === DossierTab.PullRequests,
                    }"
                    :aria-pressed="
                        activeMobileTab === DossierTab.PullRequests
                    "
                    @click="activeMobileTab = DossierTab.PullRequests"
                >
                    <span>PRs</span>
                    <span class="tabCount">{{ displayedPrCount }}</span>
                </button>

                <button
                    type="button"
                    class="mobileTab"
                    :class="{ active: activeMobileTab === DossierTab.Commits }"
                    :aria-pressed="activeMobileTab === DossierTab.Commits"
                    @click="activeMobileTab = DossierTab.Commits"
                >
                    <span>Commits</span>
                    <span class="tabCount">{{ displayedCommitCount }}</span>
                </button>
            </div>

            <div
                class="activityGrid"
                :class="{ mobileHidden: activeMobileTab === DossierTab.Overview }"
            >
                <div
                    class="activityColumn"
                    :class="{
                        mobileHidden:
                            activeMobileTab !== DossierTab.PullRequests,
                    }"
                >
                    <pullRequestList :pull-requests="dossier.pullRequests" />
                </div>

                <div
                    class="activityColumn"
                    :class="{
                        mobileHidden: activeMobileTab !== DossierTab.Commits,
                    }"
                >
                    <commitFallbackList :commits="dossier.commits" />
                </div>
            </div>

            <section
                v-if="hasReadme && dossier.readmeMarkdown"
                class="readmeSection"
                :class="{
                    mobileHidden: activeMobileTab !== DossierTab.Overview,
                }"
            >
                <div class="sectionHeader">
                    <h2 class="sectionTitle">
                        <BookOpen
                            :size="18"
                            :stroke-width="2"
                            class="sectionIcon"
                            aria-hidden="true"
                        />
                        <span>README</span>
                    </h2>
                </div>

                <div class="readmeCard">
                    <readmeRenderer :markdown="dossier.readmeMarkdown" />
                </div>
            </section>

            <projectMetadataFallback
                v-else
                :dossier="dossier"
                :class="{
                    mobileHidden: activeMobileTab !== DossierTab.Overview,
                }"
            />
        </div>
    </div>
</template>

<style scoped lang="scss">
.srOnly {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
    border: 0;
}

.dossierContainer {
    width: 100%;
    max-width: var(--uw-breakpoint-xl);
    margin: 0 auto;
    padding: 1.5rem 16px 3rem;
    box-sizing: border-box;
    container-type: inline-size;
    container-name: dossier;

    @media (min-width: 40rem) {
        padding: 2rem 24px 4rem;
    }
}

.loadingPlaceholder {
    min-height: 24rem;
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
    font-weight: var(--uw-font-weight-medium);
    padding: 0.45rem 0.8rem;
    color: var(--uw-fg-heading);
    background: var(--uw-bg-subtle);
    border: 1px solid var(--uw-border-control);
    border-radius: var(--uw-radius-sm);
    cursor: pointer;
    transition:
        background-color var(--uw-duration-fast) var(--uw-easing-standard),
        border-color var(--uw-duration-fast) var(--uw-easing-standard);

    &:hover {
        background: var(--uw-bg-surface-hover);
    }

    &:focus-visible {
        outline: 2px solid var(--uw-focus-ring);
        outline-offset: 2px;
    }
}

.dossierContent {
    display: flex;
    flex-direction: column;
    gap: 1.75rem;
    min-width: 0;
}

.dossierHeader {
    display: flex;
    flex-direction: column;
    gap: 0.875rem;
    padding-bottom: 1.5rem;
    border-bottom: 1px solid var(--uw-border-subtle);
}

.titleRow {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: flex-start;
    gap: 0.75rem 1rem;
}

.repoName {
    font-family: var(--uw-font-display, var(--uw-font-sans));
    font-size: clamp(1.5rem, 3.5vw, 2rem);
    font-weight: 700;
    letter-spacing: -0.02em;
    line-height: 1.15;
    color: var(--uw-fg-heading);
    margin: 0;
    overflow-wrap: anywhere;
}

.headerLinks {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
}

.headerLink {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    font-family: var(--uw-font-mono, monospace);
    font-size: var(--uw-font-size-xs);
    padding: 0.4rem 0.7rem;
    color: var(--uw-fg-default);
    background: var(--uw-bg-surface);
    border: 1px solid var(--uw-border-default);
    border-radius: var(--uw-radius-sm);
    text-decoration: none;
    transition:
        color var(--uw-duration-fast) var(--uw-easing-standard),
        border-color var(--uw-duration-fast) var(--uw-easing-standard);

    &:hover {
        color: var(--uw-fg-link);
        border-color: var(--uw-brand-border);
    }

    &:focus-visible {
        outline: 2px solid var(--uw-focus-ring);
        outline-offset: 2px;
    }
}

.repoDescription {
    margin: 0;
    font-size: 0.9375rem;
    line-height: 1.6;
    color: var(--uw-fg-muted);
    max-width: 56rem;
}

.metaStrip {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem 1rem;
    padding: 0.7rem 0.95rem;
    background: var(--uw-bg-surface);
    border: 2px solid var(--uw-border-default);
    border-radius: var(--uw-radius-md);
    font-family: var(--uw-font-mono, monospace);
    font-size: var(--uw-font-size-xs);
    color: var(--uw-fg-muted);
}

.metaItem {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    font-variant-numeric: tabular-nums;
}

.languageDot {
    width: 0.55rem;
    height: 0.55rem;
    border-radius: 50%;
    flex-shrink: 0;
}

.topicList {
    list-style: none;
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
    margin: 0;
    padding: 0;
}

.topicChip {
    font-family: var(--uw-font-mono, monospace);
    font-size: var(--uw-font-size-xs);
    color: var(--uw-fg-muted);
    background: var(--uw-bg-subtle);
    border: 1px solid var(--uw-border-subtle);
    border-radius: var(--uw-radius-xs);
    padding: 0.15rem 0.5rem;
}

.mobileTabs {
    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: 1fr;
    gap: 0.25rem;
    padding: 0.25rem;
    background: var(--uw-bg-subtle);
    border: 1px solid var(--uw-border-default);
    border-radius: var(--uw-radius-md);

    @media (min-width: 52rem) {
        display: none;
    }
}

.mobileTab {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.4rem;
    min-height: 2.35rem;
    padding: 0.4rem 0.6rem;
    font-family: var(--uw-font-mono, monospace);
    font-size: var(--uw-font-size-xs);
    font-weight: var(--uw-font-weight-medium);
    color: var(--uw-fg-muted);
    background: transparent;
    border: 1px solid transparent;
    border-radius: var(--uw-radius-sm);
    cursor: pointer;
    transition:
        background-color var(--uw-duration-fast) var(--uw-easing-standard),
        color var(--uw-duration-fast) var(--uw-easing-standard),
        border-color var(--uw-duration-fast) var(--uw-easing-standard);

    &:hover {
        color: var(--uw-fg-heading);
    }

    &.active {
        background: var(--uw-bg-surface);
        color: var(--uw-fg-heading);
        border-color: var(--uw-border-default);
        box-shadow: var(--uw-shadow-sm);
    }

    &:focus-visible {
        outline: 2px solid var(--uw-focus-ring);
        outline-offset: 2px;
    }
}

.tabCount {
    font-variant-numeric: tabular-nums;
    color: var(--uw-fg-muted);
    background: var(--uw-bg-subtle);
    border: 1px solid var(--uw-border-subtle);
    border-radius: var(--uw-radius-xs);
    padding: 0.05rem 0.35rem;
    font-size: 0.7rem;
}

.activityGrid {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 1.5rem;
    min-width: 0;

    @media (min-width: 52rem) {
        grid-template-columns: repeat(2, minmax(0, 1fr));
        align-items: stretch;
    }
}

.activityColumn {
    min-width: 0;
}

.readmeSection {
    width: 100%;
    min-width: 0;
}

.sectionHeader {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    margin-bottom: 0.65rem;
}

.sectionTitle {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    font-family: var(--uw-font-display, var(--uw-font-sans));
    font-size: 1.0625rem;
    font-weight: var(--uw-font-weight-bold);
    letter-spacing: var(--uw-letter-spacing-tight);
    color: var(--uw-fg-heading);
    margin: 0;
}

.sectionIcon {
    color: var(--uw-brand-solid);
    flex-shrink: 0;
}

.readmeCard {
    background: var(--uw-bg-canvas);
    border: 1px solid var(--uw-border-default);
    border-radius: var(--uw-radius-md);
    padding: 1.125rem 1rem;
    min-width: 0;

    @media (min-width: 40rem) {
        padding: 1.5rem 1.75rem;
    }
}

@media (max-width: 51.999rem) {
    .mobileHidden {
        display: none;
    }
}

@container dossier (max-width: 36rem) {
    .dossierContent {
        gap: 1.25rem;
    }

    .metaStrip {
        padding: 0.65rem 0.75rem;
    }
}
</style>
