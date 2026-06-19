import { useMemo, useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Cat,
  Scissors,
  CalendarCheck,
  MapPin,
  PawPrint,
  ChevronRight,
  AlertTriangle,
  Baby,
  Stethoscope,
  ClipboardList,
  Package,
  TrendingUp,
  BarChart as BarChartIcon,
  LineChart as LineChartIcon,
  PieChart as PieChartIcon,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Cell,
  ResponsiveContainer,
} from 'recharts';
import { format, subMonths, startOfMonth, endOfMonth, isWithinInterval, parseISO } from 'date-fns';
import { useAppStore } from '@/store';
import {
  calculateOverallSterilizationRate,
  getColonyStats,
  isHealthAbnormal,
  isFocusColony,
  isObservationDue,
  isLoanOverdue,
  formatDate,
  round,
} from '@/utils/helpers';
import { StatCard } from '@/components/ui/StatCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { DataTable } from '@/components/ui/DataTable';
import { EmptyState } from '@/components/ui/EmptyState';
import { cn } from '@/lib/utils';

const PIE_COLORS = ['#2D5A3D', '#5E9077', '#8DB59E', '#FF8833', '#FFA566', '#FFC799'];

const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 6) return '夜深了，记得休息哦';
  if (hour < 9) return '早上好，新的一天开始啦';
  if (hour < 12) return '上午好，今天也要加油喵';
  if (hour < 14) return '中午好，记得吃午饭';
  if (hour < 18) return '下午好，来看看猫咪们吧';
  if (hour < 22) return '晚上好，辛苦啦今天';
  return '夜深了，早点休息吧';
};

