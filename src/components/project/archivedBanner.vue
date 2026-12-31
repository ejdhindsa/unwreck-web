<script setup lang="ts">
import { Archive } from "@lucide/vue";
</script>

<template>
    <div class="archivedBanner" role="status">
        <span class="bannerBadge">
            <Archive :size="15" :stroke-width="2" aria-hidden="true" />
            <span>ARCHIVED</span>
        </span>

        <p class="bannerText">
            This repository is archived on GitHub and is read-only.
        </p>
    </div>
</template>

<style scoped lang="scss">
.archivedBanner {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem 0.75rem;
    padding: 0.75rem 1rem;
    background: var(--uw-warning-bg);
    border: 2px solid var(--uw-warning-border);
    border-radius: var(--uw-radius-md);

    @media (max-width: 40rem) {
        padding: 0.65rem 0.8rem;
    }
}

.bannerBadge {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    padding: 0.15rem 0.5rem;
    font-family: var(--uw-font-mono, monospace);
    font-size: var(--uw-font-size-xs);
    font-weight: var(--uw-font-weight-semibold);
    letter-spacing: var(--uw-letter-spacing-wider);
    color: var(--uw-warning-fg);
    border: 1px solid var(--uw-warning-border);
    border-radius: var(--uw-radius-xs);
    flex-shrink: 0;
}

.bannerText {
    margin: 0;
    font-size: var(--uw-font-size-sm);
    line-height: 1.5;
    color: var(--uw-fg-default);
}
</style>
