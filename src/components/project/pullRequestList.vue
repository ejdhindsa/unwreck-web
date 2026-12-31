<script setup lang="ts">
import { ArrowUpRight, GitMerge } from "@lucide/vue";
import { computed } from "vue";
import type { RepositoryPullRequest } from "../../api/repositoryTypes";
import {
    formatNumber,
    formatRelativeTime,
    formatShortDate,
} from "../../utils/formatters";
import { sanitizeExternalUrl } from "../../utils/url";

const MAX_PULL_REQUESTS = 10;

const props = defineProps<{
    pullRequests: RepositoryPullRequest[];
}>();

const visiblePullRequests = computed(() =>
    props.pullRequests.slice(0, MAX_PULL_REQUESTS).map((pr) => ({
        ...pr,
        safeUrl: sanitizeExternalUrl(pr.url),
    })),
);

function formatFileLabel(count: number): string {
    return count === 1 ? "1 file" : `${formatNumber(count)} files`;
}
</script>

<template>
    <section class="prSection">
        <div class="sectionHeader">
            <h2 class="sectionTitle">
                <GitMerge
                    :size="18"
                    :stroke-width="2"
                    class="sectionIcon"
                    aria-hidden="true"
                />
                <span>Merged pull requests</span>
            </h2>

            <span class="sectionCount">{{ visiblePullRequests.length }}</span>
        </div>

        <p v-if="visiblePullRequests.length === 0" class="emptyState">
            No merged pull requests yet.
        </p>

        <ul v-else class="prList">
            <li
                v-for="pr in visiblePullRequests"
                :key="pr.id"
                class="prItem"
            >
                <div class="prMain">
                    <a
                        v-if="pr.safeUrl"
                        :href="pr.safeUrl"
                        :title="pr.title"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="prTitleLink"
                    >
                        <span class="prNumber">#{{ pr.number }}</span>
                        <span class="prTitle">{{ pr.title }}</span>
                        <ArrowUpRight
                            :size="14"
                            :stroke-width="2"
                            class="externalIcon"
                            aria-hidden="true"
                        />
                    </a>

                    <span v-else :title="pr.title" class="prTitleText">
                        <span class="prNumber">#{{ pr.number }}</span>
                        <span class="prTitle">{{ pr.title }}</span>
                    </span>

                    <div class="prMeta">
                        <span v-if="pr.authorLogin">@{{ pr.authorLogin }}</span>
                        <span>{{ formatFileLabel(pr.changedFiles) }}</span>
                        <time
                            :datetime="pr.mergedAt"
                            :title="formatShortDate(pr.mergedAt)"
                        >
                            merged {{ formatRelativeTime(pr.mergedAt) }}
                        </time>
                    </div>
                </div>

                <div class="diffStats">
                    <span class="srOnly">
                        {{ formatNumber(pr.additions) }} additions,
                        {{ formatNumber(pr.deletions) }} deletions
                    </span>
                    <span class="additions" aria-hidden="true">
                        +{{ formatNumber(pr.additions) }}
                    </span>
                    <span class="deletions" aria-hidden="true">
                        -{{ formatNumber(pr.deletions) }}
                    </span>
                </div>
            </li>
        </ul>
    </section>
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

.prSection {
    display: flex;
    flex-direction: column;
    width: 100%;
    height: 100%;
    min-width: 0;
    container-type: inline-size;
    container-name: prList;
}

.sectionHeader {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    margin-bottom: 0.65rem;
    flex-shrink: 0;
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

.sectionCount {
    font-family: var(--uw-font-mono, monospace);
    font-size: var(--uw-font-size-xs);
    font-variant-numeric: tabular-nums;
    color: var(--uw-fg-muted);
    background: var(--uw-bg-subtle);
    border: 1px solid var(--uw-border-subtle);
    border-radius: var(--uw-radius-xs);
    padding: 0.125rem 0.5rem;
}

.emptyState {
    flex: 1;
    margin: 0;
    padding: 1rem;
    font-family: var(--uw-font-mono, monospace);
    font-size: var(--uw-font-size-sm);
    color: var(--uw-fg-muted);
    background: var(--uw-bg-subtle);
    border: 1px solid var(--uw-border-subtle);
    border-radius: var(--uw-radius-md);
    box-sizing: border-box;
}

.prList {
    flex: 1;
    list-style: none;
    margin: 0;
    padding: 0;
    background: var(--uw-bg-surface);
    border: 1px solid var(--uw-border-default);
    border-radius: var(--uw-radius-md);
    overflow: hidden;
    box-sizing: border-box;

    @media (min-width: 52rem) {
        max-height: 20rem;
        overflow-y: auto;
        scrollbar-gutter: stable;
        scrollbar-width: thin;
        scrollbar-color: var(--uw-border-strong) transparent;
    }
}

.prItem {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 0.875rem;
    padding: 0.7rem 0.9rem;
    border-bottom: 1px solid var(--uw-border-subtle);

    &:last-child {
        border-bottom: 0;
    }
}

.prMain {
    min-width: 0;
    flex: 1;
}

.prTitleLink,
.prTitleText {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    max-width: 100%;
    color: var(--uw-fg-heading);
    font-size: var(--uw-font-size-sm);
    font-weight: var(--uw-font-weight-medium);
    line-height: 1.4;
}

.prTitleLink {
    text-decoration: none;
    transition: color var(--uw-duration-fast) var(--uw-easing-standard);

    &:hover {
        color: var(--uw-fg-link);

        .externalIcon {
            color: var(--uw-fg-link);
        }
    }

    &:focus-visible {
        outline: 2px solid var(--uw-focus-ring);
        outline-offset: 2px;
        border-radius: var(--uw-radius-xs);
    }
}

.prNumber {
    flex-shrink: 0;
    font-family: var(--uw-font-mono, monospace);
    font-size: var(--uw-font-size-xs);
    color: var(--uw-fg-muted);
    font-variant-numeric: tabular-nums;
}

.prTitle {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.externalIcon {
    flex-shrink: 0;
    color: var(--uw-fg-muted);
    transition: color var(--uw-duration-fast) var(--uw-easing-standard);
}

.prMeta {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.25rem 0.75rem;
    margin-top: 0.3rem;
    font-family: var(--uw-font-mono, monospace);
    font-size: var(--uw-font-size-xs);
    color: var(--uw-fg-muted);
}

.diffStats {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    flex-shrink: 0;
    font-family: var(--uw-font-mono, monospace);
    font-size: var(--uw-font-size-xs);
    font-weight: var(--uw-font-weight-semibold);
    font-variant-numeric: tabular-nums;
    padding-top: 0.15rem;
}

.additions {
    color: var(--uw-success-fg);
}

.deletions {
    color: var(--uw-danger-fg);
}

@container prList (max-width: 21rem) {
    .prItem {
        flex-direction: column;
        align-items: stretch;
        gap: 0.5rem;
        padding: 0.75rem 0.875rem;
    }

    .prMain {
        flex: none;
        width: 100%;
    }

    .diffStats {
        padding-top: 0;
    }
}
</style>
