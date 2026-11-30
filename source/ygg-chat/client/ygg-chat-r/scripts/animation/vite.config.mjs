import {defineConfig} from 'vite';
import {fileURLToPath} from 'node:url';
import {writePreviewBuild} from './lib/preview-build.mjs';
const root=fileURLToPath(new URL('.',import.meta.url));
export default defineConfig({plugins:[{name:'hadron-preview-build',writeBundle:()=>writePreviewBuild(root)}],build:{rollupOptions:{input:{preview:fileURLToPath(new URL('./index.html',import.meta.url)),embed:fileURLToPath(new URL('./embed.html',import.meta.url))}}}});
