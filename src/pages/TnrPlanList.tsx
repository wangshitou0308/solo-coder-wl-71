import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Plus,
  CalendarDays,
  Filter,
  List,
  LayoutGrid,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Building2,
  Users,
  Box,
  Cat as CatIcon,
  Edit3,
  ArrowRight,
  Trash2,
  AlertTriangle,
  CalendarRange,
} from 'lucide-react';
import { useAppStore } from '@/store';
import { TNR_PLAN_STATUSES, TNR_PLAN_STATUS_LABELS } from '@/constants';
import { formatDate } from '@/utils/helpers';
import { cn } from '@/lib/utils';
import { DataTable } from '@/components/ui/DataTable';
import { EmptyState } from '@/components/ui/EmptyState';
import { StatusBadge } from '@/components/ui/StatusBadge';
import type { TnrPlan, TnrPlanStatus, SupplyItem, ResourceConflict } from '@/types';

function tnrPlanStatusToType(status: TnrPlanStatus): 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'accent' {
  switch (status) {
    case 'completed':
      return 'success';
    case 'in_progress':
      return 'accent';
    case 'cancelled':
      return 'danger';
    case 'planned':
      return 'info';
    default:
      return 'neutral';
  }
}

const NEXT_STATUS_MAP: Record<TnrPlanStatus, TnrPlanStatus | null> = {
  planned: 'in_progress',
  in_progress: 'completed',
  completed: null,
  cancelled: null,
};

function detectConflicts(plan: TnrPlan, allPlans: TnrPlan[], supplyItems: SupplyItem[]): ResourceConflict[] {
  const conflicts: ResourceConflict[] = [];

  const sameDayPlans = allPlans.filter(
    (p) => p.id !== plan.id && p.plan_date === plan.plan_date && p.status !== 'cancelled'
  );

  const totalCageNeeds = [...sameDayPlans, plan].reduce((sum, p) => {
    return sum + p.cage_needs.reduce((s, cn) => s + cn.quantity, 0);
  }, 0);

  const availableCages = supplyItems
    .filter((s) => s.category === '诱捕笼')
    .reduce((sum, s) => sum + s.available_quantity, 0);

  if (totalCageNeeds > availableCages && availableCages > 0) {
    conflicts.push({
      type: 'cage',
      severity: 'error',
      message: `笼具不足：当日总需求 ${totalCageNeeds} 个，可用库存仅 ${availableCages} 个`,
    });
  }

  if (plan.hospital_id) {
    const hospitalDailyPlans = [...sameDayPlans, plan].filter((p) => p.hospital_id === plan.hospital_id).length;
    const hospitals = useAppStore.getState().hospitals;
    const hospital = hospitals.find((h) => h.id === plan.hospital_id);
    const capacity = hospital?.daily_capacity ?? 5;
    if (hospitalDailyPlans > capacity) {
      conflicts.push({
        type: 'hospital',
        severity: 'warning',
        message: `医院「${hospital?.name || '未命名'}」当日排期 ${hospitalDailyPlans} 个，超过日容量 ${capacity}`,
      });
    }
  }

  plan.trapper_ids.forEach((trapperId) => {
    const trapperDailyPlans = [...sameDayPlans, plan].filter((p) => p.trapper_ids.includes(trapperId)).length;
    if (trapperDailyPlans > 2) {
      const users = useAppStore.getState().users;
      const trapper = users.find((u) => u.id === trapperId);
      conflicts.push({
        type: 'assignee',
        severity: 'warning',
        message: `诱捕人「${trapper?.name || '未命名'}」当日参与 ${trapperDailyPlans} 个计划，可能过载`,
      });
    }
  });

  return conflicts;
}

