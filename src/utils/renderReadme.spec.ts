import { describe, expect, it } from "vitest";
import { renderReadme } from "./renderReadme";

function parseHtml(html: string): DocumentFragment {
    const template = document.createElement("template");
    template.innerHTML = html;
    return template.content;
}

describe("renderReadme", () => {
    it("returns an empty string for empty or whitespace-only input", () => {
        expect(renderReadme("")).toBe("");
        expect(renderReadme("   \n\t  ")).toBe("");
    });

    it("renders images, links, tables, details blocks, and fenced code blocks", () => {
        const markdown = [
            "# Project",
            "",
            "![Architecture](https://raw.githubusercontent.com/ejdhindsa/unwreck-api/main/arch.png)",
            "",
            "See [GitHub](https://github.com/ejdhindsa/unwreck-api) or jump to [Usage](#usage).",
            "",
            "| Column | Value |",
            "| --- | --- |",
            "| Status | Active |",
            "",
            "<details><summary>More info</summary><p>Hidden notes</p></details>",
            "",
            "```ts",
            "const answer = 42;",
            "```",
        ].join("\n");

        const fragment = parseHtml(renderReadme(markdown));

        const image = fragment.querySelector("img");
        expect(image?.getAttribute("src")).toBe(
            "https://raw.githubusercontent.com/ejdhindsa/unwreck-api/main/arch.png",
        );
        expect(image?.getAttribute("alt")).toBe("Architecture");
        expect(image?.getAttribute("loading")).toBe("lazy");
        expect(image?.getAttribute("decoding")).toBe("async");

        const links = Array.from(fragment.querySelectorAll("a"));
        expect(links).toHaveLength(2);

        expect(links[0]?.getAttribute("href")).toBe(
            "https://github.com/ejdhindsa/unwreck-api",
        );
        expect(links[0]?.getAttribute("target")).toBe("_blank");
        expect(links[0]?.getAttribute("rel")).toBe("noopener noreferrer");

        expect(links[1]?.getAttribute("href")).toBe("#usage");
        expect(links[1]?.getAttribute("target")).toBeNull();
        expect(links[1]?.getAttribute("rel")).toBeNull();

        expect(fragment.querySelector("table")).not.toBeNull();
        expect(fragment.querySelector("th")?.textContent).toBe("Column");
        expect(fragment.querySelector("td")?.textContent).toBe("Status");

        expect(fragment.querySelector("details")).not.toBeNull();
        expect(fragment.querySelector("summary")?.textContent).toBe(
            "More info",
        );

        const codeBlock = fragment.querySelector("pre > code");
        expect(codeBlock).not.toBeNull();
        expect(codeBlock?.textContent?.trim()).toBe("const answer = 42;");
    });

    it("strips script, iframe, style, object, embed, form, and button tags", () => {
        const markdown = [
            "Safe text",
            "<script>window.__xss = true;</script>",
            '<iframe src="https://evil.example/embed"></iframe>',
            "<style>body { display: none; }</style>",
            '<object data="https://evil.example/payload.swf"></object>',
            '<embed src="https://evil.example/payload.swf">',
            '<form action="https://evil.example"><button type="submit">Send</button></form>',
            "<button>Fake copy</button>",
        ].join("\n\n");

        const html = renderReadme(markdown);
        const fragment = parseHtml(html);

        expect(fragment.textContent).toContain("Safe text");
        expect(fragment.querySelector("script")).toBeNull();
        expect(fragment.querySelector("iframe")).toBeNull();
        expect(fragment.querySelector("style")).toBeNull();
        expect(fragment.querySelector("object")).toBeNull();
        expect(fragment.querySelector("embed")).toBeNull();
        expect(fragment.querySelector("form")).toBeNull();
        expect(fragment.querySelector("button")).toBeNull();
        expect(html).not.toContain("__xss");
    });

    it("strips inline event handlers, javascript URLs, and inline style attributes", () => {
        const markdown = [
            '<img src="https://example.com/pic.png" onerror="alert(1)" style="width: 9999px">',
            '<details open ontoggle="alert(2)"><summary onclick="alert(3)">Toggle</summary></details>',
            '<a href="javascript:alert(4)">Raw JS link</a>',
            '<a href="  JaVaScRiPt:alert(5)">Mixed-case JS link</a>',
            "[Markdown JS link](javascript:alert(6))",
            '<p style="color: red">Styled text</p>',
        ].join("\n\n");

        const html = renderReadme(markdown);
        const fragment = parseHtml(html);

        const image = fragment.querySelector("img");
        expect(image).not.toBeNull();
        expect(image?.getAttribute("onerror")).toBeNull();
        expect(image?.getAttribute("style")).toBeNull();

        const details = fragment.querySelector("details");
        expect(details?.getAttribute("ontoggle")).toBeNull();
        expect(fragment.querySelector("summary")?.getAttribute("onclick")).toBeNull();

        const paragraph = fragment.querySelector("p");
        expect(paragraph?.getAttribute("style")).toBeNull();

        for (const anchor of fragment.querySelectorAll("a")) {
            const href = anchor.getAttribute("href") ?? "";
            expect(href.toLowerCase()).not.toContain("javascript:");
        }

        expect(html.toLowerCase()).not.toContain("javascript:");
        expect(html.toLowerCase()).not.toContain("onerror");
        expect(html.toLowerCase()).not.toContain("onclick");
        expect(html.toLowerCase()).not.toContain("ontoggle");
    });

    it("hardens external links with leading whitespace or uppercase scheme and scrubs unsafe targets on anchors", () => {
        const markdown = [
            '<a href=" HTTPS://example.com/docs " target="_self" rel="opener">Docs</a>',
            '<a href="#section" target="_top" rel="opener">Section</a>',
        ].join("\n\n");

        const fragment = parseHtml(renderReadme(markdown));
        const [externalLink, anchorLink] = Array.from(
            fragment.querySelectorAll("a"),
        );

        expect(externalLink?.getAttribute("target")).toBe("_blank");
        expect(externalLink?.getAttribute("rel")).toBe("noopener noreferrer");

        expect(anchorLink?.getAttribute("href")).toBe("#section");
        expect(anchorLink?.getAttribute("target")).toBeNull();
    });
});
