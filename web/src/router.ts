import { createRouter, createWebHashHistory } from "vue-router";
import WorkspaceView from "./views/WorkspaceView.vue";

const names = [
  "home",
  "learn",
  "compare",
  "library",
  "stats",
  "settings",
] as const;
export const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: "/", redirect: { name: "home" } },
    ...names.map((name) => ({
      path: `/${name}`,
      name,
      component: WorkspaceView,
    })),
    { path: "/:pathMatch(.*)*", redirect: { name: "home" } },
  ],
});
