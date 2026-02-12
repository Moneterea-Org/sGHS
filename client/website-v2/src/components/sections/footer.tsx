import { resolveLinkItems } from 'fumadocs-ui/layouts/shared';
import { baseOptions, linkItems, postsPerPage } from '@/app/layout.shared';
import { Icons } from '@/components/icons/icons';
import { InlineLink } from '@/components/inline-link';
import { socialLinks } from '@/lib/constants';
import { getSortedByDatePosts, getTags } from '@/lib/source';
import { cn } from '@/lib/utils';
import { ActiveLink } from '../active-link';
import { ThemeToggle } from '../theme-toggle';

export function Footer() {
  const links = resolveLinkItems({
    links: linkItems,
    githubUrl: baseOptions.githubUrl,
  });
  const navItems = links.filter((item) =>
    ['nav', 'all'].includes(item.on ?? 'all')
  );

  const posts = getSortedByDatePosts();
  const tags = getTags();

  return (
    <footer
      className={cn(
        'container mx-auto flex flex-col gap-4',
        'gap-16 px-8 py-16'
      )}
    >
      <div
        className={cn(
          'grid gap-8 text-muted-foreground text-sm sm:grid-cols-5'
        )}
      >
        <div className='flex flex-col gap-6'>
          <p className='font-medium text-foreground'>Pages</p>

          <ul className='flex flex-col gap-3'>
            <li>
              <ActiveLink href="/">Home</ActiveLink>
            </li>
            <li>
              <ActiveLink href="/why-sghs">Why sGHS</ActiveLink>
            </li>
            <li>
              <ActiveLink href="/use-cases">Use Cases</ActiveLink>
            </li>
            <li>
              <ActiveLink href="/transparency">Transparency</ActiveLink>
            </li>
            <li>
              <ActiveLink href="/blog">Insights</ActiveLink>
            </li>
          </ul>
        </div>

        <div className='flex flex-col gap-6'>
          <p className='font-medium text-foreground'>Insight</p>

          <ul className='flex flex-col gap-3'>
            {posts.slice(0, postsPerPage).map((post, i) => (
              <li key={post.url}>
                <ActiveLink href={post.url} key={i.toString()}>
                  {post.data.title}
                </ActiveLink>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-col gap-6">
          <p className="font-medium text-foreground">Socials</p>

          <ul className="flex flex-col gap-3">
            {socialLinks.map((social) => {
              const Icon = Icons[social.icon];
              return (
                <li key={social.href}>
                  <InlineLink
                    blank
                    className="inline-flex items-center gap-1.5 text-muted-foreground no-underline [&_svg]:size-4"
                    href={social.href}
                  >
                    {Icon ? <Icon /> : null}
                    {social.label}
                  </InlineLink>
                </li>
              );
            })}
          </ul>
        </div>

        <div className='flex flex-col gap-6'>
          <p className='font-medium text-foreground'>Support</p>

          <ul className='flex flex-col gap-3'>
            <li>
              <ActiveLink href="/contact">Contact</ActiveLink>
            </li>
            <li>
              <ActiveLink href={'/privacy'}>Privacy Policy</ActiveLink>
            </li>
            <li>
              <ActiveLink href={'/terms'}>Terms of Service</ActiveLink>
            </li>
            <li>
              <ActiveLink href="/faq">FAQ</ActiveLink>
            </li>
          </ul>
        </div>
      </div>
      <Copyright />
    </footer>
  );
}

function Copyright() {
  const year = new Date().getFullYear();
  return (
      <div className='grid items-center gap-4 sm:grid-cols-3'>
      <div className='w-min' />
      <div className='flex flex-col items-center gap-1 sm:justify-center'>
        <p className='whitespace-nowrap text-muted-foreground text-center text-sm'>
          © {year} sGHS. Built by Moneterea. All rights reserved.
        </p>
      </div>
      <div className='flex items-center sm:justify-end'>
        <ThemeToggle mode='light-dark' />
      </div>
    </div>
  );
}
