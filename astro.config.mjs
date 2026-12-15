import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import { getContainerRenderer } from '@astrojs/react/container-renderer';
import { version } from 'astro/package.json' with { type: 'json' };

// Astro 5's Vite cannot load the Vite 8 React refresh plugin.
// Use its native JSX transform and keep React island hydration.
const reactIntegration = version.startsWith('5.') ? {
  name: '@astrojs/react',
  hooks: {
    'astro:config:setup'({ addRenderer, updateConfig }) {
      addRenderer(getContainerRenderer());
      updateConfig({ vite: {
        esbuild: { jsx: 'automatic' },
        resolve: { dedupe: ['react', 'react-dom'] }
      } });
    }
  }
} : react();
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import vercel from '@astrojs/vercel';

export default defineConfig({
  site: 'https://vouchcart.in',
  output: 'static',
  adapter: vercel(),
  integrations: [reactIntegration, sitemap()],
  vite: {
    plugins: [tailwindcss()],
    build: {
      cssMinify: true
    }
  }
});
