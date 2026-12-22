import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://e-commerce-gabriel.vercel.app',
  vite: {
    plugins: [tailwindcss()]
  }
});
