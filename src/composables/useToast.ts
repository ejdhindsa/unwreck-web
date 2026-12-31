import { readonly, ref } from "vue";

export const ToastType = {
    Success: "success",
    Error: "error",
    Info: "info",
    Warning: "warning",
} as const;
export type ToastType = (typeof ToastType)[keyof typeof ToastType];

export interface ToastItem {
    id: string;
    message: string;
    type: ToastType;
    duration: number;
}

const DEFAULT_TOAST_DURATION_MS = 4000;
const MAX_VISIBLE_TOAST = 5;

const toasts = ref<ToastItem[]>([]);
const toastTimers = new Map<string, ReturnType<typeof setTimeout>>();
let fallbackIdCounter = 0;

function createToastId(): string {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
        return crypto.randomUUID();
    }

    fallbackIdCounter++;
    return `toast-${fallbackIdCounter}`;
}

function removeToast(id: string): void {
    const timer = toastTimers.get(id);
    if (timer !== undefined) {
        clearTimeout(timer);
        toastTimers.delete(id);
    }

    toasts.value = toasts.value.filter((toast) => toast.id !== id);
}

function clearToasts(): void {
    for (const toastTimer of toastTimers.values()) {
        clearTimeout(toastTimer);
    }

    toastTimers.clear();
    toasts.value = [];
}

function addToast(message: string, type: ToastType, duration = DEFAULT_TOAST_DURATION_MS): string {
    const trimmedMessage = message.trim();
    if (!trimmedMessage) {
        return "";
    }

    const id = createToastId();

    if (duration > 0) {
        const timer = setTimeout(() => removeToast(id), duration);
        toastTimers.set(id, timer);
    }

    toasts.value.push({ id, message: trimmedMessage, type, duration });

    while (toasts.value.length > MAX_VISIBLE_TOAST) {
        const oldest = toasts.value[0];
        if (oldest) {
            removeToast(oldest.id);
        }
    }

    return id;
}

function successToast(message: string, duration?: number): string {
    return addToast(message, ToastType.Success, duration);
}

function errorToast(message: string, duration?: number): string {
    return addToast(message, ToastType.Error, duration);
}

function infoToast(message: string, duration?: number): string {
    return addToast(message, ToastType.Info, duration);
}

function warningToast(message: string, duration?: number): string {
    return addToast(message, ToastType.Warning, duration);
}

export function useToast() {
    return {
        toasts: readonly(toasts),
        addToast,
        removeToast,
        clearToasts,
        successToast,
        errorToast,
        infoToast,
        warningToast,
    };
}
