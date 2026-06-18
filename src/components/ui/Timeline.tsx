import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import type { StatusType } from './StatusBadge'
import { StatusBadge } from './StatusBadge'

const statusTextMap: Record<StatusType, string> = {
  success: '成功',
  warning: '待处理',
  danger: '紧急',
  info: '进行中',
  neutral: '普通',
  accent: '重要',
}

interface TimelineItem {
  date: string
  title: string
  description?: string
  status?: StatusType
  statusText?: string
  icon?: ReactNode
}

interface TimelineProps {
  items: TimelineItem[]
  className?: string
}

export function Timeline({ items, className }: TimelineProps) {
  return (
    <div className={cn('relative', className)}>
      <div className="absolute left-[1.125rem] top-2 h-[calc(100%-1rem)] w-px bg-gradient-to-b from-primary-200 via-primary-100 to-transparent"></div>

      <ul className="space-y-5">
        {items.map((item, index) => (
          <li key={index} className="relative flex gap-4">
            <div className="relative z-10 flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-white shadow-md ring-2 ring-primary-100">
              {item.icon ? (
                <span className="text-primary-600">{item.icon}</span>
              ) : (
                <span className="h-2.5 w-2.5 rounded-full bg-gradient-to-br from-primary-400 to-primary-600"></span>
              )}
            </div>

            <div className="flex-1 pb-2">
              <div className="flex flex-wrap items-center gap-2">
                <h4 className="text-sm font-semibold text-stone-800">
                  {item.title}
                </h4>
                {item.status && (
                  <StatusBadge
                    status={item.statusText || statusTextMap[item.status]}
                    type={item.status}
                  />
                )}
              </div>
              {item.description && (
                <p className="mt-1 text-sm text-stone-500">{item.description}</p>
              )}
              <p className="mt-1.5 text-xs font-medium text-stone-400">
                {item.date}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
