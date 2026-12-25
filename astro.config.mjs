// @ts-check
import { defineConfig, fontProviders } from 'astro/config';

// https://astro.build/config
export default defineConfig({
  fonts: [
    { name: 'Inter Tight', cssVariable: '--font-utama', provider: fontProviders.fontsource(), weights: [400, 600], styles: ['normal'], subsets: ['latin'], fallbacks: ['Arial', 'sans-serif'] },
    { name: 'VT323', cssVariable: '--font-label', provider: fontProviders.fontsource(), weights: [400], styles: ['normal'], subsets: ['latin'], fallbacks: ['monospace'] },
  ],
});
