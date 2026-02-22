import Image from 'next/image'

import { Button } from '@/components/Button'
import { Heading } from '@/components/Heading'
import logoGo from '@/images/logos/go.svg'
import logoNode from '@/images/logos/node.svg'
import logoPhp from '@/images/logos/php.svg'
import logoPython from '@/images/logos/python.svg'

const libraries = [
  {
    href: '#',
    name: 'Node.js',
    description:
      'Full-featured TypeScript/JavaScript SDK for Node.js with automatic cookie-based authentication, type-safe API calls, and comprehensive error handling.',
    logo: logoNode,
    status: 'coming-soon',
  },
  {
    href: '#',
    name: 'Python',
    description:
      'Python SDK with full type hints, async support, and seamless integration with the sGHS Internal API for Python-based applications.',
    logo: logoPython,
    status: 'coming-soon',
  },
  {
    href: '#',
    name: 'Go',
    description:
      'High-performance Go SDK with strong typing, goroutine support, and efficient HTTP client for backend systems. Coming soon.',
    logo: logoGo,
    status: 'coming-soon',
  },
  {
    href: '#',
    name: 'PHP',
    description:
      'PHP SDK for web applications with PSR-compliant HTTP client and PHP 8+ type system support. Coming soon.',
    logo: logoPhp,
    status: 'coming-soon',
  },
]

export function Libraries() {
  return (
    <div className="my-16 xl:max-w-none">
      <Heading level={2} id="official-libraries">
        Official libraries
      </Heading>
      <div className="not-prose mt-4 grid grid-cols-1 gap-x-6 gap-y-10 border-t border-zinc-900/5 pt-10 sm:grid-cols-2 xl:max-w-none xl:grid-cols-3 dark:border-white/5">
        {libraries.map((library) => (
          <div key={library.name} className="flex flex-row-reverse gap-6">
            <div className="flex-auto">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">
                  {library.name}
                </h3>
                {library.status === 'coming-soon' && (
                  <span className="inline-flex items-center rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-medium text-zinc-800 dark:bg-zinc-800 dark:text-zinc-300">
                    Coming Soon
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                {library.description}
              </p>
              <p className="mt-4">
                {library.status === 'available' ? (
                  <Button href={library.href} variant="text" arrow="right">
                    Read more
                  </Button>
                ) : (
                  <span className="text-sm font-medium text-zinc-400 dark:text-zinc-500">
                    Coming soon
                  </span>
                )}
              </p>
            </div>
            <Image
              src={library.logo}
              alt=""
              className="h-12 w-12"
              unoptimized
            />
          </div>
        ))}
      </div>
    </div>
  )
}
