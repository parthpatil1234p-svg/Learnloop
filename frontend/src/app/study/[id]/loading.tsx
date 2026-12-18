export default function StudyWorkspaceLoading() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading study notebook"
      className="flex h-[100dvh] flex-col overflow-hidden bg-canvas text-ink"
    >
      <header className="flex h-12 shrink-0 items-center justify-between border-b border-line bg-card px-3">
        <div className="flex items-center gap-2.5">
          <div className="ll-skeleton h-7 w-7 rounded-[6px]" />
          <div className="ll-skeleton h-4 w-44 rounded-[4px]" />
          <div className="ll-skeleton hidden h-7 w-56 rounded-[6px] lg:block" />
        </div>
        <div className="flex items-center gap-2">
          <div className="ll-skeleton hidden h-7 w-28 rounded-[6px] lg:block" />
          <div className="ll-skeleton h-7 w-20 rounded-[6px]" />
        </div>
      </header>

      <div className="flex min-h-0 flex-1 overflow-hidden">
        <aside className="hidden w-[280px] shrink-0 border-r border-line bg-rail p-4 xl:block">
          <div className="ll-skeleton mb-4 h-4 w-24 rounded-[4px]" />
          <div className="space-y-3">
            <div className="ll-skeleton h-14 w-full rounded-[8px]" />
            <div className="ll-skeleton h-14 w-full rounded-[8px]" />
            <div className="ll-skeleton h-14 w-full rounded-[8px]" />
          </div>
        </aside>

        <main className="min-w-0 flex-1 overflow-hidden px-4 py-6 lg:px-6 lg:py-8">
          <div className="mx-auto max-w-[72ch] space-y-5">
            <div className="ll-skeleton h-3 w-32 rounded-[4px]" />
            <div className="ll-skeleton h-9 w-3/4 rounded-[6px]" />
            <div className="space-y-2.5 pt-2">
              <div className="ll-skeleton h-3 w-full rounded-[4px]" />
              <div className="ll-skeleton h-3 w-[96%] rounded-[4px]" />
              <div className="ll-skeleton h-3 w-[88%] rounded-[4px]" />
              <div className="ll-skeleton h-3 w-[92%] rounded-[4px]" />
              <div className="ll-skeleton h-3 w-[70%] rounded-[4px]" />
            </div>
            <div className="space-y-2.5 pt-4">
              <div className="ll-skeleton h-5 w-1/2 rounded-[4px]" />
              <div className="ll-skeleton h-3 w-full rounded-[4px]" />
              <div className="ll-skeleton h-3 w-[92%] rounded-[4px]" />
              <div className="ll-skeleton h-3 w-[70%] rounded-[4px]" />
            </div>
          </div>
        </main>

        <aside className="hidden w-[340px] shrink-0 border-l border-line bg-card p-4 lg:block xl:w-[400px]">
          <div className="ll-skeleton mb-4 h-5 w-28 rounded-[4px]" />
          <div className="space-y-2.5">
            <div className="ll-skeleton h-10 w-full rounded-[6px]" />
            <div className="ll-skeleton h-10 w-full rounded-[6px]" />
            <div className="ll-skeleton h-10 w-5/6 rounded-[6px]" />
          </div>
        </aside>
      </div>
    </div>
  );
}
