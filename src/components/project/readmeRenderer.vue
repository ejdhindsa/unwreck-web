<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useToast } from "../../composables/useToast";
import { renderReadme } from "../../utils/renderReadme";

const COPY_RESET_DELAY_MS = 1500;

const props = defineProps<{ markdown: string }>();
const { successToast, errorToast } = useToast();

const containerRef = ref<HTMLElement | null>(null);
const renderedHtml = computed(() => renderReadme(props.markdown));
const copyAnnouncement = ref("");
const copyTimers = new Map<HTMLButtonElement, ReturnType<typeof setTimeout>>();
const enhancedElements = new WeakSet<HTMLElement>();
let renderGeneration = 0;

function clearCopyTimers(): void {
    for (const timer of copyTimers.values()) {
        clearTimeout(timer);
    }
    copyTimers.clear();
    copyAnnouncement.value = "";
}

function resetCopyButton(button: HTMLButtonElement): void {
    button.textContent = "Copy";
    button.setAttribute("aria-label", "Copy code");
    button.classList.remove("copied", "copyFailed");
}

function setCopyResult(
    button: HTMLButtonElement,
    generation: number,
    succeeded: boolean,
): void {
    if (generation !== renderGeneration || !button.isConnected) {
        return;
    }

    if (succeeded) {
        button.textContent = "Copied";
        button.setAttribute("aria-label", "Copied code");
        button.classList.add("copied");
        button.classList.remove("copyFailed");
        copyAnnouncement.value = "Code copied to clipboard.";
        successToast("Code copied to clipboard.");
    } else {
        button.textContent = "Failed";
        button.setAttribute("aria-label", "Failed to copy code");
        button.classList.add("copyFailed");
        button.classList.remove("copied");
        copyAnnouncement.value = "Failed to copy code.";
        errorToast("Failed to copy code.");
    }

    const existingTimer = copyTimers.get(button);
    if (existingTimer !== undefined) {
        clearTimeout(existingTimer);
    }

    const timer = setTimeout(() => {
        copyTimers.delete(button);
        if (generation !== renderGeneration || !button.isConnected) {
            return;
        }
        resetCopyButton(button);
        if (copyTimers.size === 0) {
            copyAnnouncement.value = "";
        }
    }, COPY_RESET_DELAY_MS);

    copyTimers.set(button, timer);
}

function enhanceCodeBlocks(container: HTMLElement, generation: number): void {
    const preBlocks = container.querySelectorAll("pre");

    for (const pre of preBlocks) {
        if (
            enhancedElements.has(pre) ||
            pre.parentElement?.closest("pre") !== null
        ) {
            continue;
        }

        enhancedElements.add(pre);
        pre.setAttribute("tabindex", "0");

        const codeText =
            pre.querySelector("code")?.textContent ?? pre.textContent ?? "";

        const wrapper = document.createElement("div");
        wrapper.className = "codeBlockWrapper";

        pre.parentNode?.insertBefore(wrapper, pre);
        wrapper.appendChild(pre);

        const button = document.createElement("button");
        button.type = "button";
        button.className = "copyCodeButton";
        button.textContent = "Copy";
        button.setAttribute("aria-label", "Copy code");

        button.addEventListener("click", async () => {
            if (!navigator.clipboard?.writeText) {
                setCopyResult(button, generation, false);
                return;
            }

            try {
                await navigator.clipboard.writeText(codeText);
            } catch {
                setCopyResult(button, generation, false);
                return;
            }

            setCopyResult(button, generation, true);
        });

        wrapper.appendChild(button);
    }
}

function enhanceTables(container: HTMLElement): void {
    const tables = container.querySelectorAll("table");

    for (const table of tables) {
        if (
            enhancedElements.has(table) ||
            table.parentElement?.closest("table") !== null
        ) {
            continue;
        }

        enhancedElements.add(table);

        const wrapper = document.createElement("div");
        wrapper.className = "tableWrapper";
        wrapper.setAttribute("tabindex", "0");

        table.parentNode?.insertBefore(wrapper, table);
        wrapper.appendChild(table);
    }
}

function enhanceRenderedContent(): void {
    renderGeneration += 1;
    clearCopyTimers();

    if (!containerRef.value) {
        return;
    }

    enhanceCodeBlocks(containerRef.value, renderGeneration);
    enhanceTables(containerRef.value);
}

