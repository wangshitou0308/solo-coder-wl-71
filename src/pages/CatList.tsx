import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Plus,
  Cat as CatIcon,
  Scissors,
  MapPin,
  Filter,
  ChevronDown,
  X,
  Baby,
  Check,
} from 'lucide-react';
import { useAppStore } from '@/store';
import { COLOR_PATTERNS, GENDERS } from '@/constants';
import { calculateAge, getStatusColor } from '@/utils/helpers';
import { cn } from '@/lib/utils';
import { EmptyState } from '@/components/ui/EmptyState';
import { StatusBadge } from '@/components/ui/StatusBadge';
import type { ColorPattern, Gender, CatStatus } from '@/types';

const AVATAR_COLORS = [
  'from-orange-400 to-amber-500',
  'from-amber-400 to-yellow-500',
  'from-stone-400 to-stone-600',
  'from-slate-400 to-slate-600',
  'from-rose-400 to-pink-500',
  'from-sky-400 to-blue-500',
  'from-violet-400 to-purple-500',
  'from-emerald-400 to-green-500',
  'from-teal-400 to-cyan-500',
  'from-fuchsia-400 to-pink-500',
];

function hashColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

function genderBadgeType(gender: Gender): 'success' | 'danger' | 'neutral' | 'info' {
  if (gender === '公') return 'info';
  if (gender === '母') return 'danger';
  return 'neutral';
}

