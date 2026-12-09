<script setup lang="ts">
const currentYear = new Date().getFullYear();
</script>

<template>
    <footer class="footer">
        <div class="footerContainer">
            <p class="copyrightText">&copy; {{ currentYear }} unwreck.dev</p>
            <nav class="footerLinks">
                <a
                    href="https://ekamjot.me"
                    target="_blank"
                    rel="noopener noreferrer"
                >
                    ekamjot.me
                </a>
                <a
                    href="https://github.com/ejdhindsa"
                    target="_blank"
                    rel="noopener noreferrer"
                >
                    GitHub
                </a>
            </nav>
        </div>
    </footer>
</template>

<style scoped lang="scss">
.footer {
    border-top: 1px solid var(--uw-border-subtle);
    background-color: var(--uw-bg-surface);
    margin-top: auto;
}

.footerContainer {
    max-width: var(--uw-breakpoint-xl);
    margin: 0 auto;
    padding: 16px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;

    @media (min-width: 40rem) {
        padding: 16px 24px;
    }
}

.copyrightText {
    font-size: var(--uw-font-size-xs);
    color: var(--uw-fg-muted);
    margin: 0;
}

.footerLinks {
    display: flex;
    align-items: center;
    gap: 16px;
    font-family: var(--uw-font-mono, monospace);
    font-size: var(--uw-font-size-xs);

    a {
        color: var(--uw-fg-muted);
        text-decoration: none;
        transition: color 0.15s ease;

        &:hover {
            color: var(--uw-brand-solid);
        }

        &:focus-visible {
            outline: 2px solid var(--uw-focus-ring);
            outline-offset: 2px;
        }
    }
}
</style>
