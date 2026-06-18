import type { ReactNode } from 'react'
import { Cat, PawPrint } from 'lucide-react'
import { cn } from '@/lib/utils'

interface EmptyStateProps {
  icon?: ReactNode
  title: string
  description?: string
  actionText?: string
  onAction?: () => void
  className?: string
}

export function EmptyState({
  icon,
  title,
  description,
  actionText,
  onAction,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center py-16 px-4 text-center',
        className
      )}
    >
      <div className="relative mb-6">
        <div className="absolute inset-0 -z-10 animate-pulse-soft rounded-full bg-gradient-to-br from-primary-100 to-accent-100 blur-2xl"></div>
        <div className="relative flex h-24 w-24 items-center justify-center rounded-3xl bg-gradient-to-br from-primary-50 via-white to-accent-50 shadow-card">
          {icon ? (
            <div className="text-primary-500">{icon}</div>
          ) : (
            <div className="relative">
              <Cat className="h-12 w-12 text-primary-500" strokeWidth={1.5} />
              <PawPrint className="absolute -right-2 -top-2 h-5 w-5 text-accent-500 animate-bounce" strokeWidth={1.5} />
            </div>
          )}
        </div>
      </div>

      <h3 className="mb-2 text-lg font-semibold text-stone-800">{title}</h3>
      {description && (
        <p className="mb-6 max-w-sm text-sm text-stone-500">{description}</p>
      )}

      {actionText && onAction && (
        <button
          onClick={onAction}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary-500 to-primary-600 px-5 py-2.5 text-sm font-medium text-white shadow-md shadow-primary-500/25 transition-all hover:shadow-lg hover:shadow-primary-500/30 active:scale-[0.98]"
        >
          {actionText}
        </button>
      )}
    </div>
  )
}
