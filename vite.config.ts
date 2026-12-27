import { defineConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import { nitro } from "nitro/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import tsConfigPaths from "vite-tsconfig-paths";

// Standard TanStack Start + Vite setup. Local and Node hosts use Nitro's
// node-server preset (`node .output/server/index.mjs`). On Vercel, leave the
// preset unset so Nitro writes the Vercel output the host expects.
const nitroPreset =
  process.env["VERCEL"] || process.env["NITRO_PRESET"] ? undefined : "node-server";

export default defineConfig({
  plugins: [
    tsConfigPaths({ projects: ["./tsconfig.json"] }),
    tailwindcss(),
    tanstackStart({
      // Keep the custom SSR error wrapper in src/server.ts.
      server: { entry: "server" },
    }),
    nitro(nitroPreset ? { preset: nitroPreset } : {}),
    viteReact(),
  ],
});
