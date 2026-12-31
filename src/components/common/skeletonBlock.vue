<script setup lang="ts">
const {
    width = "100%",
    height = "1rem",
    radius = "var(--uw-radius-sm)",
} = defineProps<{
    width?: string;
    height?: string;
    radius?: string;
}>();
</script>

<template>
    <span
        class="skeletonBlock"
        aria-hidden="true"
        :style="{ width, height, borderRadius: radius }"
    />
</template>

<style scoped lang="scss">
.skeletonBlock {
    display: block;
    max-width: 100%;
    flex-shrink: 0;
    background: linear-gradient(
        90deg,
        var(--uw-bg-surface) 25%,
        var(--uw-bg-surface-active) 50%,
        var(--uw-bg-surface) 75%
    );
    background-size: 200% 100%;
    animation: shimmer 1.6s ease-in-out infinite;
}

@keyframes shimmer {
    0% {
        background-position: 200% 0;
    }

    100% {
        background-position: -200% 0;
    }
}

@media (prefers-reduced-motion: reduce) {
    .skeletonBlock {
        animation: none;
        background: var(--uw-bg-surface);
    }
}
</style>
