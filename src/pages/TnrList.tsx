import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  Plus,
  Cat as CatIcon,
  Filter,
  ChevronDown,
  ArrowRight,
  CalendarDays,
} from 'lucide-react';
import { useAppStore } from '@/store';
import { TNR_STATUSES } from '@/constants';
import { formatDate, getStatusColor } from '@/utils/helpers';
import { cn } from '@/lib/utils';
import { DataTable } from '@/components/ui/DataTable';
import { EmptyState } from '@/components/ui/EmptyState';
import { StatusBadge } from '@/components/ui/StatusBadge';
import type { TnrStatus, TnrRecord } from '@/types';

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

function tnrStatusToType(status: TnrStatus): 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'accent' {
  switch (status) {
    case '已放归':
      return 'success';
    case '待诱捕':
      return 'neutral';
    case '已诱捕':
      return 'info';
    case '手术中':
      return 'accent';
    case '恢复中':
      return 'warning';
    case '取消':
      return 'danger';
    default:
      return 'neutral';
  }
}

const NEXT_STATUS_MAP: Record<TnrStatus, TnrStatus | null> = {
  '待诱捕': '已诱捕',
  '已诱捕': '手术中',
  '手术中': '恢复中',
  '恢复中': '已放归',
  '已放归': null,
  '取消': null,
};

const TIME_RANGES = [
  { label: '近7天', days: 7 },
  { label: '近30天', days: 30 },
  { label: '近6月', days: 180 },
  { label: '全部', days: 0 },
];

