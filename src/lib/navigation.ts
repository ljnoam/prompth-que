export interface NavigationItem {
  label: string;
  href: string;
  description: string;
}

export const mainNavigation: NavigationItem[] = [
  {
    label: 'Explore',
    href: '/explore/',
    description: 'Browse reusable prompts, rules, skills, and related assets.'
  },
  {
    label: 'Roles',
    href: '/roles/',
    description: 'Find assets organized by contributor or consumer role.'
  },
  {
    label: 'Tools',
    href: '/tools/',
    description: 'Filter reusable assets by AI tool, IDE, or platform.'
  },
  {
    label: 'Business Areas',
    href: '/areas/',
    description: 'Navigate assets through product, engineering, security, and operations contexts.'
  },
  {
    label: 'Collections',
    href: '/collections/',
    description: 'Open curated groups of prompts, rules, skills, and roles.'
  },
  {
    label: 'Contribute',
    href: '/contribute/',
    description: 'Prepare a validated Markdown contribution for review.'
  }
];
