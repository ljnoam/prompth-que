import { withBase } from './url';

export interface NavigationItem {
  label: string;
  href: string;
  description: string;
}

export const mainNavigation: NavigationItem[] = [
  {
    label: 'Explore',
    href: withBase('/explore/'),
    description: 'Browse reusable prompts, rules, skills, and related assets.'
  },
  {
    label: 'Roles',
    href: withBase('/roles/'),
    description: 'Find assets organized by contributor or consumer role.'
  },
  {
    label: 'Tools',
    href: withBase('/tools/'),
    description: 'Filter reusable assets by AI tool, IDE, or platform.'
  },
  {
    label: 'Business Areas',
    href: withBase('/areas/'),
    description: 'Navigate assets through product, engineering, security, and operations contexts.'
  },
  {
    label: 'Activity',
    href: withBase('/activity/'),
    description: 'See recent contributions across the catalog.'
  },
  {
    label: 'Contributors',
    href: withBase('/contributors/'),
    description: 'Recognize catalog contributors and their badges.'
  },
  {
    label: 'Collections',
    href: withBase('/collections/'),
    description: 'Open curated groups of prompts, rules, skills, and roles.'
  },
  {
    label: 'Contribute',
    href: withBase('/contribute/'),
    description: 'Prepare a validated Markdown contribution for review.'
  }
];
