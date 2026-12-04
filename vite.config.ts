import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vite";
import { contentPlugin } from "./scripts/content/vite-plugin.ts";

export default defineConfig({
  base: "/my-profile/",
  plugins: [vue(), contentPlugin()],
});
