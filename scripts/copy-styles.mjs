// Copies the (optional) styles to dist/styles.css. They are plain CSS: no Tailwind or other preprocessor is needed to use them.
import { copyFile, mkdir } from "node:fs/promises";

await mkdir("dist", { recursive: true });
await copyFile("src/styles/index.css", "dist/styles.css");
