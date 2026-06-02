export const badgeRegistry = {
  'first-contribution': {
    label: 'First Contribution',
    description: 'Made their first commit to the catalog.',
    icon: '',
    tone: 'mint'
  },
  'ten-prompts': {
    label: '10 Prompts',
    description: 'Authored or edited 10+ catalog items.',
    icon: '',
    tone: 'mint'
  },
  polymath: {
    label: 'Polymath',
    description: 'Contributed across 3+ content types.',
    icon: '',
    tone: 'violet'
  },
  curator: {
    label: 'Curator',
    description: 'Built at least one collection.',
    icon: '',
    tone: 'amber'
  },
  veteran: {
    label: 'Veteran',
    description: '6+ months of activity.',
    icon: '',
    tone: 'slate'
  }
} as const;

export type BadgeId = keyof typeof badgeRegistry;
