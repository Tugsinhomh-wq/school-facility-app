/** Shown instantly while a page's data loads, so a click never looks frozen. */
export default function Loading() {
  return (
    <div role="status" aria-label="กำลังโหลด" className="animate-pulse space-y-6">
      <div className="flex flex-col gap-3 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <div className="h-8 w-64 rounded-lg bg-muted" />
          <div className="h-4 w-48 rounded bg-muted" />
        </div>
        <div className="flex gap-2">
          <div className="h-11 w-24 rounded-lg bg-muted" />
          <div className="h-11 w-24 rounded-lg bg-muted" />
        </div>
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <div className="h-80 rounded-2xl bg-muted" />
        <div className="h-72 rounded-2xl bg-muted" />
      </div>
    </div>
  );
}
