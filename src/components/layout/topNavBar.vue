<script setup lang="ts">
import { Moon, Sun, Wrench } from "@lucide/vue";
import { resolve, setTheme, type ResolvedTheme } from "@unwreck/core/theme";
import { ref } from "vue";
import { RouterLink } from "vue-router";
import { Routes } from "../../router/routes";

const currentTheme = ref<ResolvedTheme>(
    typeof window !== "undefined" && typeof window.matchMedia === "function"
        ? resolve()
        : "light",
);

const toggleTheme = () => {
    const nextTheme: ResolvedTheme =
        currentTheme.value === "dark" ? "light" : "dark";

    const applyTheme = () => {
        setTheme(nextTheme);
        currentTheme.value = nextTheme;
    };

    if (document.startViewTransition) {
        document.startViewTransition(applyTheme);
    } else {
        applyTheme();
    }
};
</script>

<template>
    <header class="appHeader">
        <div class="headerContainer">
            <RouterLink :to="{ name: Routes.Home }" class="brandLink">
                <span class="logoIcon">
                    <Wrench :size="20" :stroke-width="2.25" class="iconSvg" />
                </span>
                <span class="brandText">
                    unwreck<span class="brandAccent">.dev</span>
                </span>
            </RouterLink>

            <div class="headerActions">
                <button
                    type="button"
                    class="themeButton"
                    aria-label="Toggle theme"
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
    max-width: var(--uw-breakpoint-xl);
    margin: 0 auto;
    padding: 8px 16px;

    @media (min-width: 40rem) {
        padding: 8px 24px;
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
    gap: 12px;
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
    border: 1px solid var(--uw-border-subtle);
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