export default function TnrPlanList() {
  const navigate = useNavigate();
  const { tnrPlans, colonies, hospitals, users, supplyItems, updateTnrPlanStatus, deleteTnrPlan } = useAppStore();

  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [statusFilter, setStatusFilter] = useState<TnrPlanStatus | 'all'>('all');
  const [colonyFilter, setColonyFilter] = useState<string>('all');
  const [dateStart, setDateStart] = useState('');
  const [dateEnd, setDateEnd] = useState('');
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [openStatusDropdown, setOpenStatusDropdown] = useState<string | null>(null);

  const stats = useMemo(() => {
    const s: Record<TnrPlanStatus, number> = {
      planned: 0,
      in_progress: 0,
      completed: 0,
      cancelled: 0,
    };
    tnrPlans.forEach((p) => {
      s[p.status]++;
    });
    return s;
  }, [tnrPlans]);

  const filteredPlans = useMemo(() => {
    return tnrPlans.filter((plan) => {
      if (statusFilter !== 'all' && plan.status !== statusFilter) return false;
      if (colonyFilter !== 'all' && plan.colony_id !== colonyFilter) return false;
      if (dateStart) {
        if (plan.plan_date < dateStart) return false;
      }
      if (dateEnd) {
        if (plan.plan_date > dateEnd) return false;
      }
      return true;
    });
  }, [tnrPlans, statusFilter, colonyFilter, dateStart, dateEnd]);

  const colonyMap = useMemo(() => {
    const map = new Map<string, string>();
    colonies.forEach((c) => map.set(c.id, c.name));
    return map;
  }, [colonies]);

  const hospitalMap = useMemo(() => {
    const map = new Map<string, string>();
    hospitals.forEach((h) => map.set(h.id, h.name));
    return map;
  }, [hospitals]);

  const userMap = useMemo(() => {
    const map = new Map<string, string>();
    users.forEach((u) => map.set(u.id, u.name));
    return map;
  }, [users]);

  const handleQuickUpdateStatus = (plan: TnrPlan, nextStatus: TnrPlanStatus) => {
    updateTnrPlanStatus(plan.id, nextStatus);
    setOpenStatusDropdown(null);
  };

  const toggleStatusDropdown = (id: string) => {
    setOpenStatusDropdown(openStatusDropdown === id ? null : id);
  };

  const columns = [
    {
      key: 'plan_name',
      title: '计划名称',
      width: '200px',
      render: (p: TnrPlan) => {
        const hasConflict = detectConflicts(p, tnrPlans, supplyItems).length > 0;
        return (
          <div>
            <Link
              to={`/tnr-plans/${p.id}`}
              className="text-sm font-semibold text-stone-800 hover:text-primary-600 transition-colors inline-flex items-center gap-2"
            >
              {p.plan_name}
              {hasConflict && <AlertTriangle className="h-3.5 w-3.5 text-red-500" />}
            </Link>
            <StatusBadge
              status={TNR_PLAN_STATUS_LABELS[p.status]}
              type={tnrPlanStatusToType(p.status)}
              className="mt-1.5 !text-xs !px-2.5 !py-0.5"
            />
          </div>
        );
      },
    },
    {
      key: 'plan_date',
      title: '计划日期',
      width: '120px',
      render: (p: TnrPlan) => (
        <span className="text-sm text-stone-700">{formatDate(p.plan_date)}</span>
      ),
    },
    {
      key: 'colony',
      title: '所属群落',
      width: '140px',
      render: (p: TnrPlan) => (
        <span className="text-sm text-stone-700">{colonyMap.get(p.colony_id) || '-'}</span>
      ),
    },
    {
      key: 'target_cats',
      title: '目标猫只',
      width: '130px',
      align: 'center' as const,
      render: (p: TnrPlan) => {
        const total = p.target_cats.length;
        const done = p.target_cats.filter(
          (tc) => tc.status === 'released' || tc.status === 'skipped'
        ).length;
        return (
          <div className="flex items-center justify-center gap-2">
            <div className="relative h-8 w-8">
              <svg className="h-8 w-8 -rotate-90" viewBox="0 0 36 36">
                <circle
                  cx="18"
                  cy="18"
                  r="15.9155"
                  fill="none"
                  stroke="#f5f5f4"
                  strokeWidth="3"
                />
                <circle
                  cx="18"
                  cy="18"
                  r="15.9155"
                  fill="none"
                  stroke="url(#plan-gradient)"
                  strokeWidth="3"
                  strokeDasharray={`${total > 0 ? (done / total) * 100 : 0}, 100`}
                  strokeLinecap="round"
                />
                <defs>
                  <linearGradient id="plan-gradient" x1="0" x2="1" y1="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" />
                    <stop offset="100%" stopColor="#059669" />
                  </linearGradient>
                </defs>
              </svg>
              <CatIcon className="absolute left-1/2 top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 text-stone-500" />
            </div>
            <span className="text-sm font-medium text-stone-700">
              {done}/{total}
            </span>
          </div>
        );
      },
    },
    {
      key: 'trappers',
      title: '诱捕人',
      width: '140px',
      render: (p: TnrPlan) => {
        const names = p.trapper_ids.map((id) => userMap.get(id)).filter(Boolean);
        if (names.length === 0) return <span className="text-sm text-stone-400">-</span>;
        return (
          <div className="flex flex-wrap gap-1">
            {names.slice(0, 2).map((name, i) => (
              <span
                key={i}
                className="inline-flex items-center rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700"
              >
                {name}
              </span>
            ))}
            {names.length > 2 && (
              <span className="inline-flex items-center rounded-full bg-stone-100 px-2 py-0.5 text-xs font-medium text-stone-600">
                +{names.length - 2}
              </span>
            )}
          </div>
        );
      },
    },
    {
      key: 'hospital',
      title: '预计医院',
      width: '140px',
      render: (p: TnrPlan) => (
        <span className="text-sm text-stone-700">
          {p.hospital_id ? hospitalMap.get(p.hospital_id) || '-' : '-'}
        </span>
      ),
    },
    {
      key: 'cage_needs',
      title: '笼具需求',
      width: '100px',
      align: 'center' as const,
      render: (p: TnrPlan) => {
        const total = p.cage_needs.reduce((s, cn) => s + cn.quantity, 0);
        return (
          <div className="inline-flex items-center gap-1.5 text-sm text-stone-700">
            <Box className="h-3.5 w-3.5 text-stone-400" />
            {total}
          </div>
        );
      },
    },
    {
      key: 'actions',
      title: '操作',
      width: '260px',
      align: 'right' as const,
      render: (p: TnrPlan) => {
        const nextStatus = NEXT_STATUS_MAP[p.status];
        return (
          <div className="flex items-center justify-end gap-2">
            <button
              onClick={() => navigate(`/tnr-plans/${p.id}`)}
              className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-600 transition-colors hover:bg-stone-50"
            >
              查看详情
            </button>
            <button
              onClick={() => navigate(`/tnr-plans/${p.id}/edit`)}
              className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-600 transition-colors hover:bg-stone-50"
            >
              <Edit3 className="h-3.5 w-3.5" />
              编辑
            </button>
            <button
              onClick={() => {
                if (confirm('确定删除该TNR计划吗？此操作不可恢复。')) {
                  deleteTnrPlan(p.id);
                }
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-600 transition-colors hover:bg-red-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              删除
            </button>
            {p.status !== 'cancelled' && p.status !== 'completed' && (
              <div className="relative">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleStatusDropdown(p.id);
                  }}
                  className={cn(
                    'inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
                    nextStatus
                      ? 'bg-primary-50 text-primary-700 hover:bg-primary-100'
                      : 'bg-stone-100 text-stone-400 cursor-not-allowed'
                  )}
                  disabled={!nextStatus}
                >
                  <ArrowRight className="h-3.5 w-3.5" />
                  更新状态
                </button>
                {openStatusDropdown === p.id && nextStatus && (
                  <div
                    className="absolute right-0 z-30 mt-1 w-48 rounded-xl border border-stone-200 bg-white p-2 shadow-lg"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <p className="px-2 py-1 text-[10px] font-medium uppercase tracking-wider text-stone-400">
                      流转到下一个状态
                    </p>
                    <button
                      onClick={() => handleQuickUpdateStatus(p, nextStatus)}
                      className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-stone-700 hover:bg-primary-50 hover:text-primary-700 transition-colors"
                    >
                      <StatusBadge
                        status={TNR_PLAN_STATUS_LABELS[nextStatus]}
                        type={tnrPlanStatusToType(nextStatus)}
                        className="!text-xs !px-2 !py-0.5"
                      />
                    </button>
                    <div className="my-2 border-t border-stone-100" />
                    <p className="px-2 py-1 text-[10px] font-medium uppercase tracking-wider text-stone-400">
                      取消计划
                    </p>
                    <button
                      onClick={() => {
                        if (confirm('确定取消该TNR计划？')) {
                          updateTnrPlanStatus(p.id, 'cancelled');
                          setOpenStatusDropdown(null);
                        }
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50 transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                      取消计划
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      },
    },
  ];

  const calendarDays = useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startWeekday = firstDay.getDay();
    const days: Array<{
      date: Date;
      dateStr: string;
      isCurrentMonth: boolean;
      isToday: boolean;
      plans: TnrPlan[];
      hasConflict: boolean;
    }> = [];

    const prevMonthLastDay = new Date(year, month, 0).getDate();
    for (let i = startWeekday - 1; i >= 0; i--) {
      const d = new Date(year, month - 1, prevMonthLastDay - i);
      const dateStr = formatDate(d);
      const dayPlans = filteredPlans.filter((p) => p.plan_date === dateStr);
      days.push({
        date: d,
        dateStr,
        isCurrentMonth: false,
        isToday: false,
        plans: dayPlans,
        hasConflict: dayPlans.some((p) => detectConflicts(p, tnrPlans, supplyItems).length > 0),
      });
    }

    const todayStr = formatDate(new Date());
    for (let i = 1; i <= lastDay.getDate(); i++) {
      const d = new Date(year, month, i);
      const dateStr = formatDate(d);
      const dayPlans = filteredPlans.filter((p) => p.plan_date === dateStr);
      days.push({
        date: d,
        dateStr,
        isCurrentMonth: true,
        isToday: dateStr === todayStr,
        plans: dayPlans,
        hasConflict: dayPlans.some((p) => detectConflicts(p, tnrPlans, supplyItems).length > 0),
      });
    }

    const remaining = 42 - days.length;
    for (let i = 1; i <= remaining; i++) {
      const d = new Date(year, month + 1, i);
      const dateStr = formatDate(d);
      const dayPlans = filteredPlans.filter((p) => p.plan_date === dateStr);
      days.push({
        date: d,
        dateStr,
        isCurrentMonth: false,
        isToday: false,
        plans: dayPlans,
        hasConflict: dayPlans.some((p) => detectConflicts(p, tnrPlans, supplyItems).length > 0),
      });
    }

    return days;
  }, [currentMonth, filteredPlans, tnrPlans, supplyItems]);

  const goToPrevMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1));
  };

  const goToNextMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1));
  };

  const goToToday = () => {
    setCurrentMonth(new Date());
  };

  const weekdayLabels = ['日', '一', '二', '三', '四', '五', '六'];

  return (
    <div className="space-y-6" onClick={() => setOpenStatusDropdown(null)}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-stone-800">TNR计划管理</h1>
          <p className="mt-1 text-sm text-stone-500">
            共 {tnrPlans.length} 个TNR计划，当前筛选 {filteredPlans.length} 个
          </p>
        </div>
        <Link
          to="/tnr-plans/new"
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary-500 to-primary-600 px-5 py-2.5 text-sm font-medium text-white shadow-md shadow-primary-500/25 transition-all hover:shadow-lg hover:shadow-primary-500/30 active:scale-[0.98]"
        >
          <Plus className="h-4 w-4" />
          新建计划
        </Link>
      </div>

      <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-soft">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-1 rounded-xl border border-stone-200 bg-stone-50 p-1">
            <button
              onClick={() => setViewMode('list')}
              className={cn(
                'inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all',
                viewMode === 'list'
                  ? 'bg-white text-primary-600 shadow-sm'
                  : 'text-stone-600 hover:text-stone-800'
              )}
            >
              <List className="h-4 w-4" />
              列表视图
            </button>
            <button
              onClick={() => setViewMode('calendar')}
              className={cn(
                'inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all',
                viewMode === 'calendar'
                  ? 'bg-white text-primary-600 shadow-sm'
                  : 'text-stone-600 hover:text-stone-800'
              )}
            >
              <LayoutGrid className="h-4 w-4" />
              日历视图
            </button>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-soft">
        <div className="mb-4 flex items-center gap-2 text-sm font-medium text-stone-600">
          <Filter className="h-4 w-4" />
          筛选条件
        </div>

        <div className="mb-4">
          <div className="flex flex-wrap gap-1 rounded-xl border border-stone-200 bg-stone-50 p-1">
            <button
              onClick={() => setStatusFilter('all')}
              className={cn(
                'rounded-lg px-4 py-2 text-sm font-medium transition-all',
                statusFilter === 'all'
                  ? 'bg-white text-primary-600 shadow-sm'
                  : 'text-stone-600 hover:text-stone-800'
              )}
            >
              全部
            </button>
            {TNR_PLAN_STATUSES.map((status) => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={cn(
                  'rounded-lg px-4 py-2 text-sm font-medium transition-all',
                  statusFilter === status
                    ? 'bg-white text-primary-600 shadow-sm'
                    : 'text-stone-600 hover:text-stone-800'
                )}
              >
                <StatusBadge
                  status={TNR_PLAN_STATUS_LABELS[status]}
                  type={tnrPlanStatusToType(status)}
                  className="!text-xs !px-2 !py-0.5"
                />
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          <div>
            <select
              value={colonyFilter}
              onChange={(e) => setColonyFilter(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-4 py-2.5 text-sm text-stone-700 focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
            >
              <option value="all">群落筛选: 全部</option>
              {colonies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="relative">
              <CalendarRange className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input
                type="date"
                value={dateStart}
                onChange={(e) => setDateStart(e.target.value)}
                placeholder="开始日期"
                className="w-full rounded-xl border border-stone-200 bg-stone-50 py-2.5 pl-10 pr-4 text-sm text-stone-700 placeholder:text-stone-400 focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
              />
            </div>
          </div>

          <div>
            <div className="relative">
              <CalendarRange className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input
                type="date"
                value={dateEnd}
                onChange={(e) => setDateEnd(e.target.value)}
                placeholder="结束日期"
                className="w-full rounded-xl border border-stone-200 bg-stone-50 py-2.5 pl-10 pr-4 text-sm text-stone-700 placeholder:text-stone-400 focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
              />
            </div>
          </div>
        </div>
      </div>

      {viewMode === 'list' && (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {TNR_PLAN_STATUSES.map((status) => {
              const count = stats[status];
              const isActive = statusFilter === status;
              return (
                <button
                  key={status}
                  onClick={() => setStatusFilter(isActive ? 'all' : status)}
                  className={cn(
                    'rounded-xl border p-4 transition-all text-left',
                    isActive
                      ? 'border-primary-300 bg-primary-50 shadow-sm'
                      : 'border-stone-200 bg-white hover:border-stone-300 hover:shadow-sm'
                  )}
                >
                  <StatusBadge
                    status={TNR_PLAN_STATUS_LABELS[status]}
                    type={tnrPlanStatusToType(status)}
                    className="!text-xs !px-2.5 !py-0.5"
                  />
                  <p className="mt-3 text-2xl font-bold text-stone-800">{count}</p>
                  <p className="mt-0.5 text-xs text-stone-500">个计划</p>
                </button>
              );
            })}
          </div>

          {filteredPlans.length === 0 ? (
            <EmptyState
              title="没有找到符合条件的TNR计划"
              description="尝试调整筛选条件，或者创建新的TNR计划"
              actionText="新建计划"
              onAction={() => navigate('/tnr-plans/new')}
            />
          ) : (
            <DataTable
              columns={columns}
              data={filteredPlans}
              emptyText="暂无TNR计划"
            />
          )}
        </>
      )}

      {viewMode === 'calendar' && (
        <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-soft">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-lg font-bold text-stone-800">
              {currentMonth.getFullYear()}年{currentMonth.getMonth() + 1}月
            </h2>
            <div className="flex items-center gap-2">
              <button
                onClick={goToPrevMonth}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-stone-200 text-stone-600 transition-colors hover:bg-stone-50"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                onClick={goToToday}
                className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 px-3 py-2 text-sm font-medium text-stone-700 transition-colors hover:bg-stone-50"
              >
                <CalendarDays className="h-3.5 w-3.5" />
                今天
              </button>
              <button
                onClick={goToNextMonth}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-stone-200 text-stone-600 transition-colors hover:bg-stone-50"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-2 mb-2">
            {weekdayLabels.map((label, index) => (
              <div
                key={label}
                className={cn(
                  'py-2 text-center text-xs font-semibold text-stone-500',
                  (index === 0 || index === 6) && 'text-red-500'
                )}
              >
                周{label}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-2">
            {calendarDays.map((day, idx) => (
              <div
                key={idx}
                className={cn(
                  'min-h-[120px] rounded-xl border p-2 transition-all',
                  day.isCurrentMonth
                    ? day.isToday
                      ? 'border-primary-400 bg-primary-50/50 ring-2 ring-primary-100'
                      : day.hasConflict
                        ? 'border-red-300 bg-red-50/40'
                        : 'border-stone-200 bg-white hover:border-stone-300'
                    : 'border-stone-100 bg-stone-50/50 opacity-60',
                )}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span
                    className={cn(
                      'text-xs font-medium',
                      day.isToday
                        ? 'inline-flex h-6 w-6 items-center justify-center rounded-full bg-primary-500 text-white'
                        : day.isCurrentMonth
                          ? 'text-stone-700'
                          : 'text-stone-400'
                    )}
                  >
                    {day.date.getDate()}
                  </span>
                  {day.hasConflict && (
                    <AlertTriangle className="h-3 w-3 text-red-500" />
                  )}
                </div>
                <div className="space-y-1">
                  {day.plans.slice(0, 3).map((plan) => (
                    <Link
                      key={plan.id}
                      to={`/tnr-plans/${plan.id}`}
                      className="block rounded-lg bg-gradient-to-r from-primary-50 to-accent-50 px-2 py-1.5 text-xs border border-primary-100 hover:shadow-sm transition-shadow"
                    >
                      <p className="font-medium text-stone-800 truncate">
                        {plan.plan_name}
                      </p>
                      <p className="text-[10px] text-stone-500 truncate flex items-center gap-1 mt-0.5">
                        <MapPin className="h-2.5 w-2.5" />
                        {colonyMap.get(plan.colony_id) || '-'}
                      </p>
                      <div className="mt-1">
                        <StatusBadge
                          status={TNR_PLAN_STATUS_LABELS[plan.status]}
                          type={tnrPlanStatusToType(plan.status)}
                          className="!text-[10px] !px-1.5 !py-0"
                        />
                      </div>
                    </Link>
                  ))}
                  {day.plans.length > 3 && (
                    <div className="rounded-lg bg-stone-100 px-2 py-1 text-center text-[10px] font-medium text-stone-500">
                      +{day.plans.length - 3} 更多
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-stone-100 pt-4 text-xs text-stone-500">
            <div className="inline-flex items-center gap-2">
              <span className="h-3 w-3 rounded-md ring-2 ring-primary-100 border border-primary-400 bg-primary-50"></span>
              今天
            </div>
            <div className="inline-flex items-center gap-2">
              <span className="h-3 w-3 rounded-md border border-red-300 bg-red-50"></span>
              资源冲突
            </div>
            <div className="inline-flex items-center gap-2">
              <Building2 className="h-3.5 w-3.5" />
              医院
            </div>
            <div className="inline-flex items-center gap-2">
              <Users className="h-3.5 w-3.5" />
              诱捕人
            </div>
            <div className="inline-flex items-center gap-2">
              <Box className="h-3.5 w-3.5" />
              笼具
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
