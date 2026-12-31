<script setup lang="ts">
import { ArrowUpRight, FileText, GitBranch } from "@lucide/vue";
import { computed } from "vue";
import type { RepositoryDossier } from "../../api/repositoryTypes";
import { formatNumber, formatShortDate } from "../../utils/formatters";
import { sanitizeExternalUrl } from "../../utils/url";

const props = defineProps<{ dossier: RepositoryDossier }>();

const safeRepoUrl = computed(() => sanitizeExternalUrl(props.dossier.url));
const metadataItems = computed(() => [
    {
        label: "Default branch",
        value: props.dossier.defaultBranch,
        isBranch: true,
    },
    {
        label: "Primary language",
        value: props.dossier.primaryLanguage ?? "Not specified",
    },
    {
        label: "License",
        value: props.dossier.licenseSpdx ?? "No license",
    },
    {
        label: "Forks",
        value: formatNumber(props.dossier.forksCount),
    },
    {
        label: "Open issues",
        value: formatNumber(props.dossier.openIssuesCount),
    },
    {
        label: "Created",
        value: formatShortDate(props.dossier.githubCreatedAt),
    },
    {
        label: "Last updated",
        value: formatShortDate(props.dossier.githubUpdatedAt),
    },
    {
        label: "Last pushed",
        value: formatShortDate(props.dossier.pushedAt),
    },
]);
</script>

<template>
    <section class="metadataSection">
        <div class="sectionHeader">
            <h2 class="sectionTitle">
                <FileText
                    :size="18"
                    :stroke-width="2"
                    class="sectionIcon"
                    aria-hidden="true"
                />
                <span>Repository overview</span>
            </h2>
        </div>

        <div class="metadataCard">
            <div class="noticeRow">
                <p class="noticeText">
                    This repository has no README on GitHub.
                </p>

                <a
                    v-if="safeRepoUrl"
                    :href="safeRepoUrl"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="browseLink"
                >
                    <span>Browse files on GitHub</span>
                    <ArrowUpRight
                        :size="14"
                        :stroke-width="2"
                        aria-hidden="true"
                    />
                </a>
            </div>

            <p v-if="dossier.description" class="descriptionText">
                {{ dossier.description }}
            </p>
            <p v-else class="descriptionFallback">
                No description provided.
            </p>

            <dl class="metadataGrid">
                <div
                    v-for="item in metadataItems"
                    :key="item.label"
                    class="metadataItem"
                >
                    <dt class="metadataLabel">{{ item.label }}</dt>
                    <dd class="metadataValue">
                        <GitBranch
                            v-if="item.isBranch"
                            :size="13"
                            :stroke-width="2"
                            class="branchIcon"
                            aria-hidden="true"
                        />
                        <span>{{ item.value }}</span>
                    </dd>
                </div>
            </dl>

            <ul v-if="dossier.topics.length > 0" class="topicList">
                <li
                    v-for="topic in dossier.topics"
                    :key="topic"
                    class="topicChip"
                >
                    {{ topic }}
                </li>
            </ul>
        </div>
    </section>
</template>

<style scoped lang="scss">
.metadataSection {
    width: 100%;
    min-width: 0;
    container-type: inline-size;
    container-name: metadataFallback;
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

.metadataCard {
    display: flex;
    flex-direction: column;
    gap: 1rem;
    background: var(--uw-bg-canvas);
    border: 1px solid var(--uw-border-default);
    border-radius: var(--uw-radius-md);
    padding: 1.125rem 1rem;
    min-width: 0;

    @media (min-width: 40rem) {
        padding: 1.5rem 1.75rem;
    }
}

.noticeRow {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem 1rem;
    padding-bottom: 0.875rem;
    border-bottom: 1px solid var(--uw-border-subtle);
}

.noticeText {
    margin: 0;
    font-family: var(--uw-font-mono, monospace);
    font-size: var(--uw-font-size-xs);
    color: var(--uw-fg-muted);
}

.browseLink {
    display: inline-flex;
    align-items: center;
    gap: 0.3rem;
    font-family: var(--uw-font-mono, monospace);
    font-size: var(--uw-font-size-xs);
    color: var(--uw-fg-link);
    text-decoration: none;
    transition: color var(--uw-duration-fast) var(--uw-easing-standard);

    &:hover {
        color: var(--uw-fg-link-hover);
        text-decoration: underline;
    }

    &:focus-visible {
        outline: 2px solid var(--uw-focus-ring);
        outline-offset: 2px;
        border-radius: var(--uw-radius-xs);
    }
}

.descriptionText,
.descriptionFallback {
    margin: 0;
    font-size: var(--uw-font-size-sm);
    line-height: 1.6;
}

.descriptionText {
    color: var(--uw-fg-default);
}

.descriptionFallback {
    color: var(--uw-fg-muted);
    font-style: italic;
}

.metadataGrid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(11rem, 1fr));
    gap: 0.75rem;
    margin: 0;
}

.metadataItem {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    padding: 0.7rem 0.85rem;
    background: var(--uw-bg-surface);
    border: 1px solid var(--uw-border-subtle);
    border-radius: var(--uw-radius-sm);
    min-width: 0;
}

.metadataLabel {
    font-family: var(--uw-font-mono, monospace);
    font-size: var(--uw-font-size-xs);
    color: var(--uw-fg-muted);
}

.metadataValue {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    margin: 0;
    font-family: var(--uw-font-mono, monospace);
    font-size: var(--uw-font-size-sm);
    font-weight: var(--uw-font-weight-medium);
    font-variant-numeric: tabular-nums;
    color: var(--uw-fg-heading);
    overflow-wrap: anywhere;
}

.branchIcon {
    color: var(--uw-brand-solid);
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

@container metadataFallback (max-width: 24rem) {
    .metadataGrid {
        grid-template-columns: 1fr;
    }

    .metadataItem {
        padding: 0.6rem 0.75rem;
    }
}
</style>
