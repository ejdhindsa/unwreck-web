<script setup lang="ts">
import siteFooter from "./components/layout/siteFooter.vue";
import toastContainer from "./components/layout/toastContainer.vue";
import topNavBar from "./components/layout/topNavBar.vue";
</script>

<template>
    <div class="layout">
        <topNavBar />
        <main class="mainLayout">
            <RouterView />
        </main>
        <siteFooter />
        <toastContainer />
    </div>
</template>

<style scoped lang="scss">
.layout {
    display: flex;
    flex-direction: column;
    min-height: 100vh;
}

.mainLayout {
    flex: 1;
}
</style>
