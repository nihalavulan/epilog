import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { brand, brandCssVariables } from './src/config/brand.ts'

/** Puts the app name, description and brand colour variables into index.html. */
function brandHtml(): Plugin {
  return {
    name: 'brand-html',
    transformIndexHtml: {
      order: 'pre',
      handler: (html) => ({
        html: html.replace('%APP_NAME%', brand.appName),
        tags: [
          { tag: 'meta', attrs: { name: 'description', content: brand.tagline }, injectTo: 'head' },
          { tag: 'meta', attrs: { name: 'theme-color', content: brand.colors.indigo }, injectTo: 'head' },
          { tag: 'style', children: `:root{${brandCssVariables()}}`, injectTo: 'head' },
        ],
      }),
    },
  }
}

// Port 3000 matches the Supabase project's default Site URL (http://localhost:3000),
// so Google sign-in returns here. strictPort stops Vite silently moving elsewhere.
export default defineConfig({
  plugins: [react(), tailwindcss(), brandHtml()],
  server: { port: 3000, strictPort: true },
  preview: { port: 3000, strictPort: true },
})
