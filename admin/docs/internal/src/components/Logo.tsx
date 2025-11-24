export function Logo({ className, ...props }: React.ComponentPropsWithoutRef<'div'>) {
  return (
    <div className="flex items-center gap-1" {...props}>
      <img src="/assets/logo.svg" alt="sGHS" aria-hidden="true" className={className} />
      <span className="whitespace-nowrap text-2xl font-semibold text-zinc-600 dark:text-zinc-400">- Internal</span>
    </div>
  )
}
