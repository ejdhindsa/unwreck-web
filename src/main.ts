import "@unwreck/core/reset";
import "@unwreck/core/fonts.css";
import "@unwreck/core/css";
import { createApp } from "vue";
import app from "./app.vue";
import { router } from "./router";
import "./styles/main.scss";

createApp(app).use(router).mount("#app");
