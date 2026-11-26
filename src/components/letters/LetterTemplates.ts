import type { LetterTemplate } from '@/types';

export interface TemplateConfig {
  id: LetterTemplate;
  name: string;
  subtitle: string;
  cardClass: string;
  titleClass: string;
  bodyClass: string;
}

export const LETTER_TEMPLATES: Record<LetterTemplate, TemplateConfig> = {
  vintage: {
    id: 'vintage',
    name: 'Vintage Paper',
    subtitle: 'Ruled warm cream stationery',
    cardClass: 'stationery-vintage text-ink-900',
    titleClass: 'font-serif italic text-xl text-ink-900',
    bodyClass: 'font-serif text-[15px] leading-[28px] text-ink-900',
  },
  polaroid: {
    id: 'polaroid',
    name: 'Polaroid Card',
    subtitle: 'Crisp white border & keepsake note',
    cardClass: 'stationery-polaroid text-ink-900 pb-10',
    titleClass: 'font-serif text-lg tracking-tight text-ink-900',
    bodyClass: 'font-sans text-[15px] leading-relaxed text-ink-700',
  },
  minimal: {
    id: 'minimal',
    name: 'Minimalist Stationery',
    subtitle: 'Clean linen card with terracotta rule',
    cardClass: 'stationery-minimal border-l-4 border-l-terracotta-600 text-ink-900',
    titleClass: 'font-serif text-xl text-ink-900',
    bodyClass: 'font-sans text-[15px] leading-relaxed text-ink-700',
  },
};
