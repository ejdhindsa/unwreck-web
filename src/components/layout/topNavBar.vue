<script setup lang="ts">
import { Moon, Sun, Wrench } from "@lucide/vue";
import { computed } from "vue";
import { RouterLink, useRoute } from "vue-router";
import { useTheme } from "../../composables/useTheme";
import { Routes } from "../../router/routes";
import settingsMenu from "./settingsMenu.vue";

const route = useRoute();
const { currentTheme, toggleTheme } = useTheme();

const isProjectsRoute = computed(
    () =>
        route.name === Routes.Projects ||
        route.name === Routes.ProjectDossier,
);
</script>

<template>
    <header class="appHeader">
        <div class="headerContainer">
            <div class="headerLeft">
                <RouterLink :to="{ name: Routes.Home }" class="brandLink">
                    <span class="logoIcon">
                        <Wrench :size="20" :stroke-width="2.25" class="iconSvg" />
                    </span>
                    <span class="brandText">
                        unwreck<span class="brandAccent">.dev</span>
                    </span>
                </RouterLink>

                <nav class="headerNav">
                    <RouterLink
                        :to="{ name: Routes.Projects }"
                        class="navLink"
                        :class="{ active: isProjectsRoute }"
                    >
                        Projects
                    </RouterLink>
                </nav>
            </div>

            <div class="headerActions">
                <button
                    type="button"
                    class="themeButton"
                    :aria-label="
                        currentTheme === 'dark'
                            ? 'Switch to light mode'
                            : 'Switch to dark mode'
                    "
                    @click="toggleTheme"
                >
                    <Transition name="themeIcon" mode="out-in">
                        <span :key="currentTheme" class="iconWrapper">
                            <Sun
                                v-if="currentTheme === 'dark'"
                                :size="18"
                                :stroke-width="2"
                            />
                            <Moon v-else :size="18" :stroke-width="2" />
                        </span>
                    </Transition>
                </button>

                <settingsMenu />
            </div>
        </div>
    </header>
</template>

<style scoped lang="scss">
.appHeader {
    position: sticky;
    top: 0;
    z-index: var(--uw-z-sticky);
    background-color: var(--uw-bg-surface);
    border-bottom: 1px solid var(--uw-border-subtle);
}

.headerContainer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    max-width: var(--uw-breakpoint-xl);
    margin: 0 auto;
    padding: 8px 16px;

    @media (min-width: 40rem) {
        padding: 8px 24px;
    }
}

.headerLeft {
    display: flex;
    align-items: center;
    gap: 12px;
    min-width: 0;

    @media (min-width: 40rem) {
        gap: 20px;
    }
}

.brandLink {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    text-decoration: none;
    color: var(--uw-fg-heading);
    border-radius: 6px;
    padding: 4px 8px;
    height: 36px;
    box-sizing: border-box;
    flex-shrink: 0;

    &:hover {
        .logoIcon .iconSvg {
            transform: rotate(-12deg);
        }

        .brandAccent {
            color: var(--uw-brand-solid-hover);
        }
    }

    &:focus-visible {
        outline: 2px solid var(--uw-focus-ring);
        outline-offset: 2px;
    }
}

.headerNav {
    display: flex;
    align-items: center;
    gap: 16px;
}

.navLink {
    display: inline-flex;
    align-items: center;
    height: 36px;
    font-family: var(--uw-font-mono, monospace);
    font-size: var(--uw-font-size-xs);
    color: var(--uw-fg-muted);
    text-decoration: none;
    transition: color 0.15s ease;

    &:hover {
        color: var(--uw-fg-heading);
    }

    &.active {
        color: var(--uw-fg-link);
        font-weight: var(--uw-font-weight-semibold);
    }

    &:focus-visible {
        outline: 2px solid var(--uw-focus-ring);
        outline-offset: 2px;
        border-radius: var(--uw-radius-xs);
    }
}

.logoIcon {
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--uw-brand-solid);

    .iconSvg {
        transition: transform 0.2s ease;
        transform-origin: center;
    }
}

.brandText {
    font-family: var(--uw-font-display, var(--uw-font-sans));
    font-size: 1.125rem;
    font-weight: 700;
    letter-spacing: -0.02em;
    line-height: 1;
}

.brandAccent {
    color: var(--uw-brand-solid);
    transition: color 0.15s ease;
}

.headerActions {
    display: flex;
    align-items: center;
    gap: 8px;
}

.themeButton {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    border-radius: 6px;
    background-color: var(--uw-bg-subtle);
    color: var(--uw-fg-default);
    border: 1px solid var(--uw-border-control);
    cursor: pointer;
    overflow: hidden;
    transition: background-color 0.15s ease;

    &:hover {
        background-color: var(--uw-bg-surface-hover);
        color: var(--uw-fg-heading);
    }

    &:focus-visible {
        outline: 2px solid var(--uw-focus-ring);
        outline-offset: 2px;
    }
}

.iconWrapper {
    display: inline-flex;
    align-items: center;
    justify-content: center;
}

@keyframes spinIn {
    from {
        opacity: 0;
        transform: rotate(-120deg) scale(0.5);
    }
    to {
        opacity: 1;
        transform: rotate(0deg) scale(1);
    }
}

@keyframes spinOut {
    from {
        opacity: 1;
        transform: rotate(0deg) scale(1);
    }
    to {
        opacity: 0;
        transform: rotate(120deg) scale(0.5);
    }
}

.themeIcon-enter-active {
    animation: spinIn 0.2s ease;
}

.themeIcon-leave-active {
    animation: spinOut 0.15s ease;
}
</style>
