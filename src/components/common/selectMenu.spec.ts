import { afterEach, describe, expect, it } from "vitest";
import { createApp, h, nextTick, ref } from "vue";
import selectMenu, { type SelectMenuItem } from "./selectMenu.vue";

const sampleItems: SelectMenuItem[] = [
    { value: "", label: "All languages", meta: 3 },
    { value: "TypeScript", label: "TypeScript", color: "#3178c6", meta: 2 },
    { value: "Python", label: "Python", color: "#3572a5", meta: 1 },
];

function mountSelectMenu(initialValue: string, items = sampleItems) {
    const selected = ref(initialValue);
    const host = document.createElement("div");
    document.body.appendChild(host);

    const app = createApp({
        render: () =>
            h(selectMenu, {
                items,
                modelValue: selected.value,
                "onUpdate:modelValue": (value: string) => {
                    selected.value = value;
                },
            }),
    });
    app.mount(host);

    return {
        host,
        selected,
        unmount() {
            app.unmount();
            host.remove();
        },
    };
}

describe("selectMenu", () => {
    afterEach(() => {
        document.body.innerHTML = "";
    });

    it("selects an item, renders its optional color dot, and closes the menu", async () => {
        const mounted = mountSelectMenu("");
        const trigger =
            mounted.host.querySelector<HTMLButtonElement>(".selectTrigger");

        expect(trigger?.textContent).toContain("All languages");
        expect(trigger?.querySelector(".colorDot")).toBeNull();

        trigger?.click();
        await nextTick();

        const options = Array.from(
            mounted.host.querySelectorAll<HTMLButtonElement>(".selectOption"),
        );
        expect(options).toHaveLength(3);

        options[1]?.click();
        await nextTick();

        expect(mounted.selected.value).toBe("TypeScript");
        expect(trigger?.textContent).toContain("TypeScript");
        expect(trigger?.querySelector(".colorDot")).not.toBeNull();
        expect(trigger?.getAttribute("aria-expanded")).toBe("false");

        mounted.unmount();
    });

    it("closes on Escape and outside clicks", async () => {
        const mounted = mountSelectMenu("Python");
        const trigger =
            mounted.host.querySelector<HTMLButtonElement>(".selectTrigger");

        trigger?.click();
        await nextTick();
        expect(trigger?.getAttribute("aria-expanded")).toBe("true");

        document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
        await nextTick();
        expect(trigger?.getAttribute("aria-expanded")).toBe("false");

        trigger?.click();
        await nextTick();
        expect(trigger?.getAttribute("aria-expanded")).toBe("true");

        document.body.click();
        await nextTick();
        expect(trigger?.getAttribute("aria-expanded")).toBe("false");

        mounted.unmount();
    });

    it("displays an unmatched modelValue on the trigger without losing selection capability", async () => {
        const mounted = mountSelectMenu("Rust");
        const trigger =
            mounted.host.querySelector<HTMLButtonElement>(".selectTrigger");

        expect(trigger?.textContent).toContain("Rust");
        expect(trigger?.querySelector(".colorDot")).toBeNull();

        trigger?.click();
        await nextTick();
        mounted.host.querySelector<HTMLButtonElement>(".selectOption")?.click();
        await nextTick();

        expect(mounted.selected.value).toBe("");
        expect(trigger?.textContent).toContain("All languages");

        mounted.unmount();
    });
});
