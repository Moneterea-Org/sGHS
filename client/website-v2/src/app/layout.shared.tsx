import type { BaseLayoutProps, LinkItemType } from 'fumadocs-ui/layouts/shared';
import { Icons } from '@/components/icons/icons';

export const title = 'sGHS';
export const description =
  'sGHS (Stable Ghana Cedi) — a 1:1 asset-backed digital representation of the Ghanaian cedi. Fully backed by real cedi reserves, transparent, regulated, and built to power Ghana’s next financial era. Built by Moneterea.';
export const owner = 'sGHS';
export const companyName = 'Moneterea';

export const baseOptions: BaseLayoutProps = {
  nav: {
    title,
  },
  githubUrl: undefined,
};

export const linkItems: LinkItemType[] = [
  {
    icon: <Icons.home />,
    text: 'Home',
    url: '/',
    active: 'url',
  },
  {
    icon: <Icons.info />,
    text: 'Why sGHS',
    url: '/why-sghs',
    active: 'url',
  },
  {
    icon: <Icons.code />,
    text: 'Use Cases',
    url: '/use-cases',
    active: 'url',
  },
  {
    icon: <Icons.info />,
    text: 'Transparency',
    url: '/transparency',
    active: 'url',
  },
  {
    icon: <Icons.post />,
    text: 'Insights',
    url: '/blog',
    active: 'url',
  },
  {
    type: 'button',
    text: 'Get Started',
    url: '/contact',
    active: 'url',
    secondary: true,
  },
];

export const postsPerPage = 5;
