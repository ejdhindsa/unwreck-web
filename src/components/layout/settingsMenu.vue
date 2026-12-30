<script setup lang="ts">
import { Check, Settings } from "@lucide/vue";
import { onMounted, onUnmounted, ref } from "vue";
import { useTheme } from "../../composables/useTheme";

const { themeOptions, selectPalette } = useTheme();

const isOpen = ref(false);
const menuRef = ref<HTMLElement | null>(null);

const toggleMenu = (): void => {
    isOpen.value = !isOpen.value;
};

const closeMenu = (): void => {
    isOpen.value = false;
};

const handleDocumentClick = (event: MouseEvent): void => {
    if (!isOpen.value || !menuRef.value) {
        return;
    }

    if (event.target instanceof Node && !menuRef.value.contains(event.target)) {
        closeMenu();
    }
};

const handleKeyDown = (event: KeyboardEvent): void => {
    if (isOpen.value && event.key === "Escape") {
        closeMenu();
    }
};

onMounted(() => {
    document.addEventListener("click", handleDocumentClick);
    document.addEventListener("keydown", handleKeyDown);
});

onUnmounted(() => {
    document.removeEventListener("click", handleDocumentClick);
    document.removeEventListener("keydown", handleKeyDown);
});
</script>

<template>
    <div ref="menuRef" class="settingsMenu">
        <button
            type="button"
            class="settingsButton"
            aria-label="Open settings"
            :aria-expanded="isOpen"
            aria-haspopup="menu"
            @click="toggleMenu"
        >
            <Settings
                :size="18"
                :stroke-width="2"
                class="gearIcon"
                :class="{ open: isOpen }"
            />
        </button>

        <Transition name="popover">
            <div v-if="isOpen" class="settingsPopover" role="menu">
                <p class="sectionHeading">Themes</p>

                <div class="themeList">
                    <button
                        v-for="option in themeOptions"
                        :key="option.name"
                        type="button"
                        class="themeOption"
                        :class="{ active: option.isActive }"
                        role="menuitemradio"
                        :aria-checked="option.isActive"
                        @click="selectPalette(option.name)"
                    >
                        <span class="swatchPair" aria-hidden="true">
                            <span
                                class="swatchBase"
                                :style="{
                                    backgroundColor: option.surfaceColor,
                                }"
                            />
                            <span
                                class="swatchAccent"
                                :style="{ backgroundColor: option.brandColor }"
                            />
                        </span>

                        <span class="optionText">
                            <span class="optionName">{{ option.label }}</span>
                            <span class="optionDescription">
                                {{ option.description }}
                            </span>
                        </span>

                        <Check
                            v-if="option.isActive"
                            :size="16"
                            :stroke-width="2.25"
                            class="checkIcon"
                        />
                    </button>
                </div>
            </div>
        </Transition>
    </div>
</template>

<style scoped lang="scss">
.settingsMenu {
    position: relative;
    display: inline-flex;
    align-items: center;
}

.settingsButton {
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
    transition:
        background-color var(--uw-duration-fast) var(--uw-easing-standard),
        color var(--uw-duration-fast) var(--uw-easing-standard);

    &:hover {
        background-color: var(--uw-bg-surface-hover);
        color: var(--uw-fg-heading);
    }

    &:focus-visible {
        outline: 2px solid var(--uw-focus-ring);
        outline-offset: 2px;
    }
}

.gearIcon {
    transition: transform var(--uw-duration-normal) var(--uw-easing-standard);

    &.open {
        transform: rotate(45deg);
    }
}

.settingsPopover {
    position: absolute;
    top: calc(100% + 0.5rem);
    right: 0;
    z-index: var(--uw-z-popover);
    width: min(20rem, calc(100vw - 2rem));
    background-color: var(--uw-bg-surface);
    border: 1px solid var(--uw-border-default);
    border-radius: var(--uw-radius-md);
    box-shadow: var(--uw-shadow-md);
    padding: 0.75rem;
}

.sectionHeading {
    font-family: var(--uw-font-mono, monospace);
    font-size: var(--uw-font-size-xs);
    font-weight: 600;
    color: var(--uw-fg-muted);
    margin: 0 0 0.5rem 0.25rem;
}

.themeList {
    display: flex;
    flex-direction: column;
    gap: 0.375rem;
}

.themeOption {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    width: 100%;
    padding: 0.5rem 0.625rem;
    text-align: left;
    background-color: transparent;
    border: 1px solid transparent;
    border-radius: var(--uw-radius-sm);
    cursor: pointer;
    transition:
        background-color var(--uw-duration-fast) var(--uw-easing-standard),
        border-color var(--uw-duration-fast) var(--uw-easing-standard);

    &:hover {
        background-color: var(--uw-bg-surface-hover);

        .swatchAccent {
            border-color: var(--uw-bg-surface-hover);
        }
    }

    &.active {
        background-color: var(--uw-brand-bg);
        border-color: var(--uw-brand-border);

        .swatchAccent {
            border-color: var(--uw-brand-bg);
        }
    }

    &:focus-visible {
        outline: 2px solid var(--uw-focus-ring);
        outline-offset: 2px;
    }
}

.swatchPair {
    display: inline-flex;
    align-items: center;
    flex-shrink: 0;
}

.swatchBase,
.swatchAccent {
    width: 20px;
    height: 20px;
    border-radius: var(--uw-radius-full);
    display: block;
    box-sizing: border-box;
}

.swatchBase {
    border: 1.5px solid var(--uw-border-control);
}

.swatchAccent {
    position: relative;
    z-index: 1;
    margin-left: -8px;
    border: 1.5px solid var(--uw-bg-surface);
    transition: border-color var(--uw-duration-fast) var(--uw-easing-standard);
}

.optionText {
    display: flex;
    flex-direction: column;
    gap: 0.125rem;
    flex: 1;
    min-width: 0;
}

.optionName {
    font-size: var(--uw-font-size-sm);
    font-weight: 600;
    color: var(--uw-fg-heading);
    line-height: 1.2;
}

.optionDescription {
    font-size: var(--uw-font-size-xs);
    color: var(--uw-fg-muted);
    line-height: 1.35;
}

.checkIcon {
    color: var(--uw-brand-fg);
    flex-shrink: 0;
}

.popover-enter-active,
.popover-leave-active {
    transition:
        opacity var(--uw-duration-fast) var(--uw-easing-standard),
        transform var(--uw-duration-fast) var(--uw-easing-standard);
}

.popover-enter-from,
.popover-leave-to {
    opacity: 0;
    transform: translateY(-4px);
}
</style>
