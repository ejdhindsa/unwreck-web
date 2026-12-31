<script setup lang="ts">
import {
    AlertCircle,
    AlertTriangle,
    CircleCheckBig,
    Info,
    X,
} from "@lucide/vue";
import { ToastType, useToast } from "../../composables/useToast";

const { toasts, removeToast } = useToast();

function getToastRole(type: ToastType): "alert" | "status" {
    if (type === ToastType.Error || type === ToastType.Warning) {
        return "alert";
    }

    return "status";
}
</script>

<template>
    <div
        class="toastContainer"
        aria-live="polite"
        aria-label="Notifications"
        role="region"
    >
        <TransitionGroup name="toast" tag="div" class="toastList">
            <div
                v-for="toast in toasts"
                :key="toast.id"
                :class="['toastCard', toast.type]"
                :role="getToastRole(toast.type)"
            >
                <div class="toastIcon" aria-hidden="true">
                    <CircleCheckBig
                        v-if="toast.type === ToastType.Success"
                        :size="18"
                    />
                    <AlertCircle
                        v-else-if="toast.type === ToastType.Error"
                        :size="18"
                    />
                    <AlertTriangle
                        v-else-if="toast.type === ToastType.Warning"
                        :size="18"
                    />
                    <Info v-else :size="18" />
                </div>

                <div class="toastMessage">
                    {{ toast.message }}
                </div>

                <button
                    type="button"
                    class="dismissButton"
                    aria-label="Dismiss notification"
                    @click="removeToast(toast.id)"
                >
                    <X :size="16" aria-hidden="true" />
                </button>
            </div>
        </TransitionGroup>
    </div>
</template>

<style scoped lang="scss">
.toastContainer {
    position: fixed;
    left: 1rem;
    right: 1rem;
    margin-inline: auto;
    z-index: var(--uw-z-toast);
    pointer-events: none;
    max-width: calc(100vw - var(--uw-space-8));
    width: min(24rem, 100%);
    bottom: max(var(--uw-space-4), env(safe-area-inset-bottom, 1rem));

    @media (max-width: 40rem) {
        top: max(var(--uw-space-4), env(safe-area-inset-top, 1rem));
        bottom: auto;
    }
}

.toastList {
    display: flex;
    flex-direction: column-reverse;
    gap: var(--uw-space-2);

    @media (max-width: 40rem) {
        flex-direction: column;
    }
}

.toastCard {
    pointer-events: auto;
    display: flex;
    align-items: center;
    gap: var(--uw-space-3);
    padding: var(--uw-space-3) var(--uw-space-4);
    background-color: var(--uw-bg-surface);
    border: 1px solid var(--uw-border-subtle);
    border-radius: var(--uw-radius-lg);
    box-shadow: var(--uw-shadow-lg);
    color: var(--uw-fg-default);
    font-size: var(--uw-font-size-sm);
    line-height: 1.4;

    &.success {
        border-color: var(--uw-success-border);

        .toastIcon {
            color: var(--uw-success-solid);
        }
    }

    &.error {
        border-color: var(--uw-danger-border);

        .toastIcon {
            color: var(--uw-danger-solid);
        }
    }

    &.warning {
        border-color: var(--uw-warning-border);

        .toastIcon {
            color: var(--uw-warning-solid);
        }
    }

    &.info {
        border-color: var(--uw-info-border);

        .toastIcon {
            color: var(--uw-info-solid);
        }
    }
}

.toastIcon {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
}

.toastMessage {
    flex: 1;
    overflow-wrap: anywhere;
}

.dismissButton {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: transparent;
    border: none;
    padding: var(--uw-space-1);
    margin: calc(-1 * var(--uw-space-1));
    color: var(--uw-fg-muted);
    border-radius: var(--uw-radius-sm);
    cursor: pointer;
    transition:
        color var(--uw-duration-fast) var(--uw-easing-standard),
        background-color var(--uw-duration-fast) var(--uw-easing-standard);

    &:hover {
        color: var(--uw-fg-default);
        background-color: var(--uw-bg-subtle);
    }

    &:focus-visible {
        outline: 2px solid var(--uw-focus-ring);
        outline-offset: 1px;
    }
}

.toast-enter-active,
.toast-leave-active {
    transition:
        opacity var(--uw-duration-slow) var(--uw-easing-emphasized),
        transform var(--uw-duration-slow) var(--uw-easing-emphasized);
}

.toast-enter-from {
    opacity: 0;
    transform: translateY(12px) scale(0.95);
}

.toast-leave-to {
    opacity: 0;
    transform: translateY(4px) scale(0.92);
}

.toast-move {
    transition: transform var(--uw-duration-normal) var(--uw-easing-standard);
}

@media (prefers-reduced-motion: reduce) {
    .toast-enter-active,
    .toast-leave-active,
    .toast-move {
        transition: none;
    }
}
</style>