onMounted(enhanceRenderedContent);
watch(renderedHtml, enhanceRenderedContent, { flush: "post" });
onBeforeUnmount(() => {
    renderGeneration += 1;
    clearCopyTimers();
});
</script>

<template>
    <div class="readmeContainer">
        <span class="srOnly" role="status" aria-live="polite">
            {{ copyAnnouncement }}
        </span>
        <article
            ref="containerRef"
            class="readmeContent"
            v-html="renderedHtml"
        />
    </div>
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

.readmeContainer {
    display: block;
    width: 100%;
    max-width: 100%;
    min-width: 0;
    container-type: inline-size;
    container-name: readme;
}

.readmeContent {
    width: 100%;
    max-width: 100%;
    min-width: 0;
    color: var(--uw-fg-default);
    font-size: var(--uw-font-size-base);
    line-height: 1.7;
    overflow-wrap: anywhere;

    :deep(> :first-child) {
        margin-top: 0;
    }

    :deep(> :last-child) {
        margin-bottom: 0;
    }

    :deep(h1),
    :deep(h2),
    :deep(h3),
    :deep(h4),
    :deep(h5),
    :deep(h6) {
        font-family: var(--uw-font-display, var(--uw-font-sans));
        font-weight: var(--uw-font-weight-bold);
        color: var(--uw-fg-heading);
        line-height: var(--uw-line-height-snug);
        letter-spacing: var(--uw-letter-spacing-tight);
        margin: 1.65rem 0 0.7rem;
    }

    :deep(h1) {
        font-size: 1.625rem;
        padding-bottom: 0.4rem;
        border-bottom: 1px solid var(--uw-border-subtle);
    }

    :deep(h2) {
        font-size: 1.3125rem;
        padding-bottom: 0.3rem;
        border-bottom: 1px solid var(--uw-border-subtle);
    }

    :deep(h3) {
        font-size: 1.125rem;
    }

    :deep(h4),
    :deep(h5),
    :deep(h6) {
        font-size: var(--uw-font-size-base);
    }

    :deep(p) {
        margin: 0 0 1rem;
    }

    :deep(a) {
        color: var(--uw-fg-link);
        text-decoration: underline;
        text-underline-offset: 0.2em;
        transition: color var(--uw-duration-fast) var(--uw-easing-standard);

        &:hover {
            color: var(--uw-fg-link-hover);
        }

        &:focus-visible {
            outline: 2px solid var(--uw-focus-ring);
            outline-offset: 2px;
            border-radius: var(--uw-radius-xs);
        }
    }

    :deep(a:has(> img)),
    :deep(a:has(> picture)) {
        text-decoration: none;
    }

    :deep(strong) {
        font-weight: var(--uw-font-weight-semibold);
        color: var(--uw-fg-heading);
    }

    :deep(kbd) {
        display: inline-block;
        padding: 0.1em 0.4em;
        font-family: var(--uw-font-mono, monospace);
        font-size: 0.8125em;
        line-height: 1.3;
        color: var(--uw-fg-heading);
        background-color: var(--uw-bg-surface);
        border: 1px solid var(--uw-border-default);
        border-radius: var(--uw-radius-xs);
        box-shadow: inset 0 -1px 0 var(--uw-border-strong);
    }

    :deep(ul),
    :deep(ol) {
        margin: 0 0 1rem;
        padding-left: 1.5rem;
    }

    :deep(ul) {
        list-style: disc;
    }

    :deep(ol) {
        list-style: decimal;
    }

    :deep(li) {
        margin: 0.25rem 0;

        > p {
            margin: 0 0 0.5rem;
        }

        > ul,
        > ol {
            margin: 0.25rem 0 0;
        }

        > :last-child {
            margin-bottom: 0;
        }
    }

    :deep(li:has(> input[type="checkbox"])),
    :deep(li:has(> p:first-child > input[type="checkbox"])) {
        list-style: none;
    }

    :deep(li input[type="checkbox"]) {
        margin: 0 0.45rem 0 0;
        vertical-align: middle;
        accent-color: var(--uw-brand-solid);
    }

    :deep(picture) {
        display: inline-block;
        max-width: 100%;
        vertical-align: middle;
    }

    :deep(img) {
        max-width: 100%;
        height: auto;
        display: inline-block;
        vertical-align: middle;
    }

    :deep(blockquote) {
        margin: 0 0 1rem;
        padding: 0.25rem 0 0.25rem 1rem;
        border-left: 3px solid var(--uw-brand-solid);
        color: var(--uw-fg-muted);

        > :first-child {
            margin-top: 0;
        }

        > :last-child {
            margin-bottom: 0;
        }
    }

    :deep(hr) {
        border: 0;
        border-top: 1px solid var(--uw-border-subtle);
        margin: 1.5rem 0;
    }

    :deep(.tableWrapper) {
        width: 100%;
        max-width: 100%;
        overflow-x: auto;
        -webkit-overflow-scrolling: touch;
        margin: 0 0 1.25rem;

        &:focus-visible {
            outline: 2px solid var(--uw-focus-ring);
            outline-offset: 2px;
            border-radius: var(--uw-radius-xs);
        }
    }

    :deep(table) {
        width: 100%;
        border-collapse: collapse;
        margin: 0;
        font-size: var(--uw-font-size-sm);
        overflow-wrap: normal;
        word-break: normal;
    }

    :deep(th),
    :deep(td) {
        padding: 0.5rem 0.75rem;
        border: 1px solid var(--uw-border-subtle);
        overflow-wrap: normal;
        word-break: normal;
    }

    :deep(th:not([align])),
    :deep(td:not([align])),
    :deep(th[align="left"]),
    :deep(td[align="left"]) {
        text-align: left;
    }

    :deep(th[align="center"]),
    :deep(td[align="center"]) {
        text-align: center;
    }

    :deep(th[align="right"]),
    :deep(td[align="right"]) {
        text-align: right;
    }

    :deep(th) {
        background-color: var(--uw-bg-surface);
        color: var(--uw-fg-heading);
        font-weight: var(--uw-font-weight-semibold);
    }

    :deep(tr:nth-child(even) td) {
        background-color: var(--uw-bg-subtle);
    }

    :deep(details) {
        margin: 0 0 1rem;
        padding: 0.75rem 1rem;
        background-color: var(--uw-bg-subtle);
        border: 1px solid var(--uw-border-subtle);
        border-radius: var(--uw-radius-md);

        &[open] > summary {
            margin-bottom: 0.75rem;
        }

        > :last-child {
            margin-bottom: 0;
        }
    }

    :deep(summary) {
        cursor: pointer;
        font-weight: var(--uw-font-weight-semibold);
        color: var(--uw-fg-heading);

        &:focus-visible {
            outline: 2px solid var(--uw-focus-ring);
            outline-offset: 2px;
            border-radius: var(--uw-radius-xs);
        }

        > h1,
        > h2,
        > h3,
        > h4,
        > h5,
        > h6 {
            display: inline;
            margin: 0;
            border-bottom: 0;
            padding-bottom: 0;
        }
    }

    :deep(code) {
        font-family: var(--uw-font-mono, monospace);
        font-size: 0.875em;
        background-color: var(--uw-bg-surface);
        border: 1px solid var(--uw-border-subtle);
        border-radius: var(--uw-radius-xs);
        padding: 0.1em 0.35em;
        overflow-wrap: anywhere;
    }

    :deep(th code),
    :deep(td code) {
        overflow-wrap: normal;
        word-break: normal;
    }

    :deep(th code) {
        background-color: var(--uw-bg-subtle);
    }

    :deep(.codeBlockWrapper) {
        position: relative;
        max-width: 100%;
        min-width: 0;
        margin: 0 0 1.25rem;
    }

    :deep(pre) {
        margin: 0;
        max-width: 100%;
        padding: 2.75rem 1rem 1rem;
        background-color: var(--uw-bg-surface);
        border: 1px solid var(--uw-border-default);
        border-radius: var(--uw-radius-md);
        overflow-x: auto;
        -webkit-overflow-scrolling: touch;
        font-size: var(--uw-font-size-sm);
        line-height: var(--uw-line-height-normal);
        overflow-wrap: normal;
        word-break: normal;

        &:focus-visible {
            outline: 2px solid var(--uw-focus-ring);
            outline-offset: 2px;
        }

        code {
            display: block;
            background: none;
            border: 0;
            border-radius: 0;
            padding: 0;
            font-size: inherit;
            overflow-wrap: normal;
            word-break: normal;
        }
    }

    :deep(.copyCodeButton) {
        position: absolute;
        top: 0.5rem;
        right: 0.5rem;
        z-index: 1;
        min-height: 1.75rem;
        padding: 0.25rem 0.65rem;
        font-family: var(--uw-font-mono, monospace);
        font-size: var(--uw-font-size-xs);
        font-weight: var(--uw-font-weight-medium);
        line-height: 1.4;
        user-select: none;
        color: var(--uw-fg-muted);
        background-color: var(--uw-bg-subtle);
        border: 1px solid var(--uw-border-control);
        border-radius: var(--uw-radius-xs);
        cursor: pointer;
        transition:
            background-color var(--uw-duration-fast) var(--uw-easing-standard),
            color var(--uw-duration-fast) var(--uw-easing-standard),
            border-color var(--uw-duration-fast) var(--uw-easing-standard);

        &:hover {
            background-color: var(--uw-bg-surface-hover);
            color: var(--uw-fg-heading);
        }

        &:focus-visible {
            outline: 2px solid var(--uw-focus-ring);
            outline-offset: 2px;
        }

        &.copied {
            background-color: var(--uw-success-bg);
            border-color: var(--uw-success-border);
            color: var(--uw-success-fg);
        }

        &.copyFailed {
            background-color: var(--uw-danger-bg);
            border-color: var(--uw-danger-border);
            color: var(--uw-danger-fg);
        }
    }
}

