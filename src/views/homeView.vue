<script setup lang="ts">
import { onMounted, ref } from "vue";
import { apiClient } from "../api/apiClient";

interface HealthPayload {
    status: "ok" | "degraded";
    database: string;
    timestamp: string;
}

const isLoading = ref(true);
const health = ref<HealthPayload | null>(null);
const errorMessage = ref<string | null>(null);

onMounted(async () => {
    try {
        const { data, error } = await apiClient.GET("/health");

        if (data) {
            health.value = data;
        } else if (error) {
            health.value = error;
        } else {
            errorMessage.value = "API returned an unexpected response.";
        }
    } catch {
        errorMessage.value = "Could not reach unwreck-api.";
    } finally {
        isLoading.value = false;
    }
});
</script>

<template>
    <div class="homeContainer">
        <section class="heroSection">
            <h1 class="heroTitle">
                unwreck<span class="brandAccent">.dev</span>
            </h1>
            <p class="heroSubtitle">
                Personal engineering hub &amp; live service index.
            </p>
        </section>

        <section class="statusPanel">
            <div class="statusBar">
                <span class="badge">GET /health</span>

                <span v-if="isLoading" class="statusValue muted">
                    Checking API...
                </span>

                <div v-else-if="health" class="statusMetrics">
                    <span class="metric">
                        <span class="dot" :class="health.status" />
                        <span>api: {{ health.status }}</span>
                    </span>
                    <span class="divider">/</span>
                    <span class="metric">
                        <span>db: {{ health.database }}</span>
                    </span>
                </div>

                <span v-else class="statusValue error">
                    <span class="dot unreachable" />
                    <span>{{ errorMessage }}</span>
                </span>
            </div>

            <p v-if="health" class="timestamp">
                last checked {{ health.timestamp }}
            </p>
        </section>
    </div>
</template>

<style scoped lang="scss">
.homeContainer {
    width: 100%;
    max-width: min(44rem, 92vw);
    margin: 0 auto;
    padding: 2.5rem 1rem 4rem;
    display: flex;
    flex-direction: column;
    align-items: center;

    @media (min-width: 40rem) {
        padding: 4rem 1rem 5rem;
    }
}

.heroSection {
    text-align: center;
    margin-bottom: 2.75rem;

    @media (min-width: 40rem) {
        margin-bottom: 3.5rem;
    }
}

.heroTitle {
    font-family: var(--uw-font-display, sans-serif);
    font-size: clamp(2rem, 6vw, 3rem);
    font-weight: 700;
    line-height: 1.15;
    letter-spacing: -0.02em;
    color: var(--uw-fg-heading);
    margin-bottom: 0.5rem;

    .brandAccent {
        color: var(--uw-brand-solid);
    }
}

.heroSubtitle {
    font-family: var(--uw-font-mono, monospace);
    font-size: 0.9375rem;
    color: var(--uw-fg-muted);
    line-height: 1.5;
    margin: 0;
}

.statusPanel {
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
}

.statusBar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    padding: 0.75rem 1rem;
    background: var(--uw-bg-surface);
    border: 2px solid var(--uw-border-default);
    border-radius: var(--uw-radius-md);
    font-family: var(--uw-font-mono, monospace);
    font-size: 0.8125rem;
}

.badge {
    font-size: 0.75rem;
    font-weight: 600;
    color: var(--uw-fg-muted);
    background: var(--uw-bg-subtle);
    padding: 0.125rem 0.5rem;
    border-radius: var(--uw-radius-xs);
    border: 1px solid var(--uw-border-subtle);
    user-select: none;
}

.statusMetrics,
.statusValue {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    color: var(--uw-fg-default);
}

.statusValue {
    &.muted {
        color: var(--uw-fg-muted);
    }

    &.error {
        color: var(--uw-danger-fg);
    }
}

.metric {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
}

.divider {
    color: var(--uw-border-strong);
}

.dot {
    width: 0.5rem;
    height: 0.5rem;
    border-radius: 50%;
    flex-shrink: 0;

    &.ok {
        background: var(--uw-success-solid);
    }

    &.degraded {
        background: var(--uw-warning-solid);
    }

    &.unreachable {
        background: var(--uw-danger-solid);
    }
}

.timestamp {
    font-family: var(--uw-font-mono, monospace);
    font-size: 0.75rem;
    color: var(--uw-fg-muted);
    text-align: right;
    margin: 0;
}
</style>
