import { createApp } from "vue";
import { createPinia } from "pinia";
import { router } from "./router";
import "./style.css";
import App from "./App.vue";

// Preserve links from the first version when moving to Vue Router hash history.
if (/^#(home|learn|compare|library|stats|settings)$/.test(location.hash))
  location.hash = "#/" + location.hash.slice(1);
createApp(App).use(createPinia()).use(router).mount("#app");
if ("serviceWorker" in navigator && import.meta.env.PROD)
  window.addEventListener("load", () =>
    navigator.serviceWorker.register("./sw.js"),
  );
