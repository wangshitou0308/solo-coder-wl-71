import { Bell, Search, User } from 'lucide-react'

interface TopBarProps {
  title: string
}

export function TopBar({ title }: TopBarProps) {
  return (
    <header className="flex h-16 items-center justify-between border-b border-stone-200 bg-white/80 px-6 backdrop-blur-sm">
      <div className="flex items-center gap-3">
        <h1 className="text-xl font-bold text-stone-800">{title}</h1>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            placeholder="搜索..."
            className="h-10 w-64 rounded-xl border border-stone-200 bg-stone-50 pl-10 pr-4 text-sm text-stone-700 placeholder:text-stone-400 transition-all focus:border-primary-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-500/20"
          />
        </div>

        <button className="relative flex h-10 w-10 items-center justify-center rounded-xl text-stone-500 transition-all hover:bg-stone-100 hover:text-primary-600">
          <Bell className="h-5 w-5" />
          <span className="absolute right-2.5 top-2.5 flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent-500 opacity-75"></span>
            <span className="relative inline-flex h-2 w-2 rounded-full bg-accent-500"></span>
          </span>
        </button>

        <div className="flex items-center gap-3 rounded-xl p-1.5 pr-3 transition-colors hover:bg-stone-50">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-accent-400 to-accent-600 text-white shadow-sm">
            <User className="h-4.5 w-4.5" />
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-semibold text-stone-800">管理员</span>
          </div>
        </div>
      </div>
    </header>
  )
}
