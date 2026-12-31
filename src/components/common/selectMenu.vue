<script setup lang="ts">
import { Check, ChevronDown } from "@lucide/vue";
import { computed, onBeforeUnmount, onMounted, ref } from "vue";

export interface SelectMenuItem {
    value: string;
    label: string;
    color?: string | null;
    meta?: string | number;
}

const props = defineProps<{
    items: readonly SelectMenuItem[];
    placeholder?: string;
}>();

const modelValue = defineModel<string>({ required: true });

const isOpen = ref(false);
const menuRef = ref<HTMLElement | null>(null);

const selectedItem = computed(
    () => props.items.find((item) => item.value === modelValue.value) ?? null,
);

const triggerLabel = computed(
    () =>
        selectedItem.value?.label ||
        modelValue.value ||
        props.placeholder ||
        "",
);

const triggerColor = computed(() => selectedItem.value?.color ?? null);

function toggleMenu(): void {
    isOpen.value = !isOpen.value;
}

function selectItem(value: string): void {
    modelValue.value = value;
    isOpen.value = false;
}

function handleDocumentClick(event: MouseEvent): void {
    if (!isOpen.value || !menuRef.value) {
        return;
    }
    if (event.target instanceof Node && !menuRef.value.contains(event.target)) {
        isOpen.value = false;
    }
}

function handleKeyDown(event: KeyboardEvent): void {
    if (isOpen.value && event.key === "Escape") {
        isOpen.value = false;
    }
}

onMounted(() => {
    document.addEventListener("click", handleDocumentClick);
    document.addEventListener("keydown", handleKeyDown);
});

onBeforeUnmount(() => {
    document.removeEventListener("click", handleDocumentClick);
    document.removeEventListener("keydown", handleKeyDown);
});
</script>

<template>
    <div ref="menuRef" class="selectMenu">
        <button
            type="button"
            class="selectTrigger"
            :class="{ open: isOpen }"
            :aria-expanded="isOpen"
            aria-haspopup="menu"
            @click="toggleMenu"
        >
            <span class="triggerValue">
                <span
                    v-if="triggerColor"
                    class="colorDot"
                    :style="{ backgroundColor: triggerColor }"
                />
                <span class="triggerLabel">{{ triggerLabel }}</span>
            </span>

            <ChevronDown
                :size="15"
                :stroke-width="2"
                class="chevronIcon"
                :class="{ open: isOpen }"
            />
        </button>

        <Transition name="popover">
            <div v-if="isOpen" class="selectPopover" role="menu">
                <button
                    v-for="item in items"
                    :key="item.value"
                    type="button"
                    class="selectOption"
                    :class="{ active: item.value === modelValue }"
                    role="menuitemradio"
                    :aria-checked="item.value === modelValue"
                    @click="selectItem(item.value)"
                >
                    <span class="optionMain">
                        <span
                            v-if="item.color"
                            class="colorDot"
                            :style="{ backgroundColor: item.color }"
                        />
                        <span class="optionLabel">{{ item.label }}</span>
                    </span>

                    <span class="optionRight">
                        <span
                            v-if="item.meta !== undefined"
                            class="optionMeta"
                        >
                            {{ item.meta }}
                        </span>
                        <Check
                            v-if="item.value === modelValue"
                            :size="14"
                            :stroke-width="2.25"
                            class="checkIcon"
                        />
                    </span>
                </button>
            </div>
        </Transition>
    </div>
</template>

<style scoped lang="scss">
.selectMenu {
    position: relative;
    display: inline-flex;
    max-width: 100%;
    min-width: 0;
}

.selectTrigger {
    display: inline-flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    width: 100%;
    min-width: 10.5rem;
    max-width: 100%;
    min-height: 2.25rem;
    padding: 0.4rem 0.75rem;
    font-family: var(--uw-font-sans);
    font-size: var(--uw-font-size-sm);
    font-weight: var(--uw-font-weight-medium);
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

    &.open {
        border-color: var(--uw-brand-border);
    }

    &:focus-visible {
        outline: 2px solid var(--uw-focus-ring);
        outline-offset: 2px;
    }
}

.triggerValue {
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    min-width: 0;
}

.triggerLabel {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.chevronIcon {
    flex-shrink: 0;
    color: var(--uw-fg-muted);
    transition: transform var(--uw-duration-fast) var(--uw-easing-standard);

    &.open {
        transform: rotate(180deg);
    }
}

.selectPopover {
    position: absolute;
    top: calc(100% + 0.45rem);
    right: 0;
    z-index: var(--uw-z-popover);
    width: max(100%, 15rem);
    max-width: calc(100vw - 2rem);
    max-height: 18rem;
    overflow-y: auto;
    padding: 0.4rem;
    background: var(--uw-bg-surface);
    border: 1px solid var(--uw-border-default);
    border-radius: var(--uw-radius-md);
    box-shadow: var(--uw-shadow-md);
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
    box-sizing: border-box;
}

.selectOption {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    width: 100%;
    padding: 0.5rem 0.65rem;
    font-family: var(--uw-font-sans);
    font-size: var(--uw-font-size-sm);
    color: var(--uw-fg-default);
    background: transparent;
    border: 1px solid transparent;
    border-radius: var(--uw-radius-sm);
    text-align: left;
    cursor: pointer;
    transition:
        background-color var(--uw-duration-fast) var(--uw-easing-standard),
        border-color var(--uw-duration-fast) var(--uw-easing-standard);

    &:hover {
        background: var(--uw-bg-surface-hover);
        color: var(--uw-fg-heading);
    }

    &.active {
        background: var(--uw-brand-bg);
        border-color: var(--uw-brand-border);
        color: var(--uw-fg-heading);
        font-weight: var(--uw-font-weight-medium);
    }

    &:focus-visible {
        outline: 2px solid var(--uw-focus-ring);
        outline-offset: 2px;
    }
}

.optionMain {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    min-width: 0;
}

.optionLabel {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.optionRight {
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    flex-shrink: 0;
}

.optionMeta {
    font-family: var(--uw-font-mono, monospace);
    font-size: var(--uw-font-size-xs);
    color: var(--uw-fg-muted);
    font-variant-numeric: tabular-nums;
}

.colorDot {
    width: 0.5rem;
    height: 0.5rem;
    border-radius: 50%;
    flex-shrink: 0;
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

@media (prefers-reduced-motion: reduce) {
    .selectTrigger,
    .chevronIcon,
    .selectOption,
    .popover-enter-active,
    .popover-leave-active {
        transition: none;
    }
}
</style>
