import { Outlet } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import { TopBar } from './TopBar'
import { useLocation } from 'react-router-dom'

const routeTitles: Record<string, string> = {
  '/': '数据仪表盘',
  '/colonies': '群落管理',
  '/cats': '猫只档案',
  '/tnr': 'TNR记录',
  '/health': '健康监测',
  '/resources/hospitals': '合作医院',
  '/resources/supplies': '物资管理',
  '/statistics': '统计分析',
}

export function Layout() {
  const location = useLocation()
  const currentTitle = routeTitles[location.pathname] || '猫咪救助管理系统'

  return (
    <div className="flex h-screen w-full overflow-hidden bg-stone-50">
      <Sidebar />
      <div className="flex flex-1 flex-col overflow-hidden">
        <TopBar title={currentTitle} />
        <main className="flex-1 overflow-y-auto p-6">
          <div className="mx-auto max-w-7xl animate-fade-in">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