export default function Dashboard() {
  const {
    users,
    colonies,
    cats,
    tnrRecords,
    healthRecords,
    observationPlans,
    supplyLoans,
    supplyItems,
    currentUserId,
  } = useAppStore();

  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setMounted(true), 50);
    return () => clearTimeout(timer);
  }, []);

  const currentUser = useMemo(
    () => users.find((u) => u.id === currentUserId) || users[0],
    [users, currentUserId]
  );

  const today = new Date();

  const totalCats = cats.length;
  const overallSterilizationRate = round(calculateOverallSterilizationRate(cats), 1);
  const activeColonies = colonies.filter((c) => {
    const colonyCats = cats.filter((cat) => cat.colony_id === c.id);
    return colonyCats.length > 0;
  }).length;

  const thisMonthStart = startOfMonth(today);
  const thisMonthEnd = endOfMonth(today);
  const thisMonthTnr = tnrRecords.filter((r) => {
    const d = parseISO(r.trap_date);
    return isWithinInterval(d, { start: thisMonthStart, end: thisMonthEnd });
  }).length;

  const lastMonthStart = startOfMonth(subMonths(today, 1));
  const lastMonthEnd = endOfMonth(subMonths(today, 1));
  const lastMonthTnr = tnrRecords.filter((r) => {
    const d = parseISO(r.trap_date);
    return isWithinInterval(d, { start: lastMonthStart, end: lastMonthEnd });
  }).length;

  const tnrMoMChange = lastMonthTnr === 0 ? 100 : round(((thisMonthTnr - lastMonthTnr) / lastMonthTnr) * 100, 1);

  const lastMonthTotalCats = totalCats - cats.filter((c) => {
    const d = parseISO(c.first_seen);
    return isWithinInterval(d, { start: thisMonthStart, end: thisMonthEnd });
  }).length;
  const catMoMChange = lastMonthTotalCats === 0 ? 0 : round(((totalCats - lastMonthTotalCats) / lastMonthTotalCats) * 100, 1);

  const focusColonies = useMemo(() => {
    return colonies
      .map((colony) => {
        const focus = isFocusColony(colony.id, cats, healthRecords);
        const stats = getColonyStats(colony.id, cats, healthRecords);
        const manager = users.find((u) => u.id === colony.manager_id);
        return {
          ...colony,
          is_focus_flag: colony.is_focus || focus.is_focus,
          focusReasons: focus.reasons,
          stats,
          manager,
        };
      })
      .filter((c) => c.is_focus_flag)
      .slice(0, 4);
  }, [colonies, cats, healthRecords, users]);

  const recoveryCats = useMemo(
    () =>
      tnrRecords
        .filter((r) => r.status === '恢复中')
        .map((r) => {
          const cat = cats.find((c) => c.id === r.cat_id);
          const colony = colonies.find((c) => c.id === r.colony_id);
          const trapper = users.find((u) => u.id === r.trapper_id);
          return { ...r, cat, colony, trapper };
        }),
    [tnrRecords, cats, colonies, users]
  );

  const healthAbnormalList = useMemo(
    () =>
      healthRecords
        .filter((h) => isHealthAbnormal(h) && !h.is_resolved)
        .map((h) => {
          const cat = cats.find((c) => c.id === h.cat_id);
          const observer = users.find((u) => u.id === h.observer_id);
          return { ...h, cat, observer };
        })
        .slice(0, 4),
    [healthRecords, cats, users]
  );

  const observationDueList = useMemo(
    () =>
      observationPlans
        .filter((p) => p.is_active && isObservationDue(p.next_due_date))
        .map((p) => {
          const colony = colonies.find((c) => c.id === p.colony_id);
          const observer = users.find((u) => u.id === p.observer_id);
          return { ...p, colony, observer };
        })
        .slice(0, 4),
    [observationPlans, colonies, users]
  );

  const loanOverdueList = useMemo(
    () =>
      supplyLoans
        .filter((l) => isLoanOverdue(l.expected_return_date, l.actual_return_date))
        .map((l) => {
          const item = supplyItems.find((s) => s.id === l.supply_item_id);
          const borrower = users.find((u) => u.id === l.borrower_id);
          return { ...l, item, borrower };
        })
        .slice(0, 4),
    [supplyLoans, supplyItems, users]
  );

  const tnrTrendData = useMemo(() => {
    const data = [];
    for (let i = 5; i >= 0; i--) {
      const month = subMonths(today, i);
      const mStart = startOfMonth(month);
      const mEnd = endOfMonth(month);
      const count = tnrRecords.filter((r) => {
        const d = parseISO(r.trap_date);
        return isWithinInterval(d, { start: mStart, end: mEnd });
      }).length;
      data.push({
        name: format(month, 'MM月'),
        数量: count,
      });
    }
    return data;
  }, [tnrRecords, today]);

  const sterilizationTrendData = useMemo(() => {
    const data = [];
    for (let i = 5; i >= 0; i--) {
      const month = subMonths(today, i);
      const mEnd = endOfMonth(month);
      const catsBefore = cats.filter((c) => {
        const d = parseISO(c.first_seen);
        return d <= mEnd;
      });
      const neuteredBefore = catsBefore.filter((c) => c.is_neutered || (() => {
        const tnrs = tnrRecords.filter(
          (r) => r.cat_id === c.id && r.status === '已放归' && r.release_date
        );
        return tnrs.some((r) => parseISO(r.release_date!) <= mEnd);
      })());
      const rate = catsBefore.length === 0 ? 0 : round((neuteredBefore.length / catsBefore.length) * 100, 1);
      data.push({
        name: format(month, 'MM月'),
        绝育率: rate,
      });
    }
    return data;
  }, [cats, tnrRecords, today]);

  const healthPieData = useMemo(() => {
    const statusMap = new Map<string, number>();
    cats.forEach((c) => {
      statusMap.set(c.status, (statusMap.get(c.status) || 0) + 1);
    });
    return Array.from(statusMap.entries()).map(([name, value]) => ({ name, value }));
  }, [cats]);

  return (
    <div className={cn(
      'min-h-screen p-4 sm:p-6 lg:p-8 transition-opacity duration-500',
      mounted ? 'opacity-100' : 'opacity-0'
    )}
      style={{
        backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23D4C29A' fill-opacity='0.08'%3E%3Cpath d='M30 30c0-3.314-2.686-6-6-6s-6 2.686-6 6 2.686 6 6 6 6-2.686 6-6zm12 0c0-3.314-2.686-6-6-6s-6 2.686-6 6 2.686 6 6 6 6-2.686 6-6zM18 18c0-3.314-2.686-6-6-6s-6 2.686-6 6 2.686 6 6 6 6-2.686 6-6zm36 0c0-3.314-2.686-6-6-6s-6 2.686-6 6 2.686 6 6 6 6-2.686 6-6zM18 42c0-3.314-2.686-6-6-6s-6 2.686-6 6 2.686 6 6 6 6-2.686 6-6zm36 0c0-3.314-2.686-6-6-6s-6 2.686-6 6 2.686 6 6 6 6-2.686 6-6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
        backgroundColor: '#FDFBF7',
      }}
    >
      <div className="mx-auto max-w-7xl space-y-6">
        <div
          className={cn(
            'transition-all duration-500 transform',
            mounted ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
          )}
          style={{ transitionDelay: '100ms' }}
        >
          <div className="flex flex-col gap-3 rounded-2xl bg-white/80 backdrop-blur-sm p-6 shadow-card border border-warm-200/50 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div className="relative">
                <div className="absolute inset-0 -z-10 animate-pulse-soft rounded-full bg-gradient-to-br from-accent-200 to-primary-200 blur-xl"></div>
                <img
                  src={currentUser?.avatar}
                  alt={currentUser?.name}
                  className="h-16 w-16 rounded-2xl object-cover shadow-md ring-2 ring-white"
                />
                <div className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-primary-500 to-primary-600 text-white shadow-md">
                  <PawPrint className="h-4 w-4" />
                </div>
              </div>
              <div>
                <p className="text-sm text-stone-500">{formatDate(today.toISOString())}</p>
                <h1 className="text-2xl font-bold text-stone-800 mt-0.5">
                  {getGreeting()}，{currentUser?.name} 🐾
                </h1>
                <p className="text-sm text-stone-500 mt-1">
                  今天有 <span className="font-semibold text-primary-600">{healthAbnormalList.length}</span> 条健康异常需要关注，
                  <span className="font-semibold text-accent-600"> {observationDueList.length}</span> 个观察计划到期
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary-50 to-accent-50 px-4 py-3 border border-primary-100/50">
              <TrendingUp className="h-5 w-5 text-primary-500" />
              <div>
                <p className="text-xs text-stone-500">本月TNR完成</p>
                <p className="text-lg font-bold text-stone-800">{thisMonthTnr} 只</p>
              </div>
            </div>
          </div>
        </div>

        <div
          className={cn(
            'grid gap-4 transition-all duration-500 transform',
            'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4',
            mounted ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
          )}
          style={{ transitionDelay: '200ms' }}
        >
          <StatCard
            title="猫只总数"
            value={totalCats}
            change={catMoMChange}
            icon={<Cat className="h-6 w-6" />}
            gradient="from-primary-500 to-primary-700"
          />
          <StatCard
            title="整体绝育率"
            value={`${overallSterilizationRate}%`}
            icon={<Scissors className="h-6 w-6" />}
            gradient="from-accent-500 to-primary-600"
          />
          <StatCard
            title="本月TNR数量"
            value={thisMonthTnr}
            change={tnrMoMChange}
            icon={<CalendarCheck className="h-6 w-6" />}
            gradient="from-primary-700 to-primary-900"
          />
          <StatCard
            title="活跃群落数"
            value={activeColonies}
            icon={<MapPin className="h-6 w-6" />}
            gradient="from-primary-400 to-primary-600"
          />
        </div>

        <div
          className={cn(
            'grid gap-6 transition-all duration-500 transform',
            'lg:grid-cols-3',
            mounted ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
          )}
          style={{ transitionDelay: '300ms' }}
        >
          <div className="lg:col-span-2 rounded-2xl bg-white p-6 shadow-card border border-warm-200/50">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary-500 to-primary-600 text-white">
                  <AlertTriangle className="h-4.5 w-4.5" />
                </div>
                <h2 className="text-lg font-bold text-stone-800">重点关注群落</h2>
              </div>
              <Link
                to="/colonies?focus=yes"
                className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-sm font-medium text-primary-600 hover:bg-primary-50 transition-colors"
              >
                查看全部
                <ChevronRight className="h-4 w-4" />
              </Link>
            </div>

            {focusColonies.length === 0 ? (
              <EmptyState
                title="暂无重点关注群落"
                description="所有群落状态良好，继续保持！"
                className="py-8"
              />
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {focusColonies.map((colony, idx) => (
                  <div
                    key={colony.id}
                    className="group relative overflow-hidden rounded-xl border border-stone-100 bg-gradient-to-br from-white to-warm-50/50 p-4 transition-all duration-300 hover:shadow-hover hover:border-primary-200"
                    style={{ animationDelay: `${idx * 50}ms` }}
                  >
                    <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-gradient-to-br from-primary-100/30 to-accent-100/30 blur-xl group-hover:scale-110 transition-transform"></div>

                    <div className="relative space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="font-bold text-stone-800 truncate">{colony.name}</h3>
                          <p className="flex items-center gap-1 text-xs text-stone-500 mt-0.5">
                            <MapPin className="h-3 w-3 flex-shrink-0" />
                            <span className="truncate">{colony.location}</span>
                          </p>
                        </div>
                        {colony.manager && (
                          <img
                            src={colony.manager.avatar}
                            alt={colony.manager.name}
                            className="h-8 w-8 rounded-lg object-cover ring-2 ring-white shadow-sm flex-shrink-0"
                          />
                        )}
                      </div>

                      <div>
                        <ProgressBar
                          value={colony.stats.sterilizationRate}
                          color={
                            colony.stats.sterilizationRate < 50
                              ? 'from-red-400 to-red-500'
                              : 'from-primary-500 to-primary-600'
                          }
                          showLabel
                          label="绝育率"
                        />
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {colony.stats.kittenCount > 0 && (
                          <div className="inline-flex items-center gap-1 rounded-full bg-accent-50 px-3 py-1 text-xs font-medium text-accent-700">
                            <span className="h-1.5 w-1.5 rounded-full bg-accent-500"></span>
                            <Baby className="h-3 w-3" />
                            幼猫 {colony.stats.kittenCount}只
                          </div>
                        )}
                        {colony.stats.abnormalCount > 0 && (
                          <div className="inline-flex items-center gap-1 rounded-full bg-red-50 px-3 py-1 text-xs font-medium text-red-700">
                            <span className="h-1.5 w-1.5 rounded-full bg-red-500"></span>
                            <Stethoscope className="h-3 w-3" />
                            异常 {colony.stats.abnormalCount}条
                          </div>
                        )}
                        <StatusBadge
                          status={`${colony.stats.totalCats}只猫`}
                          type="info"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-4">
            <div className="rounded-2xl bg-white p-5 shadow-card border border-warm-200/50">
              <div className="flex items-center gap-2 mb-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-amber-400 to-amber-500 text-white">
                  <PawPrint className="h-4 w-4" />
                </div>
                <h3 className="font-bold text-stone-800">待放归猫只</h3>
                <span className="ml-auto inline-flex items-center justify-center rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-700">
                  {recoveryCats.length}
                </span>
              </div>
              {recoveryCats.length === 0 ? (
                <p className="text-center py-4 text-sm text-stone-400">暂无恢复中的猫咪</p>
              ) : (
                <div className="space-y-2">
                  {recoveryCats.slice(0, 3).map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center gap-3 rounded-xl bg-amber-50/50 p-2.5 border border-amber-100/50"
                    >
                      <img
                        src={item.cat?.photo_url}
                        alt={item.cat?.name}
                        className="h-10 w-10 rounded-lg object-cover"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-stone-800 truncate">{item.cat?.name}</p>
                        <p className="text-xs text-stone-500 truncate">{item.colony?.name}</p>
                      </div>
                      <StatusBadge status="恢复中" type="warning" />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl bg-white p-5 shadow-card border border-warm-200/50">
              <div className="flex items-center gap-2 mb-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-red-400 to-red-500 text-white">
                  <Stethoscope className="h-4 w-4" />
                </div>
                <h3 className="font-bold text-stone-800">健康异常提醒</h3>
                <span className="ml-auto inline-flex items-center justify-center rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700">
                  {healthAbnormalList.length}
                </span>
              </div>
              {healthAbnormalList.length === 0 ? (
                <p className="text-center py-4 text-sm text-stone-400">暂无健康异常</p>
              ) : (
                <div className="space-y-2">
                  {healthAbnormalList.slice(0, 3).map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center gap-3 rounded-xl bg-red-50/50 p-2.5 border border-red-100/50"
                    >
                      <img
                        src={item.cat?.photo_url}
                        alt={item.cat?.name}
                        className="h-10 w-10 rounded-lg object-cover"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-stone-800 truncate">{item.cat?.name}</p>
                        <p className="text-xs text-stone-500 truncate">
                          {item.severity} · {formatDate(item.record_date)}
                        </p>
                      </div>
                      <StatusBadge status={item.severity} type="danger" />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl bg-white p-5 shadow-card border border-warm-200/50">
              <div className="flex items-center gap-2 mb-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-400 to-blue-500 text-white">
                  <ClipboardList className="h-4 w-4" />
                </div>
                <h3 className="font-bold text-stone-800">观察计划到期</h3>
                <span className="ml-auto inline-flex items-center justify-center rounded-full bg-blue-100 px-2 py-0.5 text-xs font-semibold text-blue-700">
                  {observationDueList.length}
                </span>
              </div>
              {observationDueList.length === 0 ? (
                <p className="text-center py-4 text-sm text-stone-400">暂无到期计划</p>
              ) : (
                <div className="space-y-2">
                  {observationDueList.slice(0, 3).map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center gap-3 rounded-xl bg-blue-50/50 p-2.5 border border-blue-100/50"
                    >
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100">
                        <MapPin className="h-5 w-5 text-blue-500" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-stone-800 truncate">{item.colony?.name}</p>
                        <p className="text-xs text-stone-500 truncate">{item.plan_name}</p>
                      </div>
                      <StatusBadge status={formatDate(item.next_due_date)} type="info" />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl bg-white p-5 shadow-card border border-warm-200/50">
              <div className="flex items-center gap-2 mb-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-orange-400 to-orange-500 text-white">
                  <Package className="h-4 w-4" />
                </div>
                <h3 className="font-bold text-stone-800">物资逾期提醒</h3>
                <span className="ml-auto inline-flex items-center justify-center rounded-full bg-orange-100 px-2 py-0.5 text-xs font-semibold text-orange-700">
                  {loanOverdueList.length}
                </span>
              </div>
              {loanOverdueList.length === 0 ? (
                <p className="text-center py-4 text-sm text-stone-400">暂无逾期物资</p>
              ) : (
                <div className="space-y-2">
                  {loanOverdueList.slice(0, 3).map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center gap-3 rounded-xl bg-orange-50/50 p-2.5 border border-orange-100/50"
                    >
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-100">
                        <Package className="h-5 w-5 text-orange-500" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-stone-800 truncate">
                          {item.item?.name} × {item.quantity}
                        </p>
                        <p className="text-xs text-stone-500 truncate">{item.borrower?.name}</p>
                      </div>
                      <StatusBadge status="逾期" type="danger" />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div
          className={cn(
            'grid gap-6 transition-all duration-500 transform',
            'lg:grid-cols-3',
            mounted ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
          )}
          style={{ transitionDelay: '400ms' }}
        >
          <div className="rounded-2xl bg-white p-6 shadow-card border border-warm-200/50">
            <div className="flex items-center gap-2 mb-5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary-500 to-primary-600 text-white">
                <BarChartIcon className="h-4.5 w-4.5" />
              </div>
              <h2 className="text-lg font-bold text-stone-800">TNR月度趋势</h2>
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={tnrTrendData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: '#78716C', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#78716C', fontSize: 12 }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#fff',
                      border: '1px solid #E7E5E4',
                      borderRadius: '12px',
                      boxShadow: '0 4px 16px rgba(45, 90, 61, 0.08)',
                    }}
                  />
                  <Bar dataKey="数量" radius={[6, 6, 0, 0]}>
                    {tnrTrendData.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={index === tnrTrendData.length - 1 ? '#2D5A3D' : '#8DB59E'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl bg-white p-6 shadow-card border border-warm-200/50">
            <div className="flex items-center gap-2 mb-5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-accent-500 to-primary-500 text-white">
                <LineChartIcon className="h-4.5 w-4.5" />
              </div>
              <h2 className="text-lg font-bold text-stone-800">绝育率趋势</h2>
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={sterilizationTrendData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: '#78716C', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#78716C', fontSize: 12 }} axisLine={false} tickLine={false} domain={[0, 100]} unit="%" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#fff',
                      border: '1px solid #E7E5E4',
                      borderRadius: '12px',
                      boxShadow: '0 4px 16px rgba(45, 90, 61, 0.08)',
                    }}
                    formatter={(value: number) => [`${value}%`, '绝育率']}
                  />
                  <Line
                    type="monotone"
                    dataKey="绝育率"
                    stroke="#E67E22"
                    strokeWidth={3}
                    dot={{ fill: '#fff', stroke: '#E67E22', strokeWidth: 2, r: 5 }}
                    activeDot={{ r: 7, fill: '#E67E22' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl bg-white p-6 shadow-card border border-warm-200/50">
            <div className="flex items-center gap-2 mb-5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary-400 to-primary-600 text-white">
                <PieChartIcon className="h-4.5 w-4.5" />
              </div>
              <h2 className="text-lg font-bold text-stone-800">健康状态分布</h2>
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={healthPieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={3}
                    dataKey="value"
                    stroke="#fff"
                    strokeWidth={2}
                  >
                    {healthPieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#fff',
                      border: '1px solid #E7E5E4',
                      borderRadius: '12px',
                      boxShadow: '0 4px 16px rgba(45, 90, 61, 0.08)',
                    }}
                  />
                  <Legend
                    iconType="circle"
                    iconSize={8}
                    wrapperStyle={{ fontSize: '12px' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
