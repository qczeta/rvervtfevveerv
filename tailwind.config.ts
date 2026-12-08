import type { Config } from 'tailwindcss'
import { olympusTailwindConfig } from './src/design-system/tokens/generated/tailwind.config'

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/icons/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    // Olympus generated token extension — refreshed with the design system.
    extend: olympusTailwindConfig.theme.extend as unknown as NonNullable<Config['theme']>['extend'],
  },
  plugins: [],
}
export default config
