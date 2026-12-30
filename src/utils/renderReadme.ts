import DOMPurify, {
    type Config,
    type DOMPurify as DOMPurifyInstance,
} from "dompurify";
import { marked } from "marked";

const EXTERNAL_URL_REGEX = /^\s*(?:https?:)?\/\//i;
const CODE_LANGUAGE_CLASS_REGEX = /^language-[a-z0-9_+-]+$/i;
const ALLOWED_CHECKBOX_ATTRS = new Set(["type", "checked", "disabled"]);

const SANITIZE_CONFIG: Config = {
    USE_PROFILES: { html: true },
    SANITIZE_NAMED_PROPS: true,
    ALLOW_DATA_ATTR: false,
    FORBID_TAGS: [
        "style",
        "iframe",
        "object",
        "embed",
        "form",
        "button",
        "select",
        "textarea",
        "option",
        "optgroup",
        "fieldset",
        "legend",
        "label",
        "datalist",
        "dialog",
        "audio",
        "video",
        "track",
        "canvas",
        "meter",
        "progress",
        "output",
    ],
    FORBID_ATTR: [
        "style",
        "tabindex",
        "autofocus",
        "autoplay",
        "popover",
        "popovertarget",
        "popovertargetaction",
        "command",
        "commandfor",
        "hidden",
    ],
};

let readmePurifier: DOMPurifyInstance | null = null;

function getReadmePurifier(): DOMPurifyInstance {
    if (readmePurifier) {
        return readmePurifier;
    }

    const purifier = DOMPurify();

    // Only allow GFM task-list checkboxes; strip all other <input> elements.
    purifier.addHook("afterSanitizeElements", (node) => {
        if (node.nodeType !== Node.ELEMENT_NODE) {
            return;
        }

        const element = node as Element;
        if (element.tagName.toUpperCase() !== "INPUT") {
            return;
        }

        const inputType = element.getAttribute("type")?.trim().toLowerCase();
        if (inputType !== "checkbox") {
            element.remove();
        }
    });

    purifier.addHook("afterSanitizeAttributes", (node) => {
        const tagName = node.tagName.toUpperCase();

        if (node.hasAttribute("class")) {
            if (tagName === "CODE") {
                const languageClass = node
                    .getAttribute("class")
                    ?.split(/\s+/)
                    .find((token) => CODE_LANGUAGE_CLASS_REGEX.test(token));

                if (languageClass) {
                    node.setAttribute("class", languageClass);
                } else {
                    node.removeAttribute("class");
                }
            } else {
                node.removeAttribute("class");
            }
        }

        if (tagName === "INPUT") {
            for (const attr of Array.from(node.attributes)) {
                if (!ALLOWED_CHECKBOX_ATTRS.has(attr.name.toLowerCase())) {
                    node.removeAttribute(attr.name);
                }
            }
            node.setAttribute("type", "checkbox");
            node.setAttribute("disabled", "");
        }

        if (tagName === "A") {
            const href = node.getAttribute("href");
            if (href && EXTERNAL_URL_REGEX.test(href)) {
                node.setAttribute("target", "_blank");
                node.setAttribute("rel", "noopener noreferrer");
            } else {
                node.removeAttribute("target");
                node.removeAttribute("rel");
            }
        }

        if (tagName === "IMG") {
            node.setAttribute("loading", "lazy");
            node.setAttribute("decoding", "async");
        }
    });

    readmePurifier = purifier;
    return purifier;
}

export function renderReadme(markdown: string): string {
    if (!markdown.trim()) {
        return "";
    }

    const rawHtml = marked.parse(markdown, { async: false, gfm: true });
    return getReadmePurifier().sanitize(rawHtml, SANITIZE_CONFIG);
}
