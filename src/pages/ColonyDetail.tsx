import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  MapPin,
  Star,
  User,
  Edit3,
  Trash2,
  Cat as CatIcon,
  Scissors,
  Baby,
  AlertTriangle,
  Heart,
  HeartPulse,
  Syringe,
  Eye,
  Plus,
  CalendarDays,
  CalendarPlus,
  PlayCircle,
  Sun,
  Camera,
  ChevronRight,
  CheckCircle2,
  XCircle,
  Info,
  Clock,
} from 'lucide-react';
import { useAppStore } from '@/store';
import {
  getColonyStats,
  round,
  formatDate,
  sortByDate,
  isObservationDue,
  formatRelative,
  isHealthAbnormal,
  getBcsLevel,
  calculateAge,
} from '@/utils/helpers';
import { cn } from '@/lib/utils';
import { StatCard } from '@/components/ui/StatCard';
import { Timeline } from '@/components/ui/Timeline';
import { DataTable } from '@/components/ui/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import type {
  TnrStatus,
  HealthRecord,
  ObservationPlan,
  TnrRecord,
  Cat,
  CatStatus,
  Severity,
} from '@/types';

type TabType = 'cats' | 'tnr' | 'plans' | 'observations' | 'health';

const AVATAR_COLORS = [
  'from-orange-400 to-amber-500',
  'from-amber-400 to-yellow-500',
  'from-stone-400 to-stone-600',
  'from-slate-400 to-slate-600',
  'from-rose-400 to-pink-500',
  'from-sky-400 to-blue-500',
  'from-violet-400 to-purple-500',
  'from-emerald-400 to-green-500',
];

function hashColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

