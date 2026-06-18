import type { ReactNode } from 'react'
import { TrendingUp, TrendingDown } from 'lucide-react'
import { cn } from '@/lib/utils'

interface StatCardProps {
  title: string
  value: string | number
  change?: number
  icon: ReactNode
  gradient?: string
  className?: string
}

export function StatCard({
  title,
  value,
  change,
  icon,
  gradient = 'from-primary-500 to-primary-700',
  className,
}: StatCardProps) {
  const isPositive = (change ?? 0) >= 0

  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-2xl bg-white p-5 shadow-card transition-all duration-300 hover:shadow-hover',
        className
      )}
    >
      <div
        className={cn(
          'absolute -right-6 -top-6 h-24 w-24 rounded-full bg-gradient-to-br opacity-10 blur-2xl',
          gradient
        )}
      ></div>

      <div className="relative flex items-start justify-between">
        <div className="space-y-2">
          <p className="text-sm font-medium text-stone-500">{title}</p>
          <p className="text-3xl font-bold tracking-tight text-stone-800">
            {value}
          </p>
        </div>
        <div
          className={cn(
            'flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-lg',
            gradient
          )}
        >
          {icon}
        </div>
      </div>

      {change !== undefined && (
        <div className="relative mt-4 flex items-center gap-1.5">
          {isPositive ? (
            <TrendingUp className="h-4 w-4 text-emerald-500" />
          ) : (
            <TrendingDown className="h-4 w-4 text-red-500" />
          )}
          <span
            className={cn(
              'text-sm font-semibold',
              isPositive ? 'text-emerald-600' : 'text-red-600'
            )}
          >
            {isPositive ? '+' : ''}
            {change}%
          </span>
          <span className="text-sm text-stone-500">较上月</span>
        </div>
      )}
    </div>
  )
}