export default function TnrList() {
  const navigate = useNavigate();
  const { tnrRecords, cats, colonies, hospitals, users, updateTnrStatus } = useAppStore();

  const [searchText, setSearchText] = useState('');
  const [statusFilter, setStatusFilter] = useState<TnrStatus | 'all'>('all');
  const [timeRange, setTimeRange] = useState(0);
  const [colonyFilter, setColonyFilter] = useState<string>('all');
  const [hospitalFilter, setHospitalFilter] = useState<string>('all');
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);

  const stats = useMemo(() => {
    const s: Record<TnrStatus, number> = {
      '待诱捕': 0,
      '已诱捕': 0,
      '手术中': 0,
      '恢复中': 0,
      '已放归': 0,
      '取消': 0,
    };
    tnrRecords.forEach((r) => {
      s[r.status]++;
    });
    return s;
  }, [tnrRecords]);

  const filteredRecords = useMemo(() => {
    return tnrRecords.filter((record) => {
      if (searchText) {
        const cat = cats.find((c) => c.id === record.cat_id);
        const trapper = users.find((u) => u.id === record.trapper_id);
        const catName = cat?.name.toLowerCase();
        const trapperName = trapper?.name.toLowerCase();
        const doctorName = (record.doctor_name || '').toLowerCase();
        const s = searchText.toLowerCase();
        if (
          !catName.includes(s) &&
          !trapperName.includes(s) &&
          !doctorName.includes(s)
        ) {
          return false;
        }
      }
      if (statusFilter !== 'all' && record.status !== statusFilter) {
        return false;
      }
      if (timeRange > 0) {
        const cutoff = new Date();
        cutoff.setDate(cutoff.getDate() - timeRange);
        const recordDate = new Date(record.trap_date);
        if (recordDate < cutoff) return false;
      }
      if (colonyFilter !== 'all' && record.colony_id !== colonyFilter) {
        return false;
      }
      if (hospitalFilter !== 'all' && record.hospital_id !== hospitalFilter) {
        return false;
      }
      return true;
    });
  }, [
    tnrRecords, cats, users, searchText, statusFilter, timeRange, colonyFilter, hospitalFilter]);

  const catMap = useMemo(() => {
    const map = new Map<string, typeof cats[number]>();
    cats.forEach((c) => map.set(c.id, c));
    return map;
  }, [cats]);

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

  const toggleDropdown = (id: string) => {
    setOpenDropdown(openDropdown === id ? null : id);
  };

  const handleQuickUpdate = (record: TnrRecord, nextStatus: TnrStatus) => {
    updateTnrStatus(record.id, nextStatus);
    setOpenDropdown(null);
  };

  const columns = [
    {
      key: 'id',
      title: 'ID',
      width: '100px',
      render: (r: TnrRecord) => (
        <span className="font-mono text-xs text-stone-500">#{r.id.slice(-6)}</span>
      ),
    },
    {
      key: 'cat',
      title: '猫只',
      width: '180px',
      render: (r: TnrRecord) => {
        const cat = catMap.get(r.cat_id);
        if (!cat) return '-';
        return (
          <Link
            to={`/cats/${cat.id}`}
            className="flex items-center gap-3 hover:opacity-80 transition-opacity"
          >
            <div
              className={cn(
                'flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br shadow-sm ring-2 ring-white',
                hashColor(cat.name)
              )}
            >
              {cat.photo_url ? (
                <img
                  src={cat.photo_url}
                  alt={cat.name}
                  className="h-10 w-10 rounded-full object-cover"
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = 'none';
                  }}
                />
              ) : (
                <CatIcon className="h-5 w-5 text-white" strokeWidth={1.8} />
              )}
            </div>
            <div>
              <p className="text-sm font-medium text-stone-800">{cat.name}</p>
              <p className="text-xs text-stone-500">{cat.gender} · {cat.color_pattern}</p>
            </div>
          </Link>
        );
      },
    },
    {
      key: 'colony',
      title: '群落',
      width: '140px',
      render: (r: TnrRecord) => (
        <span className="text-sm text-stone-700">{colonyMap.get(r.colony_id) || '-'}</span>
      ),
    },
    {
      key: 'trap_date',
      title: '诱捕日期',
      width: '120px',
      render: (r: TnrRecord) => (
        <span className="text-sm text-stone-700">{formatDate(r.trap_date)}</span>
      ),
    },
    {
      key: 'hospital_doctor',
      title: '医院/医生',
      width: '180px',
      render: (r: TnrRecord) => {
        const hospital = r.hospital_id ? hospitalMap.get(r.hospital_id) : null;
        const doctor = r.doctor_name;
        if (!hospital && !doctor) return '-';
        return (
          <div>
            {hospital && <p className="text-sm font-medium text-stone-700">{hospital}</p>}
            {doctor && <p className="text-xs text-stone-500">{doctor}</p>}
          </div>
        );
      },
    },
    {
      key: 'status',
      title: '状态',
      width: '120px',
      align: 'center' as const,
      render: (r: TnrRecord) => (
        <StatusBadge status={r.status} type={tnrStatusToType(r.status)} />
      ),
    },
    {
      key: 'release_date',
      title: '放归日期',
      width: '120px',
      render: (r: TnrRecord) => (
        <span className="text-sm text-stone-700">{formatDate(r.release_date)}</span>
      ),
    },
    {
      key: 'actions',
      title: '操作',
      width: '180px',
      align: 'right' as const,
      render: (r: TnrRecord) => {
        const nextStatus = NEXT_STATUS_MAP[r.status];
        return (
          <div className="flex items-center justify-end gap-2">
            <button
              onClick={() => navigate(`/tnr/${r.id}`)}
              className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-600 transition-colors hover:bg-stone-50"
            >
              查看详情
            </button>
            <div className="relative">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  toggleDropdown(r.id);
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
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
              {openDropdown === r.id && nextStatus && (
                <div
                  className="absolute right-0 z-30 mt-1 w-48 rounded-xl border border-stone-200 bg-white p-2 shadow-lg"
                  onClick={(e) => e.stopPropagation()}
                >
                  <p className="px-2 py-1 text-[10px] font-medium uppercase tracking-wider text-stone-400">
                    流转到下一个状态
                  </p>
                  <button
                    onClick={() => handleQuickUpdate(r, nextStatus)}
                    className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-stone-700 hover:bg-primary-50 hover:text-primary-700 transition-colors"
                  >
                    <span className={cn(
                      'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium border',
                      getStatusColor(nextStatus)
                    )}>
                      {nextStatus}
                    </span>
                  </button>
                  <div className="my-2 border-t border-stone-100" />
                  <p className="px-2 py-1 text-[10px] font-medium uppercase tracking-wider text-stone-400">
                    所有状态
                  </p>
                  {TNR_STATUSES.filter((s) => s !== r.status && s !== nextStatus).map((s) => (
                    <button
                      key={s}
                      onClick={() => handleQuickUpdate(r, s)}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-stone-600 hover:bg-stone-50 transition-colors"
                    >
                      <span className={cn(
                        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium border',
                        getStatusColor(s)
                      )}>
                        {s}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-6" onClick={() => setOpenDropdown(null)}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-stone-800">TNR记录管理</h1>
          <p className="mt-1 text-sm text-stone-500">
            共 {tnrRecords.length} 条TNR记录，当前筛选 {filteredRecords.length} 条
          </p>
        </div>
        <Link
          to="/tnr/new"
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary-500 to-primary-600 px-5 py-2.5 text-sm font-medium text-white shadow-md shadow-primary-500/25 transition-all hover:shadow-lg hover:shadow-primary-500/30 active:scale-[0.98]"
        >
          <Plus className="h-4 w-4" />
          新建TNR记录
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {TNR_STATUSES.map((status) => {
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
              <div className="flex items-center justify-between">
                <span className={cn(
                  'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium border',
                  getStatusColor(status)
                )}>
                  {status}
                </span>
              </div>
              <p className="mt-3 text-2xl font-bold text-stone-800">{count}</p>
              <p className="mt-0.5 text-xs text-stone-500">条记录</p>
            </button>
          );
        })}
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
          {TNR_STATUSES.map((status) => (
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
              {status}
            </button>
          ))}
        </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              placeholder="按猫名/诱捕人/医生搜索..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 py-2.5 pl-10 pr-4 text-sm text-stone-700 placeholder:text-stone-400 focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
            />
          </div>

          <div>
            <select
              value={timeRange > 0 ? String(timeRange) : '0'}
              onChange={(e) => setTimeRange(Number(e.target.value))}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-4 py-2.5 text-sm text-stone-700 focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
            >
              {TIME_RANGES.map((t) => (
                <option key={t.label} value={t.days}>
                  <CalendarDays className="h-4 w-4" />
                  时间范围: {t.label}
                </option>
              ))}
            </select>
          </div>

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
            <select
              value={hospitalFilter}
              onChange={(e) => setHospitalFilter(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-4 py-2.5 text-sm text-stone-700 focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
            >
              <option value="all">医院筛选: 全部</option>
              {hospitals.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {filteredRecords.length === 0 ? (
        <EmptyState
          title="没有找到符合条件的TNR记录"
          description="尝试调整筛选条件，或者创建新的TNR记录"
          actionText="新建TNR记录"
          onAction={() => navigate('/tnr/new')}
        />
      ) : (
        <DataTable
          columns={columns}
          data={filteredRecords}
          emptyText="暂无TNR记录"
        />
      )}
    </div>
  );
}
