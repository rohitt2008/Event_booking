/** Sign-in and sign-up share this ticket-shaped card. */
export default function AuthLayout({ title, intro, children, footer }) {
  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="grid w-full max-w-3xl overflow-visible rounded-3xl bg-white ring-1 ring-line md:grid-cols-[1fr_15rem]">
        <section className="p-7 sm:p-10">
          <p className="font-display text-xl font-extrabold [font-stretch:75%]">Stubs</p>
          <h1 className="mt-6 text-4xl font-extrabold leading-[1.05] [font-stretch:85%]">{title}</h1>
          <p className="mt-2 max-w-sm text-ink-soft">{intro}</p>
          <div className="mt-8">{children}</div>
          <p className="mt-6 text-sm text-ink-soft">{footer}</p>
        </section>
        <aside
          className="ticket-seam hidden flex-col justify-between rounded-r-3xl bg-ink p-7 text-white md:flex"
          aria-hidden="true"
        >
          <div className="flex gap-1.5">
            <span className="size-3 rounded-full bg-concert" />
            <span className="size-3 rounded-full bg-conference" />
            <span className="size-3 rounded-full bg-sports" />
            <span className="size-3 rounded-full bg-theatre" />
            <span className="size-3 rounded-full bg-comedy" />
          </div>
          <p className="font-display text-6xl leading-[0.9] font-extrabold [font-stretch:75%]">
            Admit
            <br />
            one
          </p>
          <p className="text-sm text-white/70">Concerts, conferences, matches and shows, one seat at a time.</p>
        </aside>
      </div>
    </main>
  )
}
