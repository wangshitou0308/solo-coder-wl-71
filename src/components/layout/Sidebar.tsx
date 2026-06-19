import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  MapPin,
  Cat,
  Scissors,
  Heart,
  Building2,
  Package,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  User,
  CalendarCheck2,
  ListTodo,
} from 'lucide-react'
import { cn } from '@/lib/utils'

const navItems = [
  { to: '/', label: '数据仪表盘', icon: LayoutDashboard },
  { to: '/colonies', label: '群落管理', icon: MapPin },
  { to: '/cats', label: '猫只档案', icon: Cat },
  { to: '/tnr', label: 'TNR记录', icon: Scissors },
  { to: '/tnr-plans', label: 'TNR计划', icon: CalendarCheck2 },
  { to: '/health', label: '健康监测', icon: Heart },
  { to: '/tasks', label: '任务中心', icon: ListTodo },
  { to: '/resources/hospitals', label: '合作医院', icon: Building2 },
  { to: '/resources/supplies', label: '物资管理', icon: Package },
  { to: '/statistics', label: '统计分析', icon: BarChart3 },
]

export function Sidebar() {
  const [collapsed, setCollapsed] = useState(false)

  return (
    <aside
      className={cn(
        'relative flex h-screen flex-col border-r border-stone-200 bg-white transition-all duration-300 ease-in-out',
        collapsed ? 'w-20' : 'w-64'
      )}
    >
      <div className="flex h-16 items-center justify-between border-b border-stone-200 px-4">
        {!collapsed && (
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary-500 to-primary-700 text-white">
              <Cat className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold text-primary-700">猫咪救助</span>
          </div>
        )}
        {collapsed && (
          <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary-500 to-primary-700 text-white">
            <Cat className="h-5 w-5" />
          </div>
        )}
      </div>

      <button
        onClick={() => setCollapsed(!collapsed)}
        className="absolute -right-3 top-20 z-10 flex h-6 w-6 items-center justify-center rounded-full border border-stone-200 bg-white text-stone-500 shadow-sm transition-colors hover:bg-stone-50 hover:text-primary-600"
      >
        {collapsed ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronLeft className="h-3.5 w-3.5" />}
      </button>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) =>
              cn(
                'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200',
                isActive
                  ? 'bg-gradient-to-r from-primary-500 to-primary-600 text-white shadow-md shadow-primary-500/25'
                  : 'text-stone-600 hover:bg-primary-50 hover:text-primary-700',
                collapsed && 'justify-center'
              )
            }
          >
            <item.icon
              className={cn(
                'h-5 w-5 flex-shrink-0 transition-transform duration-200',
                collapsed && 'group-hover:scale-110'
              )}
            />
            {!collapsed && <span className="truncate">{item.label}</span>}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-stone-200 p-4">
        <div
          className={cn(
            'flex items-center gap-3 rounded-xl p-3 transition-colors hover:bg-stone-50',
            collapsed && 'justify-center'
          )}
        >
          <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-accent-400 to-accent-600 text-white">
            <User className="h-5 w-5" />
          </div>
          {!collapsed && (
            <div className="flex flex-col overflow-hidden">
              <span className="truncate text-sm font-semibold text-stone-800">管理员</span>
              <span className="truncate text-xs text-stone-500">admin@catrescue.org</span>
            </div>
          )}
        </div>
      </div>
    </aside>
  )
}
