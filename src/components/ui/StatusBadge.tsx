import { cn } from '@/lib/utils'

export type StatusType = 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'accent'

export interface StatusBadgeProps {
  status: string
  type?: StatusType
  className?: string
}

const typeStyles: Record<StatusType, string> = {
  success: 'bg-emerald-50 text-emerald-700 [&_span]:bg-emerald-500',
  warning: 'bg-amber-50 text-amber-700 [&_span]:bg-amber-500',
  danger: 'bg-red-50 text-red-700 [&_span]:bg-red-500',
  info: 'bg-blue-50 text-blue-700 [&_span]:bg-blue-500',
  neutral: 'bg-stone-100 text-stone-700 [&_span]:bg-stone-500',
  accent: 'bg-accent-50 text-accent-700 [&_span]:bg-accent-500',
}

export function StatusBadge({ status, type = 'neutral', className }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium',
        typeStyles[type],
        className
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full"></span>
      {status}
    </span>
  )
}
