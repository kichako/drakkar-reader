import { defineConfig } from "vitest/config";

export default defineConfig({
    test: {
        globals: true,
        // The core needs no browser; the React components and DOM controllers are tested with jsdom.
        environment: "jsdom",
        include: ["tests/**/*.test.{ts,tsx}"],
        setupFiles: ["tests/setup.ts"],
    },
});
