export const SITE_NAME = "unwreck.dev";

export const SITE_ORIGIN = "https://unwreck.dev";

export const DEFAULT_DESCRIPTION =
    "Ekamjot Singh's engineering hub — public GitHub repositories, READMEs, merged pull requests, and recent commits.";

export const NOT_FOUND_TITLE = "404 Not Found";

export const NOT_FOUND_DESCRIPTION =
    "The requested page or repository could not be found on unwreck.dev.";

export interface PageMetaInput {
    title?: string | null;
    description?: string | null;
    canonicalPath?: string | null;
}

function normalizeText(value?: string | null): string {
    return value ? value.replace(/\s+/g, " ").trim() : "";
}

export function formatPageTitle(title?: string | null): string {
    const trimmed = normalizeText(title);
    if (!trimmed || trimmed === SITE_NAME) {
        return SITE_NAME;
    }
    return `${trimmed} | ${SITE_NAME}`;
}

export function formatDossierDescription(
    name: string,
    description?: string | null,
): string {
    const normalizedDescription = normalizeText(description);
    if (normalizedDescription) {
        return normalizedDescription;
    }
    const normalizedName = normalizeText(name) || "this repository";
    return `README, merged pull requests, and recent commits for ${normalizedName} on ${SITE_NAME}.`;
}

export function formatCanonicalUrl(path: string): string {
    const trimmed = path.trim();
    const queryIndex = trimmed.indexOf("?");
    const hashIndex = trimmed.indexOf("#");

    let end = trimmed.length;
    if (queryIndex !== -1 && queryIndex < end) {
        end = queryIndex;
    }
    if (hashIndex !== -1 && hashIndex < end) {
        end = hashIndex;
    }

    let pathname = trimmed.slice(0, end);
    if (!pathname.startsWith("/")) {
        pathname = `/${pathname}`;
    }

    let trailingEnd = pathname.length;
    while (trailingEnd > 1 && pathname.charCodeAt(trailingEnd - 1) === 47) {
        trailingEnd -= 1;
    }

    return `${SITE_ORIGIN}${pathname.slice(0, trailingEnd)}`;
}

function syncCanonicalTag(canonicalPath?: string | null): void {
    if (canonicalPath === undefined) {
        return;
    }

    if (canonicalPath === null) {
        for (const tag of document.head.querySelectorAll(
            'link[rel="canonical"]',
        )) {
            tag.remove();
        }
        return;
    }

    let canonicalTag = document.head.querySelector<HTMLLinkElement>(
        'link[rel="canonical"]',
    );

    if (!canonicalTag) {
        canonicalTag = document.createElement("link");
        canonicalTag.rel = "canonical";
        document.head.appendChild(canonicalTag);
    }

    canonicalTag.href = formatCanonicalUrl(canonicalPath);
}

export function applyPageMeta(meta: PageMetaInput): void {
    if (typeof document === "undefined") {
        return;
    }

    document.title = formatPageTitle(meta.title);

    const description = normalizeText(meta.description) || DEFAULT_DESCRIPTION;
    let descriptionTag = document.head.querySelector<HTMLMetaElement>(
        'meta[name="description"]',
    );

    if (!descriptionTag) {
        descriptionTag = document.createElement("meta");
        descriptionTag.name = "description";
        document.head.appendChild(descriptionTag);
    }

    descriptionTag.content = description;
    syncCanonicalTag(meta.canonicalPath);
}
