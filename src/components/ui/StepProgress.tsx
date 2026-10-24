// The three bars and "Step N of 3" line at the top of the sign-up screens.
export function StepProgress({ step, label }: { step: 1 | 2 | 3; label: string }) {
  return (
    <div>
      <div className="flex gap-1.5">
        {[1, 2, 3].map((n) => (
          <span key={n} className={n <= step ? 'h-1 flex-1 rounded-full bg-brand' : 'h-1 flex-1 rounded-full bg-line'} />
        ))}
      </div>
      <div className="mt-2 text-xs font-semibold text-soft">
        Step {step} of 3 · {label}
      </div>
    </div>
  )
}