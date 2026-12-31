<script setup lang="ts">
import { ArrowUpRight, GitCommitHorizontal } from "@lucide/vue";
import { computed } from "vue";
import type { RepositoryCommit } from "../../api/repositoryTypes";
import {
    formatNumber,
    formatRelativeTime,
    formatShortDate,
    shortSha,
} from "../../utils/formatters";
import { sanitizeExternalUrl } from "../../utils/url";

const MAX_COMMITS = 5;

const props = defineProps<{
    commits: RepositoryCommit[];
}>();

const visibleCommits = computed(() =>
    props.commits.slice(0, MAX_COMMITS).map((commit) => ({
        ...commit,
        safeUrl: sanitizeExternalUrl(commit.url),
    })),
);

function formatAuthor(commit: RepositoryCommit): string {
    return commit.authorLogin ? `@${commit.authorLogin}` : commit.authorName;
}
</script>

<template>
    <section class="commitSection">
        <div class="sectionHeader">
            <h2 class="sectionTitle">
                <GitCommitHorizontal
                    :size="18"
                    :stroke-width="2"
                    class="sectionIcon"
                    aria-hidden="true"
                />
                <span>Latest commits</span>
            </h2>

            <span class="sectionCount">{{ visibleCommits.length }}</span>
        </div>

        <p v-if="visibleCommits.length === 0" class="emptyState">
            No commits recorded yet.
        </p>

        <ul v-else class="commitList">
            <li
                v-for="commit in visibleCommits"
                :key="commit.sha"
                class="commitItem"
            >
                <div class="commitMain">
                    <a
                        v-if="commit.safeUrl"
                        :href="commit.safeUrl"
                        :title="commit.messageHeadline"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="commitTitleLink"
                    >
                        <code class="commitSha">{{ shortSha(commit.sha) }}</code>
                        <span class="commitMessage">
                            {{ commit.messageHeadline }}
                        </span>
                        <ArrowUpRight
                            :size="14"
                            :stroke-width="2"
                            class="externalIcon"
                            aria-hidden="true"
                        />
                    </a>

                    <span
                        v-else
                        :title="commit.messageHeadline"
                        class="commitTitleText"
                    >
                        <code class="commitSha">{{ shortSha(commit.sha) }}</code>
                        <span class="commitMessage">
                            {{ commit.messageHeadline }}
                        </span>
                    </span>

                    <div class="commitMeta">
                        <span>{{ formatAuthor(commit) }}</span>
                        <time
                            :datetime="commit.committedAt"
                            :title="formatShortDate(commit.committedAt)"
                        >
                            {{ formatRelativeTime(commit.committedAt) }}
                        </time>
                    </div>
                </div>

                <div class="diffStats">
                    <span class="srOnly">
                        {{ formatNumber(commit.additions) }} additions,
                        {{ formatNumber(commit.deletions) }} deletions
                    </span>
                    <span class="additions" aria-hidden="true">
                        +{{ formatNumber(commit.additions) }}
                    </span>
                    <span class="deletions" aria-hidden="true">
                        -{{ formatNumber(commit.deletions) }}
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

.commitSection {
    display: flex;
    flex-direction: column;
    width: 100%;
    height: 100%;
    min-width: 0;
    container-type: inline-size;
    container-name: commitList;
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

.commitList {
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

.commitItem {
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

.commitMain {
    min-width: 0;
    flex: 1;
}

.commitTitleLink,
.commitTitleText {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    max-width: 100%;
    color: var(--uw-fg-heading);
    font-size: var(--uw-font-size-sm);
    font-weight: var(--uw-font-weight-medium);
    line-height: 1.4;
}

.commitTitleLink {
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

.commitSha {
    flex-shrink: 0;
    font-family: var(--uw-font-mono, monospace);
    font-size: var(--uw-font-size-xs);
    color: var(--uw-fg-muted);
    background: var(--uw-bg-subtle);
    border: 1px solid var(--uw-border-subtle);
    border-radius: var(--uw-radius-xs);
    padding: 0.05rem 0.375rem;
}

.commitMessage {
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

.commitMeta {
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

@container commitList (max-width: 21rem) {
    .commitItem {
        flex-direction: column;
        align-items: stretch;
        gap: 0.5rem;
        padding: 0.75rem 0.875rem;
    }

    .commitMain {
        flex: none;
        width: 100%;
    }

    .diffStats {
        padding-top: 0;
    }
}
</style>