export default function CatList() {
  const { cats, colonies } = useAppStore();

  const [searchText, setSearchText] = useState('');
  const [selectedPatterns, setSelectedPatterns] = useState<ColorPattern[]>([]);
  const [patternDropdownOpen, setPatternDropdownOpen] = useState(false);
  const [selectedGender, setSelectedGender] = useState<Gender | 'all'>('all');
  const [neuterFilter, setNeuterFilter] = useState<'all' | 'yes' | 'no'>('all');
  const [selectedColony, setSelectedColony] = useState<string>('all');
  const [showKittenOnly, setShowKittenOnly] = useState(false);
  const [statusFilter, setStatusFilter] = useState<CatStatus | 'all'>('all');

  const filteredCats = useMemo(() => {
    return cats.filter((cat) => {
      if (searchText && !cat.name.toLowerCase().includes(searchText.toLowerCase())) {
        return false;
      }
      if (selectedPatterns.length > 0 && !selectedPatterns.includes(cat.color_pattern)) {
        return false;
      }
      if (selectedGender !== 'all' && cat.gender !== selectedGender) {
        return false;
      }
      if (neuterFilter === 'yes' && !cat.is_neutered) return false;
      if (neuterFilter === 'no' && cat.is_neutered) return false;
      if (selectedColony !== 'all' && cat.colony_id !== selectedColony) {
        return false;
      }
      if (showKittenOnly && !cat.is_kitten) return false;
      if (statusFilter !== 'all' && cat.status !== statusFilter) {
        return false;
      }
      return true;
    });
  }, [
    cats,
    searchText,
    selectedPatterns,
    selectedGender,
    neuterFilter,
    selectedColony,
    showKittenOnly,
    statusFilter,
  ]);

  const colonyMap = useMemo(() => {
    const map = new Map<string, string>();
    colonies.forEach((c) => map.set(c.id, c.name));
    return map;
  }, [colonies]);

  const togglePattern = (p: ColorPattern) => {
    setSelectedPatterns((prev) =>
      prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]
    );
  };

  const statusFilters: Array<CatStatus | 'all'> = [
    'all',
    '健康',
    '观察中',
    '治疗中',
    '失踪',
    '已领养',
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-stone-800">猫只档案</h1>
          <p className="mt-1 text-sm text-stone-500">
            共 {cats.length} 只猫，当前筛选 {filteredCats.length} 只
          </p>
        </div>
        <Link
          to="/cats/new"
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary-500 to-primary-600 px-5 py-2.5 text-sm font-medium text-white shadow-md shadow-primary-500/25 transition-all hover:shadow-lg hover:shadow-primary-500/30 active:scale-[0.98]"
        >
          <Plus className="h-4 w-4" />
          新建猫只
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
              placeholder="按名称搜索..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 py-2.5 pl-10 pr-4 text-sm text-stone-700 placeholder:text-stone-400 focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
            />
          </div>

          <div className="relative">
            <button
              onClick={() => setPatternDropdownOpen(!patternDropdownOpen)}
              className="flex w-full items-center justify-between rounded-xl border border-stone-200 bg-stone-50 px-4 py-2.5 text-left text-sm text-stone-700 hover:bg-white focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-100"
            >
              <span className="truncate">
                {selectedPatterns.length === 0
                  ? '花色筛选'
                  : `花色: ${selectedPatterns.length}项`}
              </span>
              <ChevronDown
                className={cn(
                  'h-4 w-4 text-stone-400 transition-transform',
                  patternDropdownOpen && 'rotate-180'
                )}
              />
            </button>
            {patternDropdownOpen && (
              <div className="absolute z-20 mt-2 w-full rounded-xl border border-stone-200 bg-white p-2 shadow-lg">
                <div className="grid grid-cols-2 gap-1">
                  {COLOR_PATTERNS.map((p) => (
                    <button
                      key={p}
                      onClick={() => togglePattern(p)}
                      className={cn(
                        'flex items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors',
                        selectedPatterns.includes(p)
                          ? 'bg-primary-50 text-primary-700'
                          : 'text-stone-600 hover:bg-stone-50'
                      )}
                    >
                      <span
                        className={cn(
                          'flex h-4 w-4 items-center justify-center rounded border',
                          selectedPatterns.includes(p)
                            ? 'border-primary-500 bg-primary-500 text-white'
                            : 'border-stone-300 bg-white'
                        )}
                      >
                        {selectedPatterns.includes(p) && (
                          <Check className="h-3 w-3" />
                        )}
                      </span>
                      {p}
                    </button>
                  ))}
                </div>
                {selectedPatterns.length > 0 && (
                  <button
                    onClick={() => setSelectedPatterns([])}
                    className="mt-2 w-full rounded-lg border border-stone-200 py-1.5 text-xs text-stone-500 hover:bg-stone-50"
                  >
                    清空花色筛选
                  </button>
                )}
              </div>
            )}
          </div>

          <div>
            <select
              value={selectedGender}
              onChange={(e) => setSelectedGender(e.target.value as Gender | 'all')}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-4 py-2.5 text-sm text-stone-700 focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
            >
              <option value="all">性别: 全部</option>
              {GENDERS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={neuterFilter}
              onChange={(e) => setNeuterFilter(e.target.value as 'all' | 'yes' | 'no')}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-4 py-2.5 text-sm text-stone-700 focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
            >
              <option value="all">绝育状态: 全部</option>
              <option value="yes">已绝育</option>
              <option value="no">未绝育</option>
            </select>
          </div>

          <div>
            <select
              value={selectedColony}
              onChange={(e) => setSelectedColony(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-4 py-2.5 text-sm text-stone-700 focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
            >
              <option value="all">群落归属: 全部</option>
              {colonies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as CatStatus | 'all')}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-4 py-2.5 text-sm text-stone-700 focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
            >
              {statusFilters.map((s) => (
                <option key={s} value={s}>
                  状态: {s === 'all' ? '全部' : s}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-stone-200 bg-stone-50 px-4 py-2.5">
            <Baby className="h-4 w-4 text-pink-500" />
            <span className="text-sm text-stone-700">仅显示幼猫</span>
            <button
              onClick={() => setShowKittenOnly(!showKittenOnly)}
              className={cn(
                'ml-auto relative h-5 w-9 rounded-full transition-colors',
                showKittenOnly ? 'bg-primary-500' : 'bg-stone-300'
              )}
            >
              <span
                className={cn(
                  'absolute top-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition-all',
                  showKittenOnly ? 'left-[1.125rem]' : 'left-0.5'
                )}
              />
            </button>
          </div>

          {(searchText ||
            selectedPatterns.length > 0 ||
            selectedGender !== 'all' ||
            neuterFilter !== 'all' ||
            selectedColony !== 'all' ||
            showKittenOnly ||
            statusFilter !== 'all') && (
            <button
              onClick={() => {
                setSearchText('');
                setSelectedPatterns([]);
                setSelectedGender('all');
                setNeuterFilter('all');
                setSelectedColony('all');
                setShowKittenOnly(false);
                setStatusFilter('all');
              }}
              className="flex items-center justify-center gap-2 rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-sm text-stone-600 hover:bg-stone-50"
            >
              <X className="h-4 w-4" />
              重置筛选
            </button>
          )}
        </div>

        {selectedPatterns.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-xs text-stone-500">已选花色:</span>
            {selectedPatterns.map((p) => (
              <span
                key={p}
                className="inline-flex items-center gap-1 rounded-full bg-primary-50 px-3 py-1 text-xs font-medium text-primary-700"
              >
                {p}
                <button
                  onClick={() => togglePattern(p)}
                  className="text-primary-500 hover:text-primary-700"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {filteredCats.length === 0 ? (
        <EmptyState
          title="没有找到符合条件的猫只"
          description="尝试调整筛选条件，或者添加新的猫只档案"
          actionText="新建猫只"
          onAction={() => {
            window.location.href = '/cats/new';
          }}
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
          {filteredCats.map((cat) => {
            const ageStr = calculateAge(cat.estimated_age_months);
            const displayAge = cat.is_kitten
              ? `${Math.round(cat.estimated_age_months * 4.3)}周幼猫`
              : ageStr.replace('（幼猫）', '');

            return (
              <Link
                key={cat.id}
                to={`/cats/${cat.id}`}
                className="group relative rounded-2xl border border-stone-200 bg-white p-5 shadow-soft transition-all duration-300 hover:-translate-y-1 hover:border-primary-200 hover:shadow-hover"
              >
                <div className="mb-4 flex items-start justify-start">
                  <div className="relative">
                    <div
                      className={cn(
                        'flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br shadow-lg ring-4 ring-white',
                        hashColor(cat.name)
                      )}
                    >
                      {cat.photo_url ? (
                        <img
                          src={cat.photo_url}
                          alt={cat.name}
                          className="h-20 w-20 rounded-full object-cover"
                          onError={(e) => {
                            (e.target as HTMLImageElement).style.display = 'none';
                          }}
                        />
                      ) : (
                        <CatIcon className="h-10 w-10 text-white" strokeWidth={1.8} />
                      )}
                    </div>
                    {cat.is_ear_tipped && (
                      <div className="absolute -right-1 -top-1 flex h-7 w-7 items-center justify-center rounded-full bg-amber-400 text-white shadow-md ring-2 ring-white">
                        <Scissors className="h-3.5 w-3.5" strokeWidth={2.2} />
                      </div>
                    )}
                  </div>
                </div>

                <div className="mb-2 flex items-start justify-between gap-2">
                  <h3 className="text-lg font-bold text-stone-800 group-hover:text-primary-600">
                    {cat.name}
                  </h3>
                  {cat.is_kitten && (
                    <span className="inline-flex items-center rounded-full bg-pink-50 px-2 py-0.5 text-[10px] font-medium text-pink-600">
                      <Baby className="mr-1 h-3 w-3" />
                      幼猫
                    </span>
                  )}
                </div>

                <div className="mb-3 flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center rounded-full bg-stone-100 px-2.5 py-1 text-xs font-medium text-stone-700">
                    {cat.color_pattern}
                  </span>
                  <span
                    className={cn(
                      'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium',
                      cat.gender === '公'
                        ? 'bg-sky-50 text-sky-700'
                        : cat.gender === '母'
                        ? 'bg-rose-50 text-rose-700'
                        : 'bg-stone-100 text-stone-600'
                    )}
                  >
                    {cat.gender === '公' ? '♂' : cat.gender === '母' ? '♀' : '?'}
                    {cat.gender}
                  </span>
                </div>

                <p className="mb-3 text-sm font-medium text-stone-600">{displayAge}</p>

                <div className="mb-3 flex flex-wrap items-center gap-1.5">
                  <StatusBadge
                    status={cat.status}
                    type={
                      cat.status === '健康'
                        ? 'success'
                        : cat.status === '观察中'
                        ? 'info'
                        : cat.status === '治疗中'
                        ? 'warning'
                        : cat.status === '失踪'
                        ? 'danger'
                        : 'accent'
                    }
                  />
                  {cat.is_neutered && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                      <Scissors className="h-3 w-3" />
                      绝育
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5 border-t border-stone-100 pt-3 text-xs text-stone-500">
                  <MapPin className="h-3.5 w-3.5 text-stone-400" />
                  <span className="truncate">{colonyMap.get(cat.colony_id) || '-'}</span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