@container readme (max-width: 38rem) {
    .readmeContent {
        font-size: 0.9375rem;
        line-height: 1.6;

        :deep(h1),
        :deep(h2),
        :deep(h3),
        :deep(h4),
        :deep(h5),
        :deep(h6) {
            margin: 1.35rem 0 0.55rem;
        }

        :deep(h1) {
            font-size: 1.35rem;
            padding-bottom: 0.3rem;
        }

        :deep(h2) {
            font-size: 1.15rem;
            padding-bottom: 0.25rem;
        }

        :deep(h3) {
            font-size: 1.025rem;
        }

        :deep(h4),
        :deep(h5),
        :deep(h6) {
            font-size: 0.9375rem;
        }

        :deep(p),
        :deep(ul),
        :deep(ol),
        :deep(blockquote),
        :deep(details) {
            margin-bottom: 0.85rem;
        }

        :deep(ul) {
            padding-left: 1.25rem;
        }

        :deep(ol) {
            padding-left: 1.5rem;
        }

        :deep(blockquote) {
            padding: 0.2rem 0 0.2rem 0.8rem;
        }

        :deep(hr) {
            margin: 1.25rem 0;
        }

        :deep(.tableWrapper) {
            margin-bottom: 1rem;
        }

        :deep(table) {
            font-size: 0.8125rem;
        }

        :deep(th),
        :deep(td) {
            padding: 0.4rem 0.55rem;
        }

        :deep(details) {
            padding: 0.625rem 0.75rem;

            &[open] > summary {
                margin-bottom: 0.6rem;
            }
        }

        :deep(.codeBlockWrapper) {
            margin-bottom: 1rem;
        }

        :deep(pre) {
            font-size: 0.8125rem;
            padding: 2.65rem 0.75rem 0.75rem;
        }

        :deep(.copyCodeButton) {
            top: 0.4rem;
            right: 0.4rem;
            padding: 0.225rem 0.55rem;
        }
    }
}

@container readme (max-width: 24rem) {
    .readmeContent {
        font-size: var(--uw-font-size-sm);
        line-height: 1.55;

        :deep(h1) {
            font-size: 1.2rem;
        }

        :deep(h2) {
            font-size: 1.05rem;
        }

        :deep(h3) {
            font-size: 0.9375rem;
        }

        :deep(ul) {
            padding-left: 1.15rem;
        }

        :deep(ol) {
            padding-left: 1.45rem;
        }

        :deep(table) {
            font-size: var(--uw-font-size-xs);
        }

        :deep(th),
        :deep(td) {
            padding: 0.35rem 0.45rem;
        }

        :deep(details) {
            padding: 0.5rem 0.625rem;
        }

        :deep(pre) {
            font-size: var(--uw-font-size-xs);
            padding: 2.55rem 0.625rem 0.625rem;
        }
    }
}

@media (pointer: coarse) {
    .readmeContent {
        :deep(pre) {
            padding-top: 3.25rem;
        }

        :deep(.copyCodeButton) {
            min-height: 2.25rem;
            min-width: 3rem;
            padding: 0.4rem 0.75rem;
        }
    }
}
</style>
