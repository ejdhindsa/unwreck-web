import DOMPurify, { type Config } from "dompurify";
import { marked } from "marked";

const EXTERNAL_URL_REGEX = /^\s*https?:\/\//i;
const SANITIZE_CONFIG: Config = {
    FORBID_TAGS: ["style", "iframe", "object", "embed", "form", "button"],
    FORBID_ATTR: ["style"],
};

DOMPurify.addHook("afterSanitizeAttributes", (node) => {
    if (node.tagName.toUpperCase() === "A") {
        const href = node.getAttribute("href");
        if (href && EXTERNAL_URL_REGEX.test(href)) {
            node.setAttribute("target", "_blank");
            node.setAttribute("rel", "noopener noreferrer");
        }
    }

    if (node.tagName.toUpperCase() === "IMG") {
        node.setAttribute("loading", "lazy");
        node.setAttribute("decoding", "async");
    }
});

export function renderReadme(markdown: string): string {
    if (!markdown.trim()) {
        return "";
    }

    const rawHtml = marked.parse(markdown, { async: false, gfm: true });
    const result = DOMPurify.sanitize(rawHtml, SANITIZE_CONFIG);

    return result;
}
