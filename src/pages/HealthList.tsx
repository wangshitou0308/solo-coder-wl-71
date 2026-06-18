import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  Plus,
  Cat as CatIcon,
  Stethoscope,
  AlertTriangle,
  Eye,
  Pencil,
  CheckCircle2,
  Filter,
  X,
  Baby,
  CalendarDays,
  Scissors,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useAppStore } from '@/store';
import { SEVERITY_LEVELS } from '@/constants';
import {
  formatDate,
  getBcsLevel,
  isHealthAbnormal,
  isKittenNeuterReady,
  getSeverityRank,
} from '@/utils/helpers';
import { cn } from '@/lib/utils';
import { StatCard } from '@/components/ui/StatCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import type { HealthRecord, Cat, Severity } from '@/types';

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

type SymptomType = '口炎' | '外伤' | '寄生虫' | '呼吸道' | '腹泻' | '其他';
type ResolveStatus = 'all' | '处理中' | '已解决';

const SYMPTOM_TYPES: SymptomType[] = ['口炎', '外伤', '寄生虫', '呼吸道', '腹泻', '其他'];

const SEVERITY_BORDER_COLORS: Record<Severity, string> = {
  '轻微': 'border-green-200 bg-green-50/50',
  '中等': 'border-amber-200 bg-amber-50/50',
  '严重': 'border-orange-200 bg-orange-50/50',
  '危急': 'border-red-300 bg-red-50/80',
};

const SEVERITY_DOT_COLORS: Record<Severity, string> = {
  '轻微': 'bg-green-500',
  '中等': 'bg-amber-500',
  '严重': 'bg-orange-500',
  '危急': 'bg-red-500',
};

function getSymptoms(record: HealthRecord): string[] {
  const symptoms: string[] = [];
  if (record.has_stomatitis) symptoms.push('口炎');
  if (record.has_injury) symptoms.push(record.injury_location ? `外伤(${record.injury_location})` : '外伤');
  if (record.has_parasites) symptoms.push('寄生虫');
  if (record.has_respiratory) symptoms.push('呼吸道');
  if (record.has_diarrhea) symptoms.push('腹泻');
  if (record.other_symptoms?.trim()) symptoms.push('其他');
  return symptoms;
}

function hasSymptomType(record: HealthRecord, type: SymptomType): boolean {
  switch (type) {
    case '口炎': return record.has_stomatitis;
    case '外伤': return record.has_injury;
    case '寄生虫': return record.has_parasites;
    case '呼吸道': return record.has_respiratory;
    case '腹泻': return record.has_diarrhea;
    case '其他': return !!record.other_symptoms?.trim();
  }
}

