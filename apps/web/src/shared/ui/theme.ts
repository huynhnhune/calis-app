import { createSystem, defaultConfig, defineConfig, defineRecipe, defineSlotRecipe } from '@chakra-ui/react';

const theme = defineConfig({
  preflight: false,
  globalCss: {
    ':root': {
      '--bg': '#edf0eb', '--surface': '#fff', '--surface-2': '#e2e7e0', '--line': '#d0d8cf',
      '--fg': '#15201b', '--muted': '#58665f', '--accent': '#1d6a4f', '--accent-soft': '#d5e8dd',
      '--on-accent': '#fff', '--good': '#1d6a4f', '--good-soft': '#d5e8dd', '--flame': '#a84412',
      '--flame-soft': '#fae2d5', '--on-flame': '#fff', '--warn': '#765000', '--warn-soft': '#faedce',
      '--danger': '#a02c22', '--action': '#5bc598', '--on-action': '#0c231a',
      '--font-display': '"Be Vietnam Pro", system-ui, sans-serif',
      '--font-numeric': ' "Be Vietnam Pro", system-ui, sans-serif',
      '@media (prefers-color-scheme: dark)': {
        colorScheme: 'dark', '--bg': '#0e1311', '--surface': '#161d19', '--surface-2': '#1f2823',
        '--line': '#2b3630', '--fg': '#e5ebe7', '--muted': '#97a59d', '--accent': '#5bc598',
        '--accent-soft': '#1c3a2d', '--on-accent': '#0c231a', '--good': '#5bc598', '--good-soft': '#1c3a2d',
        '--flame': '#ff8a50', '--flame-soft': '#3b2318', '--on-flame': '#291408',
        '--warn': '#f0c765', '--warn-soft': '#3e321b', '--danger': '#ff9a91',
      },
    },
  },
  theme: {
    tokens: {
      fonts: { heading: { value: 'var(--font-display)' }, body: { value: 'var(--font-body)' } },
    },
    semanticTokens: {
      colors: {
        bg: { DEFAULT: { value: 'var(--bg)' }, panel: { value: 'var(--surface)' } },
        fg: { DEFAULT: { value: 'var(--fg)' }, muted: { value: 'var(--muted)' } },
        action: { value: 'var(--action)' }, actionText: { value: 'var(--on-action)' },
        success: { value: 'var(--good)' }, warning: { value: 'var(--warn)' }, danger: { value: 'var(--danger)' },
      },
    },
    recipes: {
      button: defineRecipe({ variants: { variant: {
        solid: { bg: 'action', color: 'actionText', borderColor: 'action', _hover: { filter: 'brightness(.94)' } },
        outline: { bg: 'bg.panel', color: 'fg', borderColor: 'var(--line)' },
        ghost: { bg: 'transparent', color: 'var(--accent)', _hover: { bg: 'var(--accent-soft)' } },
      } } }),
      badge: defineRecipe({ base: { borderRadius: 'full', fontSize: 'var(--fs-caption)' } }),
    },
    slotRecipes: {
      card: defineSlotRecipe({ slots: ['root', 'header', 'body', 'footer', 'title', 'description'], base: {
        root: { color: 'fg', borderRadius: '16px' }, header: { padding: 0 }, body: { padding: 0 }, footer: { padding: 0 },
      } }),
      field: defineSlotRecipe({ slots: ['root', 'label', 'errorText', 'helperText', 'requiredIndicator'], base: {
        errorText: { color: 'danger' },
      } }),
      tabs: defineSlotRecipe({ slots: ['root', 'list', 'trigger', 'content', 'contentGroup', 'indicator'], base: {
        trigger: { minH: '44px' }, content: { padding: 0 },
      } }),
    },
  },
});

export const system = createSystem(defaultConfig, theme);
