import { defineConfig } from "tsdown";

// Two public entry points: the framework-agnostic core and the React adapter. React is never bundled: the consuming app provides it.
export default defineConfig({
    entry: { "core/index": "src/core/index.ts", "react/index": "src/react/index.ts" },
    format: "esm",
    dts: true,
    clean: true,
    platform: "neutral",
    deps: { neverBundle: ["react", "react-dom", "react/jsx-runtime"] },
    outputOptions: {
        // The React components run in the browser: Next (App Router) detects this through the directive at the top of the file.
        banner: chunk => chunk.name === "react/index" ? "\"use client\";" : "",
    },
});
