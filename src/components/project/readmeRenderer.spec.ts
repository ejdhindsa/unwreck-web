import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createApp, defineComponent, h, nextTick, ref } from "vue";
import { ToastType, useToast } from "../../composables/useToast";
import readmeRenderer from "./readmeRenderer.vue";

function mountRenderer(initialMarkdown: string) {
    const markdown = ref(initialMarkdown);
    const host = document.createElement("div");
    document.body.appendChild(host);

    const wrapper = defineComponent({
        setup() {
            return () => h(readmeRenderer, { markdown: markdown.value });
        },
    });

    const app = createApp(wrapper);
    app.mount(host);

    return {
        host,
        markdown,
        unmount() {
            app.unmount();
            host.remove();
        },
    };
}

describe("readmeRenderer", () => {
    const writeText = vi.fn<(text: string) => Promise<void>>();

    beforeEach(() => {
        vi.useFakeTimers();
        useToast().clearToasts();
        writeText.mockReset().mockResolvedValue(undefined);

        Object.defineProperty(navigator, "clipboard", {
            configurable: true,
            value: { writeText },
        });
    });

    afterEach(() => {
        useToast().clearToasts();
        vi.useRealTimers();
        document.body.innerHTML = "";
    });

    it("wraps fenced code blocks with an accessible copy button and resets its label and aria-label", async () => {
        const mounted = mountRenderer("```bash\npnpm test\n```");
        await nextTick();

        const wrapper = mounted.host.querySelector(".codeBlockWrapper");
        const pre = wrapper?.querySelector("pre");
        const button =
            wrapper?.querySelector<HTMLButtonElement>(".copyCodeButton");
        const statusRegion = mounted.host.querySelector('[role="status"]');

        expect(wrapper).not.toBeNull();
        expect(pre?.getAttribute("tabindex")).toBe("0");
        expect(button?.textContent).toBe("Copy");
        expect(button?.getAttribute("aria-label")).toBe("Copy code");

        button?.click();
        await Promise.resolve();
        await nextTick();

        expect(writeText).toHaveBeenCalledWith("pnpm test\n");
        expect(button?.textContent).toBe("Copied");
        expect(button?.getAttribute("aria-label")).toBe("Copied code");
        expect(button?.classList.contains("copied")).toBe(true);
        expect(statusRegion?.textContent?.trim()).toBe(
            "Code copied to clipboard.",
        );
        expect(useToast().toasts.value).toContainEqual(
            expect.objectContaining({
                type: ToastType.Success,
                message: "Code copied to clipboard.",
            }),
        );

        vi.advanceTimersByTime(1500);
        await nextTick();

        expect(button?.textContent).toBe("Copy");
        expect(button?.getAttribute("aria-label")).toBe("Copy code");
        expect(button?.classList.contains("copied")).toBe(false);
        expect(statusRegion?.textContent?.trim()).toBe("");

        mounted.markdown.value = "```ts\nconst x = 1;\n```";
        await nextTick();

        const updatedButton =
            mounted.host.querySelector<HTMLButtonElement>(".copyCodeButton");
        updatedButton?.click();
        await Promise.resolve();

        expect(writeText).toHaveBeenLastCalledWith("const x = 1;\n");

        mounted.unmount();
    });

    it("shows failed feedback when clipboard write rejects or clipboard API is unavailable", async () => {
        writeText.mockRejectedValueOnce(new Error("Clipboard denied"));

        const mounted = mountRenderer("```sh\necho hi\n```");
        await nextTick();

        const button =
            mounted.host.querySelector<HTMLButtonElement>(".copyCodeButton");
        const statusRegion = mounted.host.querySelector('[role="status"]');

        button?.click();
        await Promise.resolve();
        await Promise.resolve();
        await nextTick();

        expect(button?.textContent).toBe("Failed");
        expect(button?.getAttribute("aria-label")).toBe("Failed to copy code");
        expect(button?.classList.contains("copyFailed")).toBe(true);
        expect(statusRegion?.textContent?.trim()).toBe("Failed to copy code.");
        expect(useToast().toasts.value).toContainEqual(
            expect.objectContaining({
                type: ToastType.Error,
                message: "Failed to copy code.",
            }),
        );

        vi.advanceTimersByTime(1500);
        await nextTick();

        expect(button?.textContent).toBe("Copy");
        expect(button?.classList.contains("copyFailed")).toBe(false);

        Object.defineProperty(navigator, "clipboard", {
            configurable: true,
            value: undefined,
        });

        button?.click();
        await nextTick();

        expect(button?.textContent).toBe("Failed");
        expect(button?.classList.contains("copyFailed")).toBe(true);

        mounted.unmount();
    });

    it("ignores late clipboard resolution after unmount without mutating detached DOM or leaking timers", async () => {
        let resolveCopy: (() => void) | undefined;
        writeText.mockImplementationOnce(
            () =>
                new Promise<void>((resolve) => {
                    resolveCopy = resolve;
                }),
        );

        const mounted = mountRenderer("```ts\nconst pending = true;\n```");
        await nextTick();

        const button =
            mounted.host.querySelector<HTMLButtonElement>(".copyCodeButton");
        expect(button).not.toBeNull();

        button?.click();
        mounted.unmount();

        resolveCopy?.();
        await Promise.resolve();
        await Promise.resolve();

        expect(button?.textContent).toBe("Copy");
        expect(button?.classList.contains("copied")).toBe(false);
        expect(vi.getTimerCount()).toBe(0);
    });

    it("attaches a copy button even when untrusted markup uses codeBlockWrapper and avoids duplicate wrappers on nested pre tags", async () => {
        const mounted = mountRenderer(
            [
                '<div class="codeBlockWrapper"><pre><code>first</code></pre></div>',
                "",
                "<pre><pre><code>nested</code></pre></pre>",
            ].join("\n"),
        );
        await nextTick();

        const wrappers = mounted.host.querySelectorAll(".codeBlockWrapper");
        const buttons = mounted.host.querySelectorAll(".copyCodeButton");

        expect(wrappers).toHaveLength(2);
        expect(buttons).toHaveLength(2);

        mounted.unmount();
    });

    it("wraps top-level tables in a keyboard-focusable scroll container", async () => {
        const mounted = mountRenderer(
            [
                "| Name | Description |",
                "| --- | --- |",
                "| alpha | Long explanation |",
            ].join("\n"),
        );
        await nextTick();

        const wrapper = mounted.host.querySelector(".tableWrapper");
        expect(wrapper).not.toBeNull();
        expect(wrapper?.getAttribute("tabindex")).toBe("0");
        expect(wrapper?.querySelector("table")).not.toBeNull();

        mounted.unmount();
    });

    it("strips script elements and does not allow untrusted button elements into the DOM", async () => {
        const mounted = mountRenderer(
            "Hello\n\n<script>window.__ran = true;</script>\n\n<button>Fake</button>",
        );
        await nextTick();

        expect(mounted.host.querySelector("script")).toBeNull();
        expect(mounted.host.querySelector("button")).toBeNull();
        expect(mounted.host.textContent).toContain("Hello");

        mounted.unmount();
    });
});
