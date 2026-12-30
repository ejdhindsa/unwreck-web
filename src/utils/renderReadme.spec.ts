import DOMPurify from "dompurify";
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

    it("renders images, picture elements, links, aligned tables, details blocks, task lists, and fenced code blocks", () => {
        const markdown = [
            "# Project",
            "",
            "![Architecture](https://raw.githubusercontent.com/ejdhindsa/unwreck-api/main/arch.png)",
            "",
            '<picture><source media="(prefers-color-scheme: dark)" srcset="https://example.com/dark.png"><img src="https://example.com/light.png" alt="Logo"></picture>',
            "",
            "See [GitHub](https://github.com/ejdhindsa/unwreck-api) or jump to [Usage](#usage).",
            "",
            "| Column | Value | Score |",
            "| :--- | :---: | ---: |",
            "| Status | Active | 100 |",
            "",
            "- [x] Done task",
            "- [ ] Pending task",
            "",
            "<details><summary>More info</summary><p>Hidden notes</p></details>",
            "",
            "```ts",
            "const answer = 42;",
            "```",
        ].join("\n");

        const fragment = parseHtml(renderReadme(markdown));

        const images = Array.from(fragment.querySelectorAll("img"));
        expect(images[0]?.getAttribute("src")).toBe(
            "https://raw.githubusercontent.com/ejdhindsa/unwreck-api/main/arch.png",
        );
        expect(images[0]?.getAttribute("alt")).toBe("Architecture");
        expect(images[0]?.getAttribute("loading")).toBe("lazy");
        expect(images[0]?.getAttribute("decoding")).toBe("async");

        const picture = fragment.querySelector("picture");
        expect(picture).not.toBeNull();
        expect(picture?.querySelector("source")?.getAttribute("srcset")).toBe(
            "https://example.com/dark.png",
        );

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

        const headers = Array.from(fragment.querySelectorAll("th"));
        expect(headers.map((header) => header.getAttribute("align"))).toEqual([
            "left",
            "center",
            "right",
        ]);

        const checkboxes = Array.from(
            fragment.querySelectorAll<HTMLInputElement>(
                'input[type="checkbox"]',
            ),
        );
        expect(checkboxes).toHaveLength(2);
        expect(checkboxes[0]?.hasAttribute("checked")).toBe(true);
        expect(checkboxes[0]?.hasAttribute("disabled")).toBe(true);
        expect(checkboxes[1]?.hasAttribute("checked")).toBe(false);
        expect(checkboxes[1]?.hasAttribute("disabled")).toBe(true);

        expect(fragment.querySelector("details")).not.toBeNull();
        expect(fragment.querySelector("summary")?.textContent).toBe(
            "More info",
        );

        const codeBlock = fragment.querySelector("pre > code");
        expect(codeBlock).not.toBeNull();
        expect(codeBlock?.getAttribute("class")).toBe("language-ts");
        expect(codeBlock?.textContent?.trim()).toBe("const answer = 42;");
    });

    it("strips unsafe HTML, SVG, MathML, media, and interactive elements", () => {
        const markdown = [
            "Safe text",
            "<script>window.__xss = true;</script>",
            '<iframe src="https://evil.example/embed"></iframe>',
            "<style>body { display: none; }</style>",
            '<object data="https://evil.example/payload.swf"></object>',
            '<embed src="https://evil.example/payload.swf">',
            '<form action="https://evil.example"><button type="submit">Send</button></form>',
            "<button>Fake copy</button>",
            '<input type="password" value="secret">',
            "<input>",
            "<select><option>One</option></select>",
            "<textarea>Notes</textarea>",
            "<dialog open>Modal</dialog>",
            '<audio src="https://evil.example/a.mp3" autoplay></audio>',
            '<video src="https://evil.example/v.mp4" autoplay></video>',
            '<svg><a xlink:href="javascript:alert(1)"><text>SVG link</text></a></svg>',
            "<math><mi>x</mi></math>",
        ].join("\n\n");

        const html = renderReadme(markdown);
        const fragment = parseHtml(html);

        expect(fragment.textContent).toContain("Safe text");
        for (const selector of [
            "script",
            "iframe",
            "style",
            "object",
            "embed",
            "form",
            "button",
            "input",
            "select",
            "textarea",
            "dialog",
            "audio",
            "video",
            "svg",
            "math",
        ]) {
            expect(fragment.querySelector(selector)).toBeNull();
        }
        expect(html).not.toContain("__xss");
        expect(html.toLowerCase()).not.toContain("javascript:");
    });

    it("strips inline event handlers, javascript URLs, style, data-*, and interactive attributes", () => {
        const markdown = [
            '<img src="https://example.com/pic.png" onerror="alert(1)" style="width: 9999px">',
            '<details open ontoggle="alert(2)"><summary onclick="alert(3)">Toggle</summary></details>',
            '<a href="javascript:alert(4)">Raw JS link</a>',
            '<a href="  JaVaScRiPt:alert(5)">Mixed-case JS link</a>',
            "[Markdown JS link](javascript:alert(6))",
            '<p style="color: red" tabindex="0" hidden popover="auto" data-theme="dark">Styled text</p>',
            '<input type="checkbox" name="sneaky" value="yes" autofocus>',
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
        expect(paragraph?.getAttribute("tabindex")).toBeNull();
        expect(paragraph?.getAttribute("hidden")).toBeNull();
        expect(paragraph?.getAttribute("popover")).toBeNull();
        expect(paragraph?.getAttribute("data-theme")).toBeNull();

        const checkbox = fragment.querySelector('input[type="checkbox"]');
        expect(checkbox?.hasAttribute("disabled")).toBe(true);
        expect(checkbox?.getAttribute("name")).toBeNull();
        expect(checkbox?.getAttribute("value")).toBeNull();
        expect(checkbox?.getAttribute("autofocus")).toBeNull();

        for (const anchor of fragment.querySelectorAll("a")) {
            const href = anchor.getAttribute("href") ?? "";
            expect(href.toLowerCase()).not.toContain("javascript:");
        }

        expect(html.toLowerCase()).not.toContain("javascript:");
        expect(html.toLowerCase()).not.toContain("onerror");
        expect(html.toLowerCase()).not.toContain("onclick");
        expect(html.toLowerCase()).not.toContain("ontoggle");
    });

    it("prevents DOM clobbering and strips untrusted classes except language-* on code elements", () => {
        const markdown = [
            '<div id="app" class="codeBlockWrapper"><span class="copyCodeButton copied">Fake</span></div>',
            '<a id="body" name="location" href="#section">Anchor</a>',
            '<code class="copyCodeButton language-ts extraClass">const x = 1;</code>',
            '<code class="copyCodeButton">plain</code>',
        ].join("\n\n");

        const fragment = parseHtml(renderReadme(markdown));

        const div = fragment.querySelector("div");
        expect(div?.getAttribute("id")).toBe("user-content-app");
        expect(div?.getAttribute("class")).toBeNull();

        const span = fragment.querySelector("span");
        expect(span?.getAttribute("class")).toBeNull();

        const anchor = fragment.querySelector("a");
        expect(anchor?.getAttribute("id")).toBe("user-content-body");
        expect(anchor?.getAttribute("name")).toBe("user-content-location");

        const codes = Array.from(fragment.querySelectorAll("code"));
        expect(codes[0]?.getAttribute("class")).toBe("language-ts");
        expect(codes[1]?.getAttribute("class")).toBeNull();
    });

    it("hardens external and protocol-relative links and scrubs target and rel on non-external links", () => {
        const markdown = [
            '<a href=" HTTPS://example.com/docs " target="_self" rel="opener">Docs</a>',
            '<a href="//evil.example/path" target="_self" rel="opener">Protocol-relative</a>',
            '<a href="#section" target="_top" rel="opener">Section</a>',
            '<a href="mailto:test@example.com" target="_blank" rel="opener">Mail</a>',
        ].join("\n\n");

        const fragment = parseHtml(renderReadme(markdown));
        const [httpsLink, protocolRelativeLink, anchorLink, mailLink] =
            Array.from(fragment.querySelectorAll("a"));

        expect(httpsLink?.getAttribute("target")).toBe("_blank");
        expect(httpsLink?.getAttribute("rel")).toBe("noopener noreferrer");

        expect(protocolRelativeLink?.getAttribute("target")).toBe("_blank");
        expect(protocolRelativeLink?.getAttribute("rel")).toBe(
            "noopener noreferrer",
        );

        expect(anchorLink?.getAttribute("href")).toBe("#section");
        expect(anchorLink?.getAttribute("target")).toBeNull();
        expect(anchorLink?.getAttribute("rel")).toBeNull();

        expect(mailLink?.getAttribute("href")).toBe("mailto:test@example.com");
        expect(mailLink?.getAttribute("target")).toBeNull();
        expect(mailLink?.getAttribute("rel")).toBeNull();
    });

    it("isolates DOMPurify hooks from the shared global DOMPurify singleton", () => {
        renderReadme("[Example](https://example.com)");

        const globalOutput = DOMPurify.sanitize(
            '<a href="https://example.com">Example</a>',
        );
        const fragment = parseHtml(globalOutput);
        const anchor = fragment.querySelector("a");

        expect(anchor?.getAttribute("target")).toBeNull();
        expect(anchor?.getAttribute("rel")).toBeNull();
    });
});