export default function HealthList() {
  const navigate = useNavigate();
  const { healthRecords, cats, users, resolveHealthRecord } = useAppStore();

  const [searchText, setSearchText] = useState('');
  const [severityFilter, setSeverityFilter] = useState<Severity | 'all'>('all');
  const [selectedSymptoms, setSelectedSymptoms] = useState<SymptomType[]>([]);
  const [resolveStatus, setResolveStatus] = useState<ResolveStatus>('all');
  const [showKittenOnly, setShowKittenOnly] = useState(false);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const stats = useMemo(() => {
    const catHealthMap = new Map<string, { latest: HealthRecord | null; abnormalUnresolved: number }>();
    cats.forEach((cat) => {
      catHealthMap.set(cat.id, { latest: null, abnormalUnresolved: 0 });
    });

    healthRecords.forEach((record) => {
      const entry = catHealthMap.get(record.cat_id);
      if (!entry) return;
      if (!entry.latest || new Date(record.record_date) > new Date(entry.latest.record_date)) {
        entry.latest = record;
      }
      if (isHealthAbnormal(record) && !record.is_resolved) {
        entry.abnormalUnresolved++;
      }
    });

    let normal = 0;
    let observing = 0;
    let treating = 0;
    let abnormalWarnings = 0;

    catHealthMap.forEach(({ latest, abnormalUnresolved }, catId) => {
      const cat = cats.find((c) => c.id === catId);
      if (!cat) return;

      if (abnormalUnresolved > 0) {
        abnormalWarnings++;
      }

      if (cat.status === '健康') {
        normal++;
      } else if (cat.status === '观察中') {
        observing++;
      } else if (cat.status === '治疗中') {
        treating++;
      }
    });

    return { normal, observing, treating, abnormalWarnings };
  }, [cats, healthRecords]);

  const pendingNeuterKittens = useMemo(() => {
    return cats.filter((cat) =>
      cat.is_kitten && isKittenNeuterReady(cat.expected_neuter_age_weeks, cat.is_neutered)
    );
  }, [cats]);

  const abnormalRecords = useMemo(() => {
    return healthRecords
      .filter((h) => isHealthAbnormal(h) && !h.is_resolved)
      .map((h) => {
        const cat = cats.find((c) => c.id === h.cat_id);
        const observer = users.find((u) => u.id === h.observer_id);
        return { ...h, cat, observer };
      })
      .sort((a, b) => getSeverityRank(b.severity) - getSeverityRank(a.severity));
  }, [healthRecords, cats, users]);

  const catMap = useMemo(() => {
    const map = new Map<string, Cat>();
    cats.forEach((c) => map.set(c.id, c));
    return map;
  }, [cats]);

  const userMap = useMemo(() => {
    const map = new Map<string, string>();
    users.forEach((u) => map.set(u.id, u.name));
    return map;
  }, [users]);

  const filteredRecords = useMemo(() => {
    return healthRecords.filter((record) => {
      const cat = catMap.get(record.cat_id);
      if (!cat) return false;

      if (searchText && !cat.name.toLowerCase().includes(searchText.toLowerCase())) {
        return false;
      }

      if (severityFilter !== 'all' && record.severity !== severityFilter) {
        return false;
      }

      if (selectedSymptoms.length > 0) {
        const hasMatch = selectedSymptoms.some((s) => hasSymptomType(record, s));
        if (!hasMatch) return false;
      }

      if (resolveStatus === '处理中' && record.is_resolved) return false;
      if (resolveStatus === '已解决' && !record.is_resolved) return false;

      if (showKittenOnly && !cat.is_kitten) return false;

      if (dateFrom) {
        if (new Date(record.record_date) < new Date(dateFrom)) return false;
      }
      if (dateTo) {
        if (new Date(record.record_date) > new Date(dateTo + 'T23:59:59')) return false;
      }

      return true;
    }).sort((a, b) => new Date(b.record_date).getTime() - new Date(a.record_date).getTime());
  }, [
    healthRecords,
    catMap,
    searchText,
    severityFilter,
    selectedSymptoms,
    resolveStatus,
    showKittenOnly,
    dateFrom,
    dateTo,
  ]);

  const toggleSymptom = (s: SymptomType) => {
    setSelectedSymptoms((prev) =>
      prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]
    );
  };

  const handleResolve = (id: string) => {
    resolveHealthRecord(id);
  };

  const columns: {
    key: string;
    title: string;
    width?: string;
    align?: 'left' | 'center' | 'right';
    render?: (row: HealthRecord) => React.ReactNode;
  }[] = [
    {
      key: 'record_date',
      title: '记录日期',
      width: '120px',
      render: (row: HealthRecord) => (
        <span className="text-sm font-medium text-stone-700">{formatDate(row.record_date)}</span>
      ),
    },
    {
      key: 'cat',
      title: '猫只',
      width: '180px',
      render: (row: HealthRecord) => {
        const cat = catMap.get(row.cat_id);
        if (!cat) return <span className="text-stone-400">-</span>;
        return (
          <Link
            to={`/cats/${cat.id}`}
            className="flex items-center gap-3 group"
          >
            <div
              className={cn(
                'flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br ring-2 ring-white shadow-sm',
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
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-stone-800 group-hover:text-primary-600">
                {cat.name}
              </p>
              <p className="truncate text-xs text-stone-500">{cat.color_pattern}</p>
            </div>
          </Link>
        );
      },
    },
    {
      key: 'body_condition_score',
      title: 'BCS体况',
      width: '130px',
      render: (row: HealthRecord) => {
        const bcs = getBcsLevel(row.body_condition_score);
        return (
          <div className="flex items-center gap-2">
            <span
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-sm font-bold text-white shadow-sm"
              style={{ backgroundColor: bcs.color }}
            >
              {row.body_condition_score}
            </span>
            <div>
              <p className="text-sm font-medium text-stone-700">{bcs.label}</p>
            </div>
          </div>
        );
      },
    },
    {
      key: 'symptoms',
      title: '症状',
      render: (row: HealthRecord) => {
        const symptoms = getSymptoms(row);
        if (symptoms.length === 0) {
          return <span className="text-xs text-stone-400">无异常症状</span>;
        }
        return (
          <div className="flex flex-wrap gap-1.5">
            {symptoms.map((s) => (
              <span
                key={s}
                className="inline-flex items-center rounded-full bg-stone-100 px-2.5 py-1 text-xs font-medium text-stone-700"
              >
                {s}
              </span>
            ))}
          </div>
        );
      },
    },
    {
      key: 'severity',
      title: '严重程度',
      width: '100px',
      render: (row: HealthRecord) => {
        const type =
          row.severity === '轻微'
            ? 'success'
            : row.severity === '中等'
            ? 'warning'
            : row.severity === '严重'
            ? 'warning'
            : 'danger';
        return <StatusBadge status={row.severity} type={type} />;
      },
    },
    {
      key: 'is_resolved',
      title: '处理状态',
      width: '100px',
      render: (row: HealthRecord) => (
        <StatusBadge
          status={row.is_resolved ? '已解决' : '处理中'}
          type={row.is_resolved ? 'success' : 'info'}
        />
      ),
    },
    {
      key: 'observer',
      title: '观察者',
      width: '100px',
      render: (row: HealthRecord) => (
        <span className="text-sm text-stone-600">{userMap.get(row.observer_id) || '-'}</span>
      ),
    },
    {
      key: 'actions',
      title: '操作',
      width: '160px',
      align: 'right',
      render: (row: HealthRecord) => (
        <div className="flex items-center justify-end gap-1">
          <button
            onClick={() => navigate(`/health/${row.id}`)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-stone-500 transition-colors hover:bg-primary-50 hover:text-primary-600"
            title="查看详情"
          >
            <Eye className="h-4 w-4" />
          </button>
          <button
            onClick={() => navigate(`/health/${row.id}/edit`)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-stone-500 transition-colors hover:bg-amber-50 hover:text-amber-600"
            title="编辑"
          >
            <Pencil className="h-4 w-4" />
          </button>
          {!row.is_resolved && (
            <button
              onClick={() => handleResolve(row.id)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-stone-500 transition-colors hover:bg-emerald-50 hover:text-emerald-600"
              title="标记已解决"
            >
              <CheckCircle2 className="h-4 w-4" />
            </button>
          )}
        </div>
      ),
    },
  ];

  const hasActiveFilters =
    searchText ||
    severityFilter !== 'all' ||
    selectedSymptoms.length > 0 ||
    resolveStatus !== 'all' ||
    showKittenOnly ||
    dateFrom ||
    dateTo;

  const resetFilters = () => {
    setSearchText('');
    setSeverityFilter('all');
    setSelectedSymptoms([]);
    setResolveStatus('all');
    setShowKittenOnly(false);
    setDateFrom('');
    setDateTo('');
  };

  const resolveSeverityOptions: Array<Severity | 'all'> = ['all', ...SEVERITY_LEVELS];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-stone-800">健康监测</h1>
          <p className="mt-1 text-sm text-stone-500">
            共 {healthRecords.length} 条记录，当前筛选 {filteredRecords.length} 条
          </p>
        </div>
        <Link
          to="/health/new"
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary-500 to-primary-600 px-5 py-2.5 text-sm font-medium text-white shadow-md shadow-primary-500/25 transition-all hover:shadow-lg hover:shadow-primary-500/30 active:scale-[0.98]"
        >
          <Plus className="h-4 w-4" />
          新建健康记录
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="正常猫只"
          value={stats.normal}
          icon={<CatIcon className="h-6 w-6" />}
          gradient="from-emerald-500 to-emerald-700"
        />
        <StatCard
          title="观察中"
          value={stats.observing}
          icon={<Eye className="h-6 w-6" />}
          gradient="from-blue-500 to-blue-700"
        />
        <StatCard
          title="治疗中"
          value={stats.treating}
          icon={<Stethoscope className="h-6 w-6" />}
          gradient="from-amber-500 to-amber-700"
        />
        <StatCard
          title="异常警告"
          value={stats.abnormalWarnings}
          icon={<AlertTriangle className="h-6 w-6" />}
          gradient="from-red-500 to-red-700"
        />
      </div>

      {pendingNeuterKittens.length > 0 && (
        <div className="flex items-center gap-3 rounded-2xl border border-pink-200 bg-gradient-to-r from-pink-50 to-rose-50 p-4">
          <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-pink-100">
            <Baby className="h-5 w-5 text-pink-600" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-pink-800">
              待绝育幼猫提醒
            </p>
            <p className="text-xs text-pink-600 mt-0.5">
              共 {pendingNeuterKittens.length} 只幼猫已达到绝育适龄（≥12周）：
              {pendingNeuterKittens.map((k, i) => (
                <span key={k.id} className="inline-flex ml-1">
                  {i > 0 && <span className="text-pink-400">、</span>}
                  <Link to={`/cats/${k.id}`} className="font-medium hover:underline">
                    {k.name}({k.expected_neuter_age_weeks}周)
                  </Link>
                </span>
              ))}
            </p>
          </div>
          <Link
            to="/tnr/new"
            className="inline-flex flex-shrink-0 items-center gap-1.5 rounded-lg bg-pink-500 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-pink-600"
          >
            <Scissors className="h-3.5 w-3.5" />
            安排绝育
          </Link>
        </div>
      )}

      <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-soft">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-medium text-stone-600">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-red-100">
              <AlertTriangle className="h-4 w-4 text-red-600" />
            </div>
            <span>异常提醒</span>
            <span className="inline-flex items-center justify-center rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700">
              {abnormalRecords.length}
            </span>
          </div>
          {abnormalRecords.length > 3 && (
            <div className="flex items-center gap-1">
              <button
                onClick={() => {
                  const container = document.getElementById('abnormal-scroll');
                  container?.scrollBy({ left: -320, behavior: 'smooth' });
                }}
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-stone-200 text-stone-500 transition-colors hover:bg-stone-50"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                onClick={() => {
                  const container = document.getElementById('abnormal-scroll');
                  container?.scrollBy({ left: 320, behavior: 'smooth' });
                }}
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-stone-200 text-stone-500 transition-colors hover:bg-stone-50"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>

        {abnormalRecords.length === 0 ? (
          <div className="flex items-center justify-center py-8 text-sm text-stone-400">
            <CheckCircle2 className="mr-2 h-5 w-5 text-emerald-400" />
            暂无异常记录，所有猫咪健康状态良好
          </div>
        ) : (
          <div
            id="abnormal-scroll"
            className="flex gap-4 overflow-x-auto pb-2 -mx-1 px-1 scrollbar-thin"
            style={{ scrollbarWidth: 'thin' }}
          >
            {abnormalRecords.map((record) => (
              <div
                key={record.id}
                className={cn(
                  'flex w-[300px] flex-shrink-0 flex-col rounded-xl border-2 p-4 transition-all hover:shadow-md',
                  SEVERITY_BORDER_COLORS[record.severity]
                )}
              >
                <div className="mb-3 flex items-start gap-3">
                  <div
                    className={cn(
                      'flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br ring-2 ring-white shadow-sm',
                      hashColor(record.cat?.name || 'cat')
                    )}
                  >
                    {record.cat?.photo_url ? (
                      <img
                        src={record.cat.photo_url}
                        alt={record.cat.name}
                        className="h-12 w-12 rounded-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.display = 'none';
                        }}
                      />
                    ) : (
                      <CatIcon className="h-6 w-6 text-white" strokeWidth={1.8} />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-bold text-stone-800">
                        {record.cat?.name || '-'}
                      </p>
                      {record.cat?.is_kitten && (
                        <Baby className="h-3.5 w-3.5 text-pink-500 flex-shrink-0" />
                      )}
                    </div>
                    <div className="mt-1 flex items-center gap-1.5">
                      <span className={cn('h-2 w-2 rounded-full', SEVERITY_DOT_COLORS[record.severity])} />
                      <span className={cn(
                        'text-xs font-semibold',
                        record.severity === '危急' ? 'text-red-700' :
                        record.severity === '严重' ? 'text-orange-700' :
                        record.severity === '中等' ? 'text-amber-700' : 'text-green-700'
                      )}>
                        {record.severity}
                      </span>
                    </div>
                  </div>
                </div>

                <p className="mb-2 line-clamp-2 text-xs text-stone-600 min-h-[32px]">
                  {getSymptoms(record).join('、') || record.other_symptoms || '常规检查'}
                  {record.treatment_plan && ` · ${record.treatment_plan.slice(0, 20)}`}
                </p>

                <div className="mb-3 flex items-center gap-1 text-xs text-stone-500">
                  <CalendarDays className="h-3 w-3" />
                  <span>{formatDate(record.record_date)}</span>
                  <span className="mx-1 text-stone-300">·</span>
                  <span>{record.observer?.name || '-'}</span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleResolve(record.id)}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-white border border-stone-200 px-2 py-1.5 text-xs font-medium text-stone-700 transition-colors hover:bg-emerald-50 hover:border-emerald-200 hover:text-emerald-700"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    标记已解决
                  </button>
                  <button
                    onClick={() => navigate(`/health/${record.id}`)}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-white border border-stone-200 px-2 py-1.5 text-xs font-medium text-stone-700 transition-colors hover:bg-primary-50 hover:border-primary-200 hover:text-primary-700"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    查看详情
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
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
              placeholder="搜索猫名..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 py-2.5 pl-10 pr-4 text-sm text-stone-700 placeholder:text-stone-400 focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
            />
          </div>

          <div>
            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value as Severity | 'all')}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-4 py-2.5 text-sm text-stone-700 focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
            >
              {resolveSeverityOptions.map((s) => (
                <option key={s} value={s}>
                  严重程度: {s === 'all' ? '全部' : s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="relative">
              <div className="flex flex-wrap gap-1 rounded-xl border border-stone-200 bg-stone-50 p-2 min-h-[42px]">
                {SYMPTOM_TYPES.map((s) => {
                  const active = selectedSymptoms.includes(s);
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => toggleSymptom(s)}
                      className={cn(
                        'rounded-lg px-2.5 py-1 text-xs font-medium transition-all',
                        active
                          ? 'bg-primary-500 text-white shadow-sm'
                          : 'bg-white text-stone-600 hover:bg-stone-100'
                      )}
                    >
                      {s}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div>
            <select
              value={resolveStatus}
              onChange={(e) => setResolveStatus(e.target.value as ResolveStatus)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-4 py-2.5 text-sm text-stone-700 focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
            >
              <option value="all">处理状态: 全部</option>
              <option value="处理中">处理中</option>
              <option value="已解决">已解决</option>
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

          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-full rounded-xl border border-stone-200 bg-stone-50 py-2.5 pl-9 pr-3 text-sm text-stone-700 focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
              />
            </div>
            <span className="text-stone-400">~</span>
            <div className="relative flex-1">
              <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-full rounded-xl border border-stone-200 bg-stone-50 py-2.5 pl-9 pr-3 text-sm text-stone-700 focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
              />
            </div>
          </div>

          {hasActiveFilters && (
            <button
              onClick={resetFilters}
              className="flex items-center justify-center gap-2 rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-sm text-stone-600 hover:bg-stone-50"
            >
              <X className="h-4 w-4" />
              重置筛选
            </button>
          )}
        </div>

        {selectedSymptoms.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-xs text-stone-500">已选症状:</span>
            {selectedSymptoms.map((s) => (
              <span
                key={s}
                className="inline-flex items-center gap-1 rounded-full bg-primary-50 px-3 py-1 text-xs font-medium text-primary-700"
              >
                {s}
                <button
                  onClick={() => toggleSymptom(s)}
                  className="text-primary-500 hover:text-primary-700"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {filteredRecords.length === 0 ? (
        <EmptyState
          title="没有找到符合条件的健康记录"
          description="尝试调整筛选条件，或者添加新的健康记录"
          actionText="新建健康记录"
          onAction={() => navigate('/health/new')}
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-soft">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-stone-200 bg-stone-50">
                  {columns.map((col) => (
                    <th
                      key={col.key}
                      style={col.width ? { width: col.width } : undefined}
                      className={cn(
                        'px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-stone-500',
                        col.align === 'center' && 'text-center',
                        col.align === 'right' && 'text-right',
                        !col.align && 'text-left'
                      )}
                    >
                      {col.title}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filteredRecords.map((row) => {
                  const isAbnormal = isHealthAbnormal(row) && !row.is_resolved;
                  return (
                    <tr
                      key={row.id}
                      className={cn(
                        'transition-colors hover:bg-primary-50/40',
                        isAbnormal && 'bg-red-50/60 hover:bg-red-50'
                      )}
                    >
                      {columns.map((col) => (
                        <td
                          key={col.key}
                          className={cn(
                            'px-5 py-4 text-sm text-stone-700',
                            col.align === 'center' && 'text-center',
                            col.align === 'right' && 'text-right',
                            !col.align && 'text-left'
                          )}
                        >
                          {col.render ? col.render(row) : ((row as unknown as Record<string, unknown>)[col.key] as React.ReactNode)}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
