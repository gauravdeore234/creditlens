// CreditLens — "obsidian & champagne" CRED-premium theme.
// Single source of truth for color, type, spacing, and radii.

export const colors = {
  bg: '#08080A',          // obsidian — app background
  surface: '#141416',     // surface — cards
  surfaceHigh: '#1C1C1F', // raised — inputs, stat blocks, keys
  border: '#242428',      // hairline separators
  primary: '#D4A857',     // champagne gold — primary accent
  primarySoft: 'rgba(212,168,87,0.13)', // gold tint for chips/keys
  onPrimary: '#08080A',   // text on gold
  amber: '#E0A45B',
  success: '#D4A857',     // positive states reuse champagne
  warning: '#E0A45B',
  danger: '#E5615A',      // overspend / destructive
  text: '#F5F3EE',        // primary text
  textSec: '#8A8882',     // muted
  textTer: '#56555A',     // dimmest
};

// Font families (loaded in app/_layout.tsx). `mono` numerals use tabular figures.
export const font = {
  regular: 'SpaceGrotesk_400Regular',
  medium: 'SpaceGrotesk_500Medium',
  semibold: 'SpaceGrotesk_600SemiBold',
  bold: 'SpaceGrotesk_700Bold',
  mono: 'JetBrainsMono_500Medium',
  monoBold: 'JetBrainsMono_700Bold',
};

export const sp = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48 };
export const r = { sm: 10, md: 14, lg: 20, xl: 28, full: 999 };

// Default palette for new cards — champagne, platinum, terracotta, teal, …
export const CARD_COLORS = [
  '#D4A857', // champagne gold
  '#C2C6CC', // platinum silver
  '#C9703F', // terracotta
  '#3FB8A0', // teal
  '#E0A45B', // amber
  '#E5615A', // coral
  '#8A8882', // muted
  '#7C8CDE', // periwinkle
];
