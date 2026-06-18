import { cn } from '@/lib/utils'

interface ProgressBarProps {
  value: number
  color?: string
  showLabel?: boolean
  label?: string
  className?: string
}

export function ProgressBar({
  value,
  color = 'from-primary-500 to-primary-600',
  showLabel = false,
  label,
  className,
}: ProgressBarProps) {
  const safeValue = Math.min(100, Math.max(0, value))

  return (
    <div className={cn('w-full', className)}>
      {(showLabel || label) && (
        <div className="mb-2 flex items-center justify-between">
          <span className="text-sm font-medium text-stone-700">
            {label || '进度'}
          </span>
          <span className="text-sm font-semibold text-stone-800">
            {safeValue}%
          </span>
        </div>
      )}
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-stone-100">
        <div
          className={cn(
            'h-full rounded-full bg-gradient-to-r transition-all duration-700 ease-out',
            color
          )}
          style={{ width: `${safeValue}%` }}
        ></div>
      </div>
    </div>
  )
}
