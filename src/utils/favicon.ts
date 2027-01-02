import {
    getPalette,
    palettes,
    resolve,
    subscribe,
    type PaletteName,
    type ResolvedTheme,
} from "@unwreck/core/theme";

const WRENCH_PATH =
    "M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.106-3.105c.32-.322.863-.22.983.218a6 6 0 0 1-8.259 7.057l-7.91 7.91a1 1 0 0 1-2.999-3l7.91-7.91a6 6 0 0 1 7.057-8.259c.438.12.54.662.219.984z";

const DEFAULT_TILE_COLOR = "#469428";

const FAVICON_STROKE_COLORS: Record<
    PaletteName,
    Record<ResolvedTheme, string>
> = {
    unmown: {
        light: "#0a1008",
        dark: "#0a1008",
    },
    unburnt: {
        light: "#ffffff",
        dark: "#09140e",
    },
    unlit: {
        light: "#ffffff",
        dark: "#0a1220",
    },
};

const PALETTE_BRAND_BY_NAME = new Map(
    palettes.map((entry) => [entry.name, entry.brand]),
);

function canUseMatchMedia(): boolean {
    return (
        typeof window !== "undefined" && typeof window.matchMedia === "function"
    );
}

export function buildFaviconSvg(
    theme: ResolvedTheme,
    palette: PaletteName,
): string {
    const tileColor =
        PALETTE_BRAND_BY_NAME.get(palette)?.[theme] ?? DEFAULT_TILE_COLOR;
    const strokeColor = FAVICON_STROKE_COLORS[palette][theme];

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="${tileColor}"/><path fill="none" stroke="${strokeColor}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" transform="translate(6.16 6.16) scale(0.82)" d="${WRENCH_PATH}"/></svg>`;
}

export function buildFaviconDataUrl(
    theme: ResolvedTheme,
    palette: PaletteName,
): string {
    return `data:image/svg+xml,${encodeURIComponent(buildFaviconSvg(theme, palette))}`;
}

export function applyThemeFavicon(
    theme: ResolvedTheme,
    palette: PaletteName,
): void {
    if (typeof document === "undefined") {
        return;
    }

    let iconLink =
        document.head.querySelector<HTMLLinkElement>('link[rel="icon"]');

    if (!iconLink) {
        iconLink = document.createElement("link");
        iconLink.rel = "icon";
        document.head.appendChild(iconLink);
    }

    iconLink.type = "image/svg+xml";
    iconLink.href = buildFaviconDataUrl(theme, palette);
}

export function initThemeFavicon(): () => void {
    if (!canUseMatchMedia()) {
        return () => {};
    }

    applyThemeFavicon(resolve(), getPalette());

    return subscribe((nextTheme, nextPalette) => {
        applyThemeFavicon(nextTheme, nextPalette);
    });
}
