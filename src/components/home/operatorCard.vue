<script setup lang="ts">
import { ArrowUpRight, Globe } from "@lucide/vue";
import { computed } from "vue";
import type { OperatorCard } from "../../api/overviewTypes";
import { sanitizeExternalUrl } from "../../utils/url";

const props = defineProps<{
    card: OperatorCard;
}>();

const safeWebsiteUrl = computed(() =>
    sanitizeExternalUrl(props.card.websiteUrl),
);
const safeGithubUrl = computed(() => sanitizeExternalUrl(props.card.githubUrl));
</script>

<template>
    <section class="operatorCard" aria-labelledby="operator-name">
        <div class="cardInner">
            <div class="identityBlock">
                <div class="nameRow">
                    <h1 id="operator-name" class="operatorName">
                        {{ card.name }}
                    </h1>
                    <span class="headlineDivider" aria-hidden="true">/</span>
                    <p class="operatorHeadline">{{ card.headline }}</p>
                </div>

                <p class="operatorSummary">{{ card.summary }}</p>
            </div>

            <nav
                v-if="safeWebsiteUrl || safeGithubUrl"
                class="operatorLinks"
                aria-label="Operator links"
            >
                <a
                    v-if="safeWebsiteUrl"
                    :href="safeWebsiteUrl"
                    target="_blank"
                    rel="noopener noreferrer me"
                    class="operatorLink"
                >
                    <Globe
                        :size="15"
                        :stroke-width="2"
                        class="linkIcon"
                        aria-hidden="true"
                    />
                    <span>Portfolio</span>
                    <ArrowUpRight
                        :size="14"
                        :stroke-width="2"
                        class="linkArrow"
                        aria-hidden="true"
                    />
                </a>

                <a
                    v-if="safeGithubUrl"
                    :href="safeGithubUrl"
                    target="_blank"
                    rel="noopener noreferrer me"
                    class="operatorLink"
                >
                    <svg
                        viewBox="0 0 24 24"
                        width="15"
                        height="15"
                        fill="currentColor"
                        class="linkIcon"
                        aria-hidden="true"
                    >
                        <path
                            d="M12 0.5C5.65 0.5 0.5 5.65 0.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.87-1.54-3.87-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.09-.12-.29-.52-1.47.11-3.06 0 0 .97-.31 3.17 1.18a11.04 11.04 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.77.11 3.06.74.8 1.19 1.83 1.19 3.09 0 4.42-2.69 5.39-5.26 5.68.41.36.78 1.06.78 2.14 0 1.55-.01 2.8-.01 3.18 0 .31.21.67.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35 0.5 12 0.5Z"
                        />
                    </svg>
                    <span>GitHub</span>
                    <ArrowUpRight
                        :size="14"
                        :stroke-width="2"
                        class="linkArrow"
                        aria-hidden="true"
                    />
                </a>
            </nav>
        </div>
    </section>
</template>

<style scoped lang="scss">
.operatorCard {
    width: 100%;
    background: var(--uw-bg-surface);
    border: 1px solid var(--uw-border-default);
    border-radius: var(--uw-radius-md);
    box-shadow: inset 4px 0 0 var(--uw-brand-solid);
    overflow: hidden;
    box-sizing: border-box;
    container-type: inline-size;
    container-name: operatorCard;
}

.cardInner {
    display: flex;
    flex-direction: column;
    gap: 1rem;
    padding: 1.1rem 1.2rem 1.1rem 1.4rem;
}

.identityBlock {
    display: flex;
    flex-direction: column;
    gap: 0.45rem;
    min-width: 0;
}

.nameRow {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.2rem;
}

.operatorName {
    margin: 0;
    font-family: var(--uw-font-display, var(--uw-font-sans));
    font-size: clamp(1.375rem, 3vw, 1.75rem);
    font-weight: 700;
    letter-spacing: -0.025em;
    line-height: 1.15;
    color: var(--uw-fg-heading);
}

.headlineDivider {
    display: none;
    font-family: var(--uw-font-mono, monospace);
    font-size: var(--uw-font-size-sm);
    color: var(--uw-border-strong);
    user-select: none;
}

.operatorHeadline {
    margin: 0;
    font-family: var(--uw-font-mono, monospace);
    font-size: var(--uw-font-size-sm);
    font-weight: var(--uw-font-weight-medium);
    color: var(--uw-brand-fg);
    line-height: 1.4;
}

.operatorSummary {
    margin: 0;
    max-width: 38rem;
    font-size: 0.9375rem;
    line-height: 1.55;
    color: var(--uw-fg-muted);
}

.operatorLinks {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem 1.5rem;
    padding-top: 0.75rem;
    border-top: 1px solid var(--uw-border-subtle);
}

.operatorLink {
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    font-family: var(--uw-font-mono, monospace);
    font-size: var(--uw-font-size-xs);
    font-weight: var(--uw-font-weight-medium);
    color: var(--uw-fg-heading);
    text-decoration: none;
    padding: 0.25rem 0;
    border-bottom: 1px solid transparent;
    transition:
        color var(--uw-duration-fast) var(--uw-easing-standard),
        border-color var(--uw-duration-fast) var(--uw-easing-standard);

    &:hover {
        color: var(--uw-fg-link);
        border-bottom-color: var(--uw-brand-solid);

        .linkIcon,
        .linkArrow {
            color: var(--uw-brand-solid);
        }

        .linkArrow {
            transform: translate(2px, -2px);
        }
    }

    &:focus-visible {
        outline: 2px solid var(--uw-focus-ring);
        outline-offset: 3px;
        border-radius: var(--uw-radius-xs);
    }
}

.linkIcon {
    color: var(--uw-fg-muted);
    flex-shrink: 0;
    transition: color var(--uw-duration-fast) var(--uw-easing-standard);
}

.linkArrow {
    color: var(--uw-fg-subtle);
    flex-shrink: 0;
    transition:
        color var(--uw-duration-fast) var(--uw-easing-standard),
        transform var(--uw-duration-fast) var(--uw-easing-standard);
}

@media (pointer: coarse) {
    .operatorLink {
        min-height: 2.75rem;
        padding: 0.5rem 0;
    }
}

@container operatorCard (min-width: 36rem) {
    .nameRow {
        flex-direction: row;
        flex-wrap: wrap;
        align-items: baseline;
        gap: 0.35rem 0.65rem;
    }

    .headlineDivider {
        display: inline;
    }
}

@container operatorCard (min-width: 46rem) {
    .cardInner {
        flex-direction: row;
        align-items: center;
        justify-content: space-between;
        gap: 2.25rem;
        padding: 1.15rem 2rem 1.15rem 1.75rem;
    }

    .operatorLinks {
        flex-direction: column;
        align-items: flex-start;
        flex-shrink: 0;
        min-width: 9.5rem;
        gap: 0.55rem;
        padding: 0.15rem 1.25rem 0.15rem 2rem;
        border-top: 0;
        border-left: 1px solid var(--uw-border-subtle);
    }
}
</style>
