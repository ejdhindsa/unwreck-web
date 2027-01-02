export const SITE_NAME = "unwreck.dev";

export const DEFAULT_DESCRIPTION =
    "Ekamjot Singh's engineering hub — public GitHub repositories, READMEs, merged pull requests, and recent commits.";

export const NOT_FOUND_TITLE = "404 Not Found";

export const NOT_FOUND_DESCRIPTION =
    "The requested page or repository could not be found on unwreck.dev.";

export interface PageMetaInput {
    title?: string | null;
    description?: string | null;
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
}
