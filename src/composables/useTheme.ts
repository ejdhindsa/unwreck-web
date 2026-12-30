import {
    getPalette,
    palettes,
    resolve,
    setPalette,
    setTheme,
    subscribe,
    type PaletteName,
    type ResolvedTheme,
} from "@unwreck/core/theme";
import {
    computed,
    getCurrentScope,
    onScopeDispose,
    readonly,
    ref,
} from "vue";

interface PaletteVariantDetail {
    description: string;
    surfaceColor: string;
}

export interface ThemeOption {
    name: PaletteName;
    label: string;
    description: string;
    surfaceColor: string;
    brandColor: string;
    isActive: boolean;
}

const PALETTE_DETAILS: Record<
    PaletteName,
    Record<ResolvedTheme, PaletteVariantDetail>
> = {
    unmown: {
        light: {
            description: "Crisp daylight greens on clean paper",
            surfaceColor: "oklch(0.956 0.0242 138.4873)",
        },
        dark: {
            description: "Deep charcoal canvas with sharp green",
            surfaceColor: "oklch(0.178 0.0006 138.4873)",
        },
    },
    unburnt: {
        light: {
            description: "Warm stone tones with copper accents",
            surfaceColor: "oklch(0.956 0.0222 33.899)",
        },
        dark: {
            description: "Deep ocean teal with seagreen highlights",
            surfaceColor: "oklch(0.205 0.0202 209.93)",
        },
    },
    unlit: {
        light: {
            description: "Cool slate blue with crisp monospace",
            surfaceColor: "oklch(0.94 0.0212 259.2535)",
        },
        dark: {
            description: "Midnight navy slate with ice blue",
            surfaceColor: "oklch(0.239 0.0032 260.8268)",
        },
    },
};

function canUseMatchMedia(): boolean {
    return (
        typeof window !== "undefined" && typeof window.matchMedia === "function"
    );
}

function runWithViewTransition(update: () => void): void {
    if (
        typeof document !== "undefined" &&
        typeof document.startViewTransition === "function"
    ) {
        document.startViewTransition(update);
        return;
    }

    update();
}

export function useTheme() {
    const currentTheme = ref<ResolvedTheme>(
        canUseMatchMedia() ? resolve() : "light",
    );
    const currentPalette = ref<PaletteName>(getPalette());

    if (canUseMatchMedia()) {
        const unsubscribe = subscribe((nextTheme, nextPalette) => {
            currentTheme.value = nextTheme;
            currentPalette.value = nextPalette;
        });

        if (getCurrentScope()) {
            onScopeDispose(unsubscribe);
        }
    }

    const themeOptions = computed<ThemeOption[]>(() => {
        const mode = currentTheme.value;

        return palettes.map((palette) => ({
            name: palette.name,
            label: palette[mode],
            description: PALETTE_DETAILS[palette.name][mode].description,
            surfaceColor: PALETTE_DETAILS[palette.name][mode].surfaceColor,
            brandColor: palette.brand[mode],
            isActive: palette.name === currentPalette.value,
        }));
    });

    const toggleTheme = (): void => {
        const nextTheme: ResolvedTheme =
            currentTheme.value === "dark" ? "light" : "dark";

        runWithViewTransition(() => {
            setTheme(nextTheme);
            currentTheme.value = nextTheme;
        });
    };

    const selectPalette = (palette: PaletteName): void => {
        if (palette === currentPalette.value) {
            return;
        }

        runWithViewTransition(() => {
            setPalette(palette);
            currentPalette.value = palette;
        });
    };

    return {
        currentTheme: readonly(currentTheme),
        currentPalette: readonly(currentPalette),
        themeOptions,
        toggleTheme,
        selectPalette,
    };
}