function tnrStatusToType(
  status: TnrStatus
): 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'accent' {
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

function catStatusToType(
  status: CatStatus
): 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'accent' {
  switch (status) {
    case '健康':
      return 'success';
    case '观察中':
      return 'info';
    case '治疗中':
      return 'warning';
    case '失踪':
      return 'danger';
    case '已领养':
      return 'accent';
    default:
      return 'neutral';
  }
}

function severityToType(
  severity: Severity
): 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'accent' {
  switch (severity) {
    case '轻微':
      return 'success';
    case '中等':
      return 'warning';
    case '严重':
      return 'accent';
    case '危急':
      return 'danger';
    default:
      return 'neutral';
  }
}

function getSymptomSummary(r: HealthRecord): string {
  const symptoms: string[] = [];
  if (r.has_stomatitis) symptoms.push('口炎');
  if (r.has_injury) symptoms.push(`外伤(${r.injury_location || '未知部位'})`);
  if (r.has_parasites) symptoms.push('寄生虫');
  if (r.has_respiratory) symptoms.push('呼吸道症状');
  if (r.has_diarrhea) symptoms.push('腹泻');
  if (r.other_symptoms && symptoms.length === 0) {
    symptoms.push(r.other_symptoms);
  } else if (r.other_symptoms) {
    symptoms.push(r.other_symptoms);
  }
  return symptoms.length > 0 ? symptoms.join('、') : '无异常';
}

export default function ColonyDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const {
    colonies,
    cats,
    users,
    tnrRecords,
    healthRecords,
    observationPlans,
    observationRecords,
    deleteColony,
  } = useAppStore();

  const [activeTab, setActiveTab] = useState<TabType>('cats');

  const colony = useMemo(
    () => colonies.find((c) => c.id === id),
    [colonies, id]
  );

  const manager = useMemo(
    () => users.find((u) => u.id === colony?.manager_id),
    [users, colony]
  );

  const stats = useMemo(() => {
    if (!colony)
      return {
        totalCats: 0,
        neuteredCount: 0,
        kittenCount: 0,
        sterilizationRate: 0,
        abnormalCount: 0,
      };
    return getColonyStats(colony.id, cats, healthRecords);
  }, [colony, cats, healthRecords]);

  const colonyCats = useMemo(
    () => cats.filter((c) => c.colony_id === id),
    [cats, id]
  );

  const colonyTnrRecords = useMemo(() => {
    const records = tnrRecords.filter((r) => r.colony_id === id);
    return sortByDate(records, 'trap_date', 'desc');
  }, [tnrRecords, id]);

  const colonyObservationPlans = useMemo(
    () =>
      sortByDate(
        observationPlans.filter((p) => p.colony_id === id),
        'next_due_date',
        'asc'
      ),
    [observationPlans, id]
  );

  const colonyObservationRecords = useMemo(() => {
    const records = observationRecords.filter((r) => r.colony_id === id);
    return sortByDate(records, 'observation_date', 'desc');
  }, [observationRecords, id]);

  const catIds = useMemo(() => colonyCats.map((c) => c.id), [colonyCats]);

  const colonyHealthRecords = useMemo(() => {
    const records = healthRecords.filter((h) => catIds.includes(h.cat_id));
    return sortByDate(records, 'record_date', 'desc');
  }, [healthRecords, catIds]);

  const catMap = useMemo(() => {
    const map = new Map<string, Cat>();
    cats.forEach((c) => map.set(c.id, c));
    return map;
  }, [cats]);

  const userMap = useMemo(() => {
    const map = new Map<string, (typeof users)[0]>();
    users.forEach((u) => map.set(u.id, u));
    return map;
  }, [users]);

  if (!colony) {
    return (
      <EmptyState
        title="群落不存在"
        description="未找到该群落档案，可能已被删除"
        actionText="返回群落列表"
        onAction={() => navigate('/colonies')}
      />
    );
  }

  const handleDelete = () => {
    if (window.confirm(`确定要删除群落「${colony.name}」吗？相关的猫只、TNR记录和观察计划也会被删除，此操作不可恢复。`)) {
      deleteColony(colony.id);
      navigate('/colonies');
    }
  };

  const tnrTimelineItems = colonyTnrRecords.map((r: TnrRecord) => {
    const trapper = userMap.get(r.trapper_id);
    const cat = catMap.get(r.cat_id);
    const descriptions: string[] = [];
    if (cat) descriptions.push(`猫只: ${cat.name}`);
    if (trapper) descriptions.push(`诱捕人: ${trapper.name}`);
    if (r.surgery_method) descriptions.push(`手术方式: ${r.surgery_method}`);
    if (r.release_notes) descriptions.push(r.release_notes);

    const dateStr = r.release_date || r.surgery_date || r.trap_date;

    return {
      date: formatDate(dateStr),
      title: `TNR #${r.id.slice(-3)} - ${r.status}`,
      description: descriptions.join(' | '),
      status: tnrStatusToType(r.status),
      statusText: r.status,
    };
  });

  const planColumns = [
    {
      key: 'plan_name',
      title: '计划名称',
      render: (p: ObservationPlan) => (
        <div className="flex items-center gap-2">
          <CalendarDays className="h-4 w-4 text-primary-500" />
          <span className="font-medium text-stone-800">{p.plan_name}</span>
          {!p.is_active && (
            <StatusBadge status="已停用" type="neutral" />
          )}
        </div>
      ),
    },
    {
      key: 'cycle_days',
      title: '周期',
      width: '100px',
      align: 'center' as const,
      render: (p: ObservationPlan) => (
        <span className="text-sm text-stone-600">每 {p.cycle_days} 天</span>
      ),
    },
    {
      key: 'next_due_date',
      title: '下次观察',
      width: '150px',
      align: 'center' as const,
      render: (p: ObservationPlan) => {
        const due = isObservationDue(p.next_due_date);
        return (
          <div className="flex flex-col items-center gap-1">
            <span className="text-sm font-medium text-stone-700">
              {formatDate(p.next_due_date)}
            </span>
            <StatusBadge
              status={due ? '已到期' : formatRelative(p.next_due_date)}
              type={due ? 'danger' : 'info'}
            />
          </div>
        );
      },
    },
    {
      key: 'observer_id',
      title: '负责人',
      width: '120px',
      align: 'center' as const,
      render: (p: ObservationPlan) => {
        const observer = userMap.get(p.observer_id);
        return (
          <div className="flex items-center justify-center gap-2">
            {observer?.avatar && (
              <img
                src={observer.avatar}
                alt={observer.name}
                className="h-6 w-6 rounded-full object-cover"
              />
            )}
            <span className="text-sm text-stone-700">
              {observer?.name || '-'}
            </span>
          </div>
        );
      },
    },
    {
      key: 'tasks',
      title: '任务内容',
      render: (p: ObservationPlan) => (
        <p className="line-clamp-2 text-sm text-stone-500">{p.tasks}</p>
      ),
    },
    {
      key: 'actions',
      title: '操作',
      width: '200px',
      align: 'right' as const,
      render: (p: ObservationPlan) => {
        const due = isObservationDue(p.next_due_date);
        return (
          <div className="flex items-center justify-end gap-2">
            <button
              onClick={() => navigate(`/observation-plans/${p.id}/edit`)}
              className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-600 transition-colors hover:bg-stone-50"
            >
              <Edit3 className="h-3 w-3" />
              编辑
            </button>
            {due && p.is_active && (
              <button
                onClick={() => navigate(`/observation-plans/${p.id}/execute`)}
                className="inline-flex items-center gap-1 rounded-lg bg-gradient-to-r from-primary-500 to-primary-600 px-3 py-1.5 text-xs font-medium text-white shadow-sm hover:shadow-md transition-all"
              >
                <PlayCircle className="h-3 w-3" />
                执行观察
              </button>
            )}
          </div>
        );
      },
    },
  ];

  const healthColumns = [
    {
      key: 'record_date',
      title: '日期',
      width: '110px',
      render: (r: HealthRecord) => formatDate(r.record_date),
    },
    {
      key: 'cat_id',
      title: '猫只',
      width: '100px',
      render: (r: HealthRecord) => {
        const cat = catMap.get(r.cat_id);
        return (
          <Link
            to={`/cats/${r.cat_id}`}
            className="inline-flex items-center gap-1 text-sm font-medium text-primary-600 hover:underline"
          >
            {cat?.name || '-'}
          </Link>
        );
      },
    },
    {
      key: 'body_condition_score',
      title: '体况',
      width: '90px',
      align: 'center' as const,
      render: (r: HealthRecord) => {
        const bcs = getBcsLevel(r.body_condition_score);
        return (
          <div className="flex items-center justify-center gap-1">
            <span
              className="inline-flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold text-white"
              style={{ backgroundColor: bcs.color }}
            >
              {bcs.score}
            </span>
            <span className="text-xs text-stone-500">{bcs.label}</span>
          </div>
        );
      },
    },
    {
      key: 'symptoms',
      title: '症状',
      render: (r: HealthRecord) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-sm text-stone-700">
            {getSymptomSummary(r)}
          </span>
          {isHealthAbnormal(r) && !r.is_resolved && (
            <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
          )}
        </div>
      ),
    },
    {
      key: 'severity',
      title: '严重度',
      width: '90px',
      align: 'center' as const,
      render: (r: HealthRecord) => (
        <StatusBadge status={r.severity} type={severityToType(r.severity)} />
      ),
    },
    {
      key: 'is_resolved',
      title: '状态',
      width: '90px',
      align: 'center' as const,
      render: (r: HealthRecord) =>
        r.is_resolved ? (
          <span className="inline-flex items-center gap-1 text-emerald-600">
            <CheckCircle2 className="h-4 w-4" />
            已解决
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 text-amber-600">
            <XCircle className="h-4 w-4" />
            处理中
          </span>
        ),
    },
  ];

  const tabs: { key: TabType; label: string; count: number }[] = [
    { key: 'cats', label: '猫只列表', count: stats.totalCats },
    { key: 'tnr', label: 'TNR历史', count: colonyTnrRecords.length },
    { key: 'plans', label: '观察计划', count: colonyObservationPlans.length },
    { key: 'observations', label: '观察记录', count: colonyObservationRecords.length },
    { key: 'health', label: '健康记录', count: colonyHealthRecords.length },
  ];

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-2xl border border-stone-200 shadow-soft">
        <div className="relative h-56 overflow-hidden">
          <img
            src={colony.cover_image}
            alt={colony.name}
            className="h-full w-full object-cover"
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = 'none';
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
        </div>
        <div className="absolute inset-x-0 top-0 flex items-start justify-between p-5">
          <button
            onClick={() => navigate('/colonies')}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/20 bg-white/10 text-white backdrop-blur-md transition-colors hover:bg-white/20"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-2">
            <Link
              to={`/colonies/${colony.id}/edit`}
              className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-sm font-medium text-white backdrop-blur-md transition-colors hover:bg-white/20"
            >
              <Edit3 className="h-4 w-4" />
              编辑
            </Link>
            <button
              onClick={handleDelete}
              className="inline-flex items-center gap-2 rounded-xl border border-red-400/30 bg-red-500/20 px-4 py-2 text-sm font-medium text-white backdrop-blur-md transition-colors hover:bg-red-500/30"
            >
              <Trash2 className="h-4 w-4" />
              删除
            </button>
          </div>
        </div>
        <div className="absolute inset-x-0 bottom-0 p-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold text-white drop-shadow-md">
                  {colony.name}
                </h1>
                {colony.is_focus && (
                  <div className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-1 text-xs font-bold text-white shadow-md">
                    <Star className="h-3 w-3 fill-white" />
                    重点群落
                  </div>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-4 text-sm text-white/80">
                <div className="flex items-center gap-1.5">
                  <MapPin className="h-4 w-4" />
                  <span>{colony.address}</span>
                </div>
                {manager && (
                  <div className="flex items-center gap-1.5">
                    <div className="relative">
                      <img
                        src={manager.avatar}
                        alt={manager.name}
                        className="h-5 w-5 rounded-full object-cover ring-2 ring-white/30"
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.display = 'none';
                        }}
                      />
                      {!manager.avatar && (
                        <div className="flex h-5 w-5 items-center justify-center rounded-full bg-white/20 text-white">
                          <User className="h-3 w-3" />
                        </div>
                      )}
                    </div>
                    <span>负责人: {manager.name}</span>
                  </div>
                )}
                <div className="flex items-center gap-1.5">
                  <Clock className="h-4 w-4" />
                  <span>观察周期: {colony.observation_cycle}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {colony.description && (
        <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-soft">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
              <Info className="h-5 w-5" />
            </div>
            <div className="flex-1">
              <h3 className="mb-1 text-sm font-bold text-stone-800">
                群落描述
              </h3>
              <p className="text-sm text-stone-600 leading-relaxed">
                {colony.description}
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="总猫数"
          value={stats.totalCats}
          icon={<CatIcon className="h-5 w-5" />}
          gradient="from-primary-500 to-indigo-700"
        />
        <StatCard
          title={`绝育率 (${stats.neuteredCount}/${stats.totalCats})`}
          value={`${round(stats.sterilizationRate, 0)}%`}
          icon={<Scissors className="h-5 w-5" />}
          gradient={
            stats.sterilizationRate >= 80
              ? 'from-emerald-500 to-teal-700'
              : stats.sterilizationRate >= 50
                ? 'from-amber-500 to-orange-700'
                : 'from-red-500 to-rose-700'
          }
        />
        <StatCard
          title="幼猫数"
          value={stats.kittenCount}
          icon={<Baby className="h-5 w-5" />}
          gradient="from-pink-500 to-rose-700"
        />
        <StatCard
          title="异常健康数"
          value={stats.abnormalCount}
          icon={<AlertTriangle className="h-5 w-5" />}
          gradient={
            stats.abnormalCount > 0
              ? 'from-amber-500 to-orange-700'
              : 'from-stone-500 to-slate-700'
          }
        />
      </div>

      <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-soft">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-1 rounded-xl bg-stone-100 p-1">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={cn(
                  'flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all',
                  activeTab === tab.key
                    ? 'bg-white text-primary-700 shadow-sm'
                    : 'text-stone-500 hover:text-stone-700'
                )}
              >
                {tab.label}
                <span
                  className={cn(
                    'inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-xs font-semibold',
                    activeTab === tab.key
                      ? 'bg-primary-100 text-primary-700'
                      : 'bg-stone-200 text-stone-600'
                  )}
                >
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/cats/new"
              className="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-4 py-2 text-sm font-medium text-stone-700 transition-colors hover:bg-stone-50"
            >
              <Plus className="h-4 w-4" />
              添加猫只
            </Link>
            <button className="inline-flex items-center gap-2 rounded-xl border border-primary-200 bg-primary-50 px-4 py-2 text-sm font-medium text-primary-700 transition-colors hover:bg-primary-100">
              <Syringe className="h-4 w-4" />
              发起TNR
            </button>
            <button className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary-500 to-primary-600 px-4 py-2 text-sm font-medium text-white shadow-md shadow-primary-500/25 transition-all hover:shadow-lg hover:shadow-primary-500/30">
              <Eye className="h-4 w-4" />
              记录观察
            </button>
          </div>
        </div>

        {activeTab === 'cats' && (
          <div>
            {colonyCats.length === 0 ? (
              <EmptyState
                title="该群落暂无猫只"
                description="添加第一只猫只档案，开始记录管理"
                actionText="添加猫只"
                onAction={() => navigate('/cats/new')}
                icon={<CatIcon className="h-10 w-10 text-primary-400" />}
              />
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                {colonyCats.map((cat) => {
                  const displayAge = cat.is_kitten
                    ? `${Math.round(cat.estimated_age_months * 4.3)}周幼猫`
                    : calculateAge(cat.estimated_age_months).replace(
                        '（幼猫）',
                        ''
                      );

                  return (
                    <Link
                      key={cat.id}
                      to={`/cats/${cat.id}`}
                      className="group rounded-xl border border-stone-200 bg-stone-50/50 p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-primary-200 hover:bg-white hover:shadow-md"
                    >
                      <div className="mb-3 flex items-center gap-3">
                        <div
                          className={cn(
                            'flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br shadow-md ring-2 ring-white',
                            hashColor(cat.name)
                          )}
                        >
                          {cat.photo_url ? (
                            <img
                              src={cat.photo_url}
                              alt={cat.name}
                              className="h-14 w-14 rounded-full object-cover"
                              onError={(e) => {
                                (e.target as HTMLImageElement).style.display =
                                  'none';
                              }}
                            />
                          ) : (
                            <CatIcon
                              className="h-7 w-7 text-white"
                              strokeWidth={1.8}
                            />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="truncate font-bold text-stone-800 group-hover:text-primary-600">
                            {cat.name}
                          </h4>
                          <p className="truncate text-xs text-stone-500">
                            {displayAge}
                          </p>
                        </div>
                      </div>

                      <div className="mb-2 flex flex-wrap items-center gap-1">
                        <span className="inline-flex items-center rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-medium text-stone-700">
                          {cat.color_pattern}
                        </span>
                        <span
                          className={cn(
                            'inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[10px] font-medium',
                            cat.gender === '公'
                              ? 'bg-sky-50 text-sky-700'
                              : cat.gender === '母'
                                ? 'bg-rose-50 text-rose-700'
                                : 'bg-stone-100 text-stone-600'
                          )}
                        >
                          {cat.gender === '公'
                            ? '♂'
                            : cat.gender === '母'
                              ? '♀'
                              : '?'}
                          {cat.gender}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1">
                        <StatusBadge
                          status={cat.status}
                          type={catStatusToType(cat.status)}
                        />
                        {cat.is_neutered && (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700">
                            <Scissors className="h-2.5 w-2.5" />
                            绝育
                          </span>
                        )}
                        {cat.is_kitten && (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-pink-50 px-2 py-0.5 text-[10px] font-medium text-pink-700">
                            <Baby className="h-2.5 w-2.5" />
                            幼猫
                          </span>
                        )}
                      </div>

                      <div className="mt-3 flex items-center justify-end text-xs text-stone-400 transition-colors group-hover:text-primary-500">
                        <span>查看详情</span>
                        <ChevronRight className="h-3 w-3" />
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'tnr' && (
          <div>
            {tnrTimelineItems.length === 0 ? (
              <EmptyState
                title="暂无TNR记录"
                description="该群落尚未进行过TNR操作"
                icon={<Syringe className="h-10 w-10 text-violet-400" />}
              />
            ) : (
              <Timeline items={tnrTimelineItems} />
            )}
          </div>
        )}

        {activeTab === 'plans' && (
          <div className="space-y-4">
            <div className="flex justify-end">
              <Link
                to={`/observation-plans/new?colonyId=${colony.id}`}
                className="inline-flex items-center gap-2 rounded-xl border border-primary-200 bg-primary-50 px-4 py-2 text-sm font-medium text-primary-700 transition-colors hover:bg-primary-100"
              >
                <Plus className="h-4 w-4" />
                添加观察计划
              </Link>
            </div>
            <DataTable
              columns={planColumns}
              data={colonyObservationPlans}
              emptyText="暂无观察计划"
            />
          </div>
        )}

        {activeTab === 'observations' && (
          <div className="space-y-4">
            <div className="flex justify-end gap-2">
              <button className="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-4 py-2 text-sm font-medium text-stone-700 transition-colors hover:bg-stone-50">
                <Camera className="h-4 w-4" />
                上传照片
              </button>
              <Link
                to="/observation-plans/new"
                className="inline-flex items-center gap-2 rounded-xl border border-primary-200 bg-primary-50 px-4 py-2 text-sm font-medium text-primary-700 transition-colors hover:bg-primary-100"
              >
                <CalendarPlus className="h-4 w-4" />
                新建观察计划
              </Link>
              <button className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary-500 to-primary-600 px-4 py-2 text-sm font-medium text-white shadow-md shadow-primary-500/25 transition-all hover:shadow-lg hover:shadow-primary-500/30">
                <Eye className="h-4 w-4" />
                记录观察
              </button>
            </div>

            {colonyObservationRecords.length === 0 ? (
              <EmptyState
                title="暂无观察记录"
                description="该群落尚未进行过观察记录，开始第一次观察吧"
                icon={<Eye className="h-10 w-10 text-primary-400" />}
              />
            ) : (
              <div className="space-y-4">
                {colonyObservationRecords.map((record) => {
                  const observer = userMap.get(record.observer_id);
                  const plan = record.observation_plan_id
                    ? observationPlans.find((p) => p.id === record.observation_plan_id)
                    : null;

                  const abnormalCount = record.abnormal_cats?.length || 0;

                  return (
                    <div
                      key={record.id}
                      className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
                        <div className="flex items-start gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary-500 to-primary-600 text-white shadow-md">
                            <Eye className="h-5 w-5" />
                          </div>
                          <div>
                            <h4 className="font-bold text-stone-800">
                              {plan ? plan.plan_name : '临时观察记录'}
                            </h4>
                            <div className="flex flex-wrap items-center gap-3 mt-1 text-xs text-stone-500">
                              <span className="inline-flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                {formatDate(record.observation_date)}
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <User className="h-3 w-3" />
                                {observer?.name || '-'}
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <Sun className="h-3 w-3" />
                                {record.weather || '-'}
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <StatusBadge
                            status={`现场${record.cat_count_seen || 0}只`}
                            type="info"
                          />
                          {abnormalCount > 0 && (
                            <StatusBadge
                              status={`${abnormalCount}只异常`}
                              type="warning"
                            />
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                        <div className="rounded-xl border border-stone-100 bg-stone-50 p-3">
                          <div className="text-xs font-semibold text-stone-500 mb-1">猫只统计</div>
                          <div className="text-2xl font-bold text-stone-800">
                            {record.cat_count_seen || 0}
                            <span className="text-sm font-normal text-stone-500 ml-1">
                              / {record.cat_count_expected || '?'} 只
                            </span>
                          </div>
                        </div>
                        <div className="rounded-xl border border-stone-100 bg-stone-50 p-3">
                          <div className="text-xs font-semibold text-stone-500 mb-1">天气</div>
                          <div className="text-xl font-bold text-stone-800">
                            {record.weather || '未记录'}
                          </div>
                        </div>
                      </div>

                      {record.notes && (
                        <div className="mb-4 rounded-xl border border-primary-100 bg-primary-50/50 p-4">
                          <div className="text-xs font-semibold text-primary-600 mb-2">观察备注</div>
                          <p className="text-sm text-stone-700 leading-relaxed whitespace-pre-wrap">
                            {record.notes}
                          </p>
                        </div>
                      )}

                      {record.abnormal_cats && record.abnormal_cats.length > 0 && (
                        <div className="mb-4">
                          <div className="text-xs font-semibold text-stone-500 mb-2 flex items-center gap-1">
                            <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
                            异常猫只记录（{record.abnormal_cats.length}只）
                          </div>
                          <div className="space-y-2">
                            {record.abnormal_cats.map((abn, idx) => (
                              <div
                                key={idx}
                                className="rounded-xl border border-amber-200 bg-amber-50/50 p-3 flex items-start gap-3"
                              >
                                {abn.photo_url && (
                                  <img
                                    src={abn.photo_url}
                                    alt={abn.cat_name}
                                    className="h-12 w-12 rounded-lg object-cover flex-shrink-0"
                                  />
                                )}
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2 mb-1">
                                    <span className="font-medium text-amber-900 text-sm">
                                      {abn.cat_name || '未知猫只'}
                                    </span>
                                    {abn.cat_id && (
                                      <Link
                                        to={`/cats/${abn.cat_id}`}
                                        className="text-xs text-primary-600 hover:underline"
                                      >
                                        查看猫档案
                                      </Link>
                                    )}
                                  </div>
                                  <p className="text-xs text-amber-800">
                                    {abn.description}
                                  </p>
                                </div>
                                <div className="flex flex-col gap-1.5">
                                  <Link
                                    to={`/health/new?catId=${abn.cat_id || ''}`}
                                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[10px] font-medium text-white hover:bg-emerald-700"
                                  >
                                    <Heart className="h-3 w-3" />
                                    创建健康记录
                                  </Link>
                                  {!abn.cat_id && (
                                    <Link
                                      to={`/cats/new?colonyId=${colony?.id}&name=${encodeURIComponent(abn.cat_name)}`}
                                      className="inline-flex items-center gap-1 rounded-lg bg-primary-600 px-2.5 py-1 text-[10px] font-medium text-white hover:bg-primary-700"
                                    >
                                      <Plus className="h-3 w-3" />
                                      新建猫档案
                                    </Link>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {record.photos && record.photos.length > 0 && (
                        <div>
                          <div className="text-xs font-semibold text-stone-500 mb-2">现场照片</div>
                          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                            {record.photos.map((photo, idx) => (
                              <img
                                key={idx}
                                src={photo}
                                alt={`现场照片${idx + 1}`}
                                className="aspect-square rounded-xl object-cover border border-stone-200"
                              />
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'health' && (
          <div>
            {colonyHealthRecords.length === 0 ? (
              <EmptyState
                title="暂无健康记录"
                description="该群落的猫只尚未有健康检查记录"
                icon={<HeartPulse className="h-10 w-10 text-emerald-400" />}
              />
            ) : (
              <DataTable
                columns={healthColumns}
                data={colonyHealthRecords}
                emptyText="暂无健康记录"
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
}
