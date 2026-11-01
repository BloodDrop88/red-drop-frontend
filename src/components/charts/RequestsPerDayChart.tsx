import { cn } from '../../lib/format'

export interface DayCount {
  date: string
  requests: number
}

const dayName = (date: string) => new Date(`${date}T00:00:00`).toLocaleDateString(undefined, { weekday: 'short' })
const fullDate = (date: string) =>
  new Date(`${date}T00:00:00`).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })
const unit = (count: number) => `${count} request${count === 1 ? '' : 's'}`

// One series over seven days, so bars with no legend: the title names it. Thin marks with a rounded data end,
// only the peak is labelled, and hovering or focusing a day shows its count. Screen readers get a table.
export function RequestsPerDayChart({ days }: { days: DayCount[] }) {
  const peak = Math.max(...days.map((d) => d.requests), 0)
  const total = days.reduce((sum, d) => sum + d.requests, 0)

  return (
    <figure className="m-0 rounded-2xl border border-line bg-surface p-4">
      <figcaption className="flex items-baseline justify-between gap-3">
        <span className="text-[15px] font-semibold">Requests, last 7 days</span>
        <span className="text-xs text-soft">{total} in 7 days</span>
      </figcaption>

      <div className="mt-3 flex h-36 items-stretch gap-0.5 border-b border-line" aria-hidden="true">
        {days.map((day, index) => {
          const isPeak = peak > 0 && day.requests === peak
          return (
            <div
              key={day.date}
              tabIndex={0}
              className="group relative flex flex-1 flex-col items-center justify-end rounded-t-md outline-offset-2 hover:bg-neutral-tint/60 focus-visible:bg-neutral-tint/60"
            >
              <span
                className={cn(
                  'pointer-events-none absolute top-0 z-10 hidden rounded-lg bg-ink px-2 py-1 text-[11px] font-medium whitespace-nowrap text-white group-hover:block group-focus-visible:block',
                  // The days at the edges open inward, so the tooltip stays on a phone's screen.
                  index < 2 ? 'left-0' : index > 4 ? 'right-0' : 'left-1/2 -translate-x-1/2',
                )}
              >
                {fullDate(day.date)}: {unit(day.requests)}
              </span>
              {isPeak && <span className="mb-1 font-display text-xs font-semibold">{day.requests}</span>}
              <span
                className={cn('w-full max-w-7 rounded-t-[4px]', day.requests > 0 ? 'bg-brand' : 'bg-line')}
                // A day with none keeps a sliver, so it reads as zero and not as missing.
                style={{ height: day.requests > 0 ? `${(day.requests / peak) * 80}%` : '2px' }}
              />
            </div>
          )
        })}
      </div>

      <div className="mt-1.5 flex gap-0.5" aria-hidden="true">
        {days.map((day) => (
          <span key={day.date} className="flex-1 text-center text-[11px] text-soft">
            {dayName(day.date)}
          </span>
        ))}
      </div>

      {/* A table ignores the 1px width that hides it, so the wrapper does the hiding. */}
      <div className="sr-only">
        <table>
          <caption>Requests posted on each of the last seven days</caption>
          <thead>
            <tr>
              <th scope="col">Day</th>
              <th scope="col">Requests</th>
            </tr>
          </thead>
          <tbody>
            {days.map((day) => (
              <tr key={day.date}>
                <td>{fullDate(day.date)}</td>
                <td>{day.requests}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  )
}
