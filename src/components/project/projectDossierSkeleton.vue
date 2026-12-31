<script setup lang="ts">
import skeletonBlock from "../common/skeletonBlock.vue";

const ACTIVITY_SECTIONS = 2;
const ACTIVITY_ROW_COUNT = 5;
</script>

<template>
    <div
        class="dossierSkeleton"
        role="status"
        aria-label="Loading repository dossier"
    >
        <div class="skeletonBody">
            <div class="headerSkeleton">
                <div class="titleRow">
                    <skeletonBlock width="14rem" height="2rem" />
                    <div class="linkRow">
                        <skeletonBlock width="5.25rem" height="2rem" />
                        <skeletonBlock width="5.75rem" height="2rem" />
                    </div>
                </div>

                <div class="descriptionLines">
                    <skeletonBlock width="72%" height="0.95rem" />
                    <skeletonBlock width="48%" height="0.95rem" />
                </div>

                <div class="metaStripSkeleton">
                    <skeletonBlock width="5.5rem" height="0.875rem" />
                    <skeletonBlock width="3.5rem" height="0.875rem" />
                    <skeletonBlock width="6rem" height="0.875rem" />
                    <skeletonBlock width="6.75rem" height="0.875rem" />
                    <skeletonBlock width="7rem" height="0.875rem" />
                </div>

                <div class="topicRow">
                    <skeletonBlock
                        width="4.5rem"
                        height="1.35rem"
                        radius="var(--uw-radius-xs)"
                    />
                    <skeletonBlock
                        width="5.5rem"
                        height="1.35rem"
                        radius="var(--uw-radius-xs)"
                    />
                    <skeletonBlock
                        width="4rem"
                        height="1.35rem"
                        radius="var(--uw-radius-xs)"
                    />
                </div>
            </div>

            <div class="mobileTabsSkeleton">
                <skeletonBlock width="100%" height="2.35rem" />
                <skeletonBlock width="100%" height="2.35rem" />
                <skeletonBlock width="100%" height="2.35rem" />
            </div>

            <div class="activityGridSkeleton">
                <div
                    v-for="sectionIndex in ACTIVITY_SECTIONS"
                    :key="sectionIndex"
                    class="activitySkeleton"
                >
                    <div class="sectionHeaderSkeleton">
                        <skeletonBlock width="11rem" height="1.15rem" />
                        <skeletonBlock
                            width="2rem"
                            height="1.35rem"
                            radius="var(--uw-radius-xs)"
                        />
                    </div>

                    <div class="listSkeleton">
                        <div
                            v-for="rowIndex in ACTIVITY_ROW_COUNT"
                            :key="rowIndex"
                            class="rowSkeleton"
                        >
                            <div class="rowMain">
                                <skeletonBlock width="72%" height="0.9rem" />
                                <skeletonBlock width="44%" height="0.72rem" />
                            </div>
                            <skeletonBlock width="4.25rem" height="0.8rem" />
                        </div>
                    </div>
                </div>
            </div>

            <div class="readmeSectionSkeleton">
                <div class="sectionHeaderSkeleton">
                    <skeletonBlock width="6.5rem" height="1.15rem" />
                </div>

                <div class="readmeCardSkeleton">
                    <skeletonBlock width="14rem" height="1.4rem" />
                    <skeletonBlock width="100%" height="0.9rem" />
                    <skeletonBlock width="94%" height="0.9rem" />
                    <skeletonBlock width="82%" height="0.9rem" />
                    <skeletonBlock
                        width="100%"
                        height="7rem"
                        radius="var(--uw-radius-md)"
                    />
                    <skeletonBlock width="11rem" height="1.2rem" />
                    <skeletonBlock width="96%" height="0.9rem" />
                    <skeletonBlock width="85%" height="0.9rem" />
                </div>
            </div>
        </div>
    </div>
</template>

<style scoped lang="scss">
.dossierSkeleton {
    width: 100%;
    min-width: 0;
    container-type: inline-size;
    container-name: dossierSkeleton;
}

.skeletonBody {
    display: flex;
    flex-direction: column;
    gap: 1.75rem;
    min-width: 0;
}

.headerSkeleton {
    display: flex;
    flex-direction: column;
    gap: 0.875rem;
    padding-bottom: 1.5rem;
    border-bottom: 1px solid var(--uw-border-subtle);
}

.titleRow {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 0.75rem 1rem;
}

.linkRow {
    display: inline-flex;
    gap: 0.5rem;
}

.descriptionLines {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    max-width: 56rem;
}

.metaStripSkeleton {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem 1rem;
    padding: 0.7rem 0.95rem;
    background: var(--uw-bg-subtle);
    border: 2px solid var(--uw-border-default);
    border-radius: var(--uw-radius-md);
}

.topicRow {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
}

.mobileTabsSkeleton {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 0.25rem;
    padding: 0.25rem;
    background: var(--uw-bg-subtle);
    border: 1px solid var(--uw-border-default);
    border-radius: var(--uw-radius-md);

    @media (min-width: 52rem) {
        display: none;
    }
}

.activityGridSkeleton {
    display: none;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 1.5rem;
    align-items: stretch;
    min-width: 0;

    @media (min-width: 52rem) {
        display: grid;
    }
}

.activitySkeleton {
    display: flex;
    flex-direction: column;
    gap: 0.65rem;
    min-width: 0;
}

.sectionHeaderSkeleton {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
}

.listSkeleton {
    background: var(--uw-bg-subtle);
    border: 1px solid var(--uw-border-default);
    border-radius: var(--uw-radius-md);
    overflow: hidden;

    @media (min-width: 52rem) {
        min-height: 20rem;
    }
}

.rowSkeleton {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.875rem;
    padding: 0.7rem 0.9rem;
    border-bottom: 1px solid var(--uw-border-subtle);

    &:last-child {
        border-bottom: 0;
    }
}

.rowMain {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
    flex: 1;
    min-width: 0;
}

.readmeSectionSkeleton {
    display: flex;
    flex-direction: column;
    gap: 0.65rem;
    min-width: 0;
}

.readmeCardSkeleton {
    display: flex;
    flex-direction: column;
    gap: 0.85rem;
    background: var(--uw-bg-canvas);
    border: 1px solid var(--uw-border-default);
    border-radius: var(--uw-radius-md);
    padding: 1.125rem 1rem;

    @media (min-width: 40rem) {
        padding: 1.5rem 1.75rem;
    }
}

@container dossierSkeleton (max-width: 34rem) {
    .skeletonBody {
        gap: 1.25rem;
    }

    .metaStripSkeleton {
        padding: 0.65rem 0.75rem;
    }

    .rowSkeleton {
        flex-direction: column;
        align-items: flex-start;
        gap: 0.5rem;
    }
}
</style>
