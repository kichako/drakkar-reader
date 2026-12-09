import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Playground for trying the reader by hand (pnpm dev). Not published.
export default defineConfig({ plugins: [react()], server: { port: 5310, host: true } });
