import "@unwreck/core/reset";
import "@unwreck/core/fonts.css";
import "@fontsource-variable/ibm-plex-sans";
import "@fontsource/ubuntu-mono/400.css";
import "@fontsource/ubuntu-mono/700.css";
import "@unwreck/core/css";
import "@unwreck/core/palettes/unburnt";
import "@unwreck/core/palettes/unlit";
import { createPinia } from "pinia";
import { createApp } from "vue";
import app from "./app.vue";
import { router } from "./router";
import "./styles/main.scss";
import { initThemeFavicon } from "./utils/favicon";

initThemeFavicon();

createApp(app).use(createPinia()).use(router).mount("#app");
