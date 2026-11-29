import {defineConfig} from 'vite';
import {fileURLToPath} from 'node:url';
export default defineConfig({build:{rollupOptions:{input:{preview:fileURLToPath(new URL('./index.html',import.meta.url)),embed:fileURLToPath(new URL('./embed.html',import.meta.url))}}}});
