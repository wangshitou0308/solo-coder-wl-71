import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  Plus,
  MapPin,
  Filter,
  Star,
  User,
  Scissors,
  Baby,
  ChevronDown,
  Check,
  X,
  Cat as CatIcon,
} from 'lucide-react';
import { useAppStore } from '@/store';
import { getColonyStats, round } from '@/utils/helpers';
import { cn } from '@/lib/utils';
import { EmptyState } from '@/components/ui/EmptyState';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { StatusBadge } from '@/components/ui/StatusBadge';
import type { Colony } from '@/types';

export default function ColonyList() {
  const navigate = useNavigate();
  const { colonies, cats, users, healthRecords } = useAppStore();

  const [searchText, setSearchText] = useState('');
  const [focusFilter, setFocusFilter] = useState<'all' | 'yes' | 'no'>('all');
  const [selectedManager, setSelectedManager] = useState<string>('all');
  const [managerDropdownOpen, setManagerDropdownOpen] = useState(false);

  const filteredColonies = useMemo(() => {
    return colonies.filter((colony) => {
      if (searchText) {
        const searchLower = searchText.toLowerCase();
        const matchName = colony.name.toLowerCase().includes(searchLower);
        const matchLocation = colony.location.toLowerCase().includes(searchLower);
        const matchAddress = colony.address.toLowerCase().includes(searchLower);
        if (!matchName && !matchLocation && !matchAddress) {
          return false;
        }
      }
      if (focusFilter === 'yes' && !colony.is_focus) return false;
      if (focusFilter === 'no' && colony.is_focus) return false;
      if (selectedManager !== 'all' && colony.manager_id !== selectedManager) {
        return false;
      }
      return true;
    });
  }, [colonies, searchText, focusFilter, selectedManager]);

  const managerMap = useMemo(() => {
    const map = new Map<string, (typeof users)[0]>();
    users.forEach((u) => map.set(u.id, u));
    return map;
  }, [users]);

  const activeUsers = useMemo(
    () => users.filter((u) => u.is_active),
    [users]
  );

  const getProgressColor = (rate: number) => {
    if (rate >= 80) return 'from-emerald-500 to-green-600';
    if (rate >= 50) return 'from-amber-500 to-orange-600';
    return 'from-red-500 to-rose-600';
  };

  const hasActiveFilters =
    searchText || focusFilter !== 'all' || selectedManager !== 'all';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-stone-800">群落管理</h1>
          <p className="mt-1 text-sm text-stone-500">
            共 {colonies.length} 个群落，当前筛选 {filteredColonies.length} 个
          </p>
        </div>
        <Link
          to="/colonies/new"
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary-500 to-primary-600 px-5 py-2.5 text-sm font-medium text-white shadow-md shadow-primary-500/25 transition-all hover:shadow-lg hover:shadow-primary-500/30 active:scale-[0.98]"
        >
          <Plus className="h-4 w-4" />
          新建群落
        </Link>
      </div>

      <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-soft">
        <div className="mb-4 flex items-center gap-2 text-sm font-medium text-stone-600">
          <Filter className="h-4 w-4" />
          筛选条件
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              placeholder="按名称或位置搜索..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 py-2.5 pl-10 pr-4 text-sm text-stone-700 placeholder:text-stone-400 focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
            />
          </div>

          <div>
            <select
              value={focusFilter}
              onChange={(e) =>
                setFocusFilter(e.target.value as 'all' | 'yes' | 'no')
              }
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-4 py-2.5 text-sm text-stone-700 focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
            >
              <option value="all">重点群落: 全部</option>
              <option value="yes">仅重点群落</option>
              <option value="no">非重点群落</option>
            </select>
          </div>

          <div className="relative">
            <button
              onClick={() => setManagerDropdownOpen(!managerDropdownOpen)}
              className="flex w-full items-center justify-between rounded-xl border border-stone-200 bg-stone-50 px-4 py-2.5 text-left text-sm text-stone-700 hover:bg-white focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-100"
            >
              <span className="truncate">
                {selectedManager === 'all'
                  ? '负责人: 全部'
                  : `负责人: ${managerMap.get(selectedManager)?.name || '-'}`}
              </span>
              <ChevronDown
                className={cn(
                  'h-4 w-4 text-stone-400 transition-transform',
                  managerDropdownOpen && 'rotate-180'
                )}
              />
            </button>
            {managerDropdownOpen && (
              <div className="absolute z-20 mt-2 w-full rounded-xl border border-stone-200 bg-white p-2 shadow-lg">
                <button
                  onClick={() => {
                    setSelectedManager('all');
                    setManagerDropdownOpen(false);
                  }}
                  className={cn(
                    'flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors',
                    selectedManager === 'all'
                      ? 'bg-primary-50 text-primary-700'
                      : 'text-stone-600 hover:bg-stone-50'
                  )}
                >
                  <span
                    className={cn(
                      'flex h-4 w-4 items-center justify-center rounded border',
                      selectedManager === 'all'
                        ? 'border-primary-500 bg-primary-500 text-white'
                        : 'border-stone-300 bg-white'
                    )}
                  >
                    {selectedManager === 'all' && (
                      <Check className="h-3 w-3" />
                    )}
                  </span>
                  全部负责人
                </button>
                <div className="my-1 h-px bg-stone-100" />
                {activeUsers.map((u) => (
                  <button
                    key={u.id}
                    onClick={() => {
                      setSelectedManager(u.id);
                      setManagerDropdownOpen(false);
                    }}
                    className={cn(
                      'flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors',
                      selectedManager === u.id
                        ? 'bg-primary-50 text-primary-700'
                        : 'text-stone-600 hover:bg-stone-50'
                    )}
                  >
                    <span
                      className={cn(
                        'flex h-4 w-4 items-center justify-center rounded border',
                        selectedManager === u.id
                          ? 'border-primary-500 bg-primary-500 text-white'
                          : 'border-stone-300 bg-white'
                      )}
                    >
                      {selectedManager === u.id && (
                        <Check className="h-3 w-3" />
                      )}
                    </span>
                    <img
                      src={u.avatar}
                      alt={u.name}
                      className="h-5 w-5 rounded-full object-cover"
                    />
                    {u.name}
                  </button>
                ))}
              </div>
            )}
          </div>

          {hasActiveFilters && (
            <button
              onClick={() => {
                setSearchText('');
                setFocusFilter('all');
                setSelectedManager('all');
              }}
              className="flex items-center justify-center gap-2 rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-sm text-stone-600 hover:bg-stone-50"
            >
              <X className="h-4 w-4" />
              重置筛选
            </button>
          )}
        </div>
      </div>

      {filteredColonies.length === 0 ? (
        <EmptyState
          title="没有找到符合条件的群落"
          description="尝试调整筛选条件，或者添加新的群落档案"
          actionText="新建群落"
          onAction={() => navigate('/colonies/new')}
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filteredColonies.map((colony: Colony) => {
            const stats = getColonyStats(colony.id, cats, healthRecords);
            const manager = managerMap.get(colony.manager_id);
            const progressColor = getProgressColor(stats.sterilizationRate);

            return (
              <Link
                key={colony.id}
                to={`/colonies/${colony.id}`}
                className="group relative overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-soft transition-all duration-300 hover:-translate-y-1 hover:border-primary-200 hover:shadow-hover"
              >
                <div className="relative h-40 overflow-hidden">
                  <img
                    src={colony.cover_image}
                    alt={colony.name}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = 'none';
                    }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                  {colony.is_focus && (
                    <div className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-1 text-xs font-bold text-white shadow-md">
                      <Star className="h-3 w-3 fill-white" />
                      重点群落
                    </div>
                  )}
                  <div className="absolute bottom-3 left-4 right-4">
                    <h3 className="text-lg font-bold text-white drop-shadow-md">
                      {colony.name}
                    </h3>
                  </div>
                </div>

                <div className="p-5">
                  <div className="mb-4 flex items-start gap-2 text-sm text-stone-600">
                    <MapPin className="mt-0.5 h-4 w-4 flex-shrink-0 text-stone-400" />
                    <span className="line-clamp-2">{colony.address}</span>
                  </div>

                  {manager && (
                    <div className="mb-4 flex items-center gap-2">
                      <div className="relative">
                        <img
                          src={manager.avatar}
                          alt={manager.name}
                          className="h-8 w-8 rounded-full object-cover ring-2 ring-white"
                          onError={(e) => {
                            (e.target as HTMLImageElement).style.display =
                              'none';
                          }}
                        />
                        {!manager.avatar && (
                          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-100 text-primary-600 ring-2 ring-white">
                            <User className="h-4 w-4" />
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="truncate text-sm font-medium text-stone-700">
                          {manager.name}
                        </p>
                        <p className="truncate text-xs text-stone-400">
                          负责人
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="mb-4 grid grid-cols-3 gap-2 rounded-xl bg-stone-50 p-3">
                    <div className="text-center">
                      <div className="flex items-center justify-center gap-1 text-lg font-bold text-stone-800">
                        <CatIcon className="h-4 w-4 text-primary-500" />
                        {stats.totalCats}
                      </div>
                      <p className="mt-0.5 text-[10px] text-stone-500">
                        猫只总数
                      </p>
                    </div>
                    <div className="text-center">
                      <div className="flex items-center justify-center gap-1 text-lg font-bold text-emerald-600">
                        <Scissors className="h-4 w-4" />
                        {stats.neuteredCount}
                      </div>
                      <p className="mt-0.5 text-[10px] text-stone-500">
                        绝育数
                      </p>
                    </div>
                    <div className="text-center">
                      <div className="flex items-center justify-center gap-1 text-lg font-bold text-pink-600">
                        <Baby className="h-4 w-4" />
                        {stats.kittenCount}
                      </div>
                      <p className="mt-0.5 text-[10px] text-stone-500">
                        幼猫数
                      </p>
                    </div>
                  </div>

                  <div className="mb-4">
                    <ProgressBar
                      value={round(stats.sterilizationRate, 0)}
                      color={progressColor}
                      showLabel
                      label="绝育率"
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <StatusBadge
                      status={`观察周期: ${colony.observation_cycle}`}
                      type="info"
                    />
                    <span className="text-xs text-stone-400 transition-colors group-hover:text-primary-500">
                      查看详情 →
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
