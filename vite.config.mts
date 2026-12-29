import { execFileSync } from "node:child_process";
import { cloudflare } from "@cloudflare/vite-plugin";
import { defineConfig } from "vite";

// Generate the entrypoint before the Cloudflare plugin resolves it on a fresh checkout.
export default defineConfig(() => {
  execFileSync("npm", ["run", "build:worker"], { stdio: "inherit" });
  return { plugins: [cloudflare()] };
});
