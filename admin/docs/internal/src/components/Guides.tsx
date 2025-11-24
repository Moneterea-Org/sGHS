import { Button } from '@/components/Button'
import { Heading } from '@/components/Heading'

const guides = [
  {
    href: '/authentication',
    name: 'Authentication & Authorization',
    description: 'Learn how to authenticate your API requests and manage permissions for sGHS operations.',
  },
  {
    href: '/minting-burning',
    name: 'Minting & Burning Operations',
    description: 'Understand how to mint and burn sGHS tokens with proper reserve verification and compliance checks.',
  },
  {
    href: '/reserve-management',
    name: 'Reserve Management',
    description:
      'Monitor and manage Ghana cedi reserves, verify 1:1 backing, and generate reserve attestation reports.',
  },
  {
    href: '/compliance-aml',
    name: 'Compliance & AML/KYC',
    description:
      'Implement KYC verification, AML screening, transaction monitoring, and compliance reporting workflows.',
  },
]

export function Guides() {
  return (
    <div className="my-16 xl:max-w-none">
      <Heading level={2} id="guides">
        Guides
      </Heading>
      <div className="not-prose mt-4 grid grid-cols-1 gap-8 border-t border-zinc-900/5 pt-10 sm:grid-cols-2 xl:grid-cols-4 dark:border-white/5">
        {guides.map((guide) => (
          <div key={guide.href}>
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">
              {guide.name}
            </h3>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
              {guide.description}
            </p>
            <p className="mt-4">
              <Button href={guide.href} variant="text" arrow="right">
                Read more
              </Button>
            </p>
          </div>
        ))}
      </div>
    </div>
  )
}
