import { useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Cat as CatIcon,
  Scissors,
  CalendarDays,
  MapPin,
  Edit3,
  Stethoscope,
  Baby,
  AlertTriangle,
  HeartPulse,
  Syringe,
  Home,
  CheckCircle2,
  XCircle,
  PawPrint,
  Info,
} from 'lucide-react';
import { useAppStore } from '@/store';
import { BCS_LEVELS } from '@/constants';
import {
  calculateAge,
  formatDate,
  formatDateTime,
  getStatusColor,
  isHealthAbnormal,
  sortByDate,
  getBcsLevel,
  isKittenNeuterReady,
} from '@/utils/helpers';
import { cn } from '@/lib/utils';
import { StatCard } from '@/components/ui/StatCard';
import { Timeline } from '@/components/ui/Timeline';
import { DataTable } from '@/components/ui/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import type { ColorPattern, Gender, TnrStatus, Severity, HealthRecord } from '@/types';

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

function severityToType(severity: Severity): 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'accent' {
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

export default function CatDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { cats, colonies, tnrRecords, healthRecords, users } = useAppStore();

  const cat = useMemo(() => cats.find((c) => c.id === id), [cats, id]);
  const colony = useMemo(
    () => colonies.find((c) => c.id === cat?.colony_id),
    [colonies, cat]
  );

  const catTnrRecords = useMemo(() => {
    const records = tnrRecords.filter((r) => r.cat_id === id);
    return sortByDate(records, 'trap_date', 'desc');
  }, [tnrRecords, id]);

  const catHealthRecords = useMemo(() => {
    const records = healthRecords.filter((r) => r.cat_id === id);
    return sortByDate(records, 'record_date', 'desc');
  }, [healthRecords, id]);

  const abnormalCount = useMemo(
    () => catHealthRecords.filter((r) => isHealthAbnormal(r) && !r.is_resolved).length,
    [catHealthRecords]
  );

  const neuterReady = useMemo(() => {
    if (!cat) return false;
    return isKittenNeuterReady(cat.expected_neuter_age_weeks, cat.is_neutered);
  }, [cat]);

  if (!cat) {
    return (
      <EmptyState
        title="猫只不存在"
        description="未找到该猫只档案，可能已被删除"
        actionText="返回猫只列表"
        onAction={() => navigate('/cats')}
      />
    );
  }

  const displayAge = cat.is_kitten
    ? `${Math.round(cat.estimated_age_months * 4.3)}周龄（幼猫）`
    : calculateAge(cat.estimated_age_months);

  const timelineItems = catTnrRecords.map((r) => {
    const trapper = users.find((u) => u.id === r.trapper_id);
    const descriptions: string[] = [];
    if (trapper) descriptions.push(`诱捕人: ${trapper.name}`);
    if (r.surgery_method) descriptions.push(`手术方式: ${r.surgery_method}`);
    if (r.has_ear_tip) descriptions.push(`剪耳: ${r.ear_tip_side || '已剪'}`);
    if (r.vaccines.length > 0) descriptions.push(`疫苗: ${r.vaccines.join('、')}`);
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

  const healthColumns = [
    {
      key: 'record_date',
      title: '日期',
      width: '120px',
      render: (r: HealthRecord) => formatDate(r.record_date),
    },
    {
      key: 'body_condition_score',
      title: '体况评分',
      width: '120px',
      align: 'center' as const,
      render: (r: HealthRecord) => {
        const bcs = getBcsLevel(r.body_condition_score);
        return (
          <div className="flex items-center justify-center gap-2">
            <span
              className="inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold text-white"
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
          <span className="text-sm text-stone-700">{getSymptomSummary(r)}</span>
          {isHealthAbnormal(r) && !r.is_resolved && (
            <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
          )}
        </div>
      ),
    },
    {
      key: 'severity',
      title: '严重程度',
      width: '100px',
      align: 'center' as const,
      render: (r: HealthRecord) => (
        <StatusBadge status={r.severity} type={severityToType(r.severity)} />
      ),
    },
    {
      key: 'is_resolved',
      title: '处理状态',
      width: '100px',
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

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate('/cats')}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-stone-200 bg-white text-stone-600 transition-colors hover:bg-stone-50"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="flex-1">
          <nav className="flex items-center gap-2 text-xs text-stone-500">
            <Link to="/cats" className="hover:text-primary-600">
              猫只档案
            </Link>
            <span>/</span>
            <span className="text-stone-700">{cat.name}</span>
          </nav>
          <h1 className="mt-0.5 text-xl font-bold text-stone-800">猫只详情</h1>
        </div>
      </div>

      {cat.is_kitten && !cat.is_neutered && (
        <div
          className={cn(
            'rounded-2xl border p-5 shadow-soft',
            neuterReady
              ? 'border-red-200 bg-gradient-to-r from-red-50 to-orange-50'
              : 'border-pink-200 bg-gradient-to-r from-pink-50 to-rose-50'
          )}
        >
          <div className="flex items-start gap-4">
            <div
              className={cn(
                'flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl',
                neuterReady ? 'bg-red-100 text-red-600' : 'bg-pink-100 text-pink-600'
              )}
            >
              <Baby className="h-6 w-6" />
            </div>
            <div className="flex-1">
              <h3
                className={cn(
                  'text-sm font-bold',
                  neuterReady ? 'text-red-800' : 'text-pink-800'
                )}
              >
                {neuterReady ? '已达到绝育适龄，建议尽快安排TNR' : '幼猫绝育提醒'}
              </h3>
              <p
                className={cn(
                  'mt-1 text-xs',
                  neuterReady ? 'text-red-600' : 'text-pink-600'
                )}
              >
                当前
                {cat.expected_neuter_age_weeks
                  ? `预计绝育周龄: ${cat.expected_neuter_age_weeks}周`
                  : '未设置预计绝育周龄'}
                {neuterReady && '（已满12周，可进行绝育手术）'}
              </p>
            </div>
            {neuterReady && (
              <span className="inline-flex items-center gap-1 rounded-full bg-red-500 px-3 py-1 text-xs font-medium text-white">
                <AlertTriangle className="h-3 w-3" />
                紧急
              </span>
            )}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-soft lg:col-span-1">
          <div className="flex flex-col items-center text-center">
            <div className="relative mb-4">
              <div
                className={cn(
                  'flex h-32 w-32 items-center justify-center rounded-full bg-gradient-to-br shadow-xl ring-8 ring-white',
                  hashColor(cat.name)
                )}
              >
                {cat.photo_url ? (
                  <img
                    src={cat.photo_url}
                    alt={cat.name}
                    className="h-32 w-32 rounded-full object-cover"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = 'none';
                    }}
                  />
                ) : (
                  <CatIcon className="h-16 w-16 text-white" strokeWidth={1.5} />
                )}
              </div>
              {cat.is_ear_tipped && (
                <div className="absolute -right-2 bottom-2 flex h-10 w-10 items-center justify-center rounded-full bg-amber-400 text-white shadow-lg ring-4 ring-white">
                  <Scissors className="h-5 w-5" strokeWidth={2.2} />
                </div>
              )}
            </div>

            <h2 className="text-2xl font-bold text-stone-800">{cat.name}</h2>
            <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
              <span className="inline-flex items-center rounded-full bg-stone-100 px-3 py-1 text-xs font-medium text-stone-700">
                {cat.color_pattern as ColorPattern}
              </span>
              <span
                className={cn(
                  'inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium',
                  (cat.gender as Gender) === '公'
                    ? 'bg-sky-50 text-sky-700'
                    : (cat.gender as Gender) === '母'
                    ? 'bg-rose-50 text-rose-700'
                    : 'bg-stone-100 text-stone-600'
                )}
              >
                {(cat.gender as Gender) === '公' ? '♂' : (cat.gender as Gender) === '母' ? '♀' : '?'}
                {cat.gender}
              </span>
              {cat.is_kitten && (
                <span className="inline-flex items-center gap-1 rounded-full bg-pink-50 px-3 py-1 text-xs font-medium text-pink-700">
                  <Baby className="h-3 w-3" />
                  幼猫
                </span>
              )}
            </div>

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
              className="mt-3"
            />
          </div>

          <div className="mt-6 space-y-3 border-t border-stone-100 pt-6">
            <div className="flex items-center justify-between border-b border-stone-50 pb-3">
              <span className="text-sm text-stone-500">年龄</span>
              <span className="text-sm font-medium text-stone-800">{displayAge}</span>
            </div>
            <div className="flex items-center justify-between border-b border-stone-50 pb-3">
              <span className="text-sm text-stone-500">预估月龄</span>
              <span className="text-sm font-medium text-stone-800">
                {cat.estimated_age_months} 月
              </span>
            </div>
            <div className="flex items-center justify-between border-b border-stone-50 pb-3">
              <span className="text-sm text-stone-500">首次发现</span>
              <span className="text-sm font-medium text-stone-800">
                {formatDate(cat.first_seen)}
              </span>
            </div>
            <div className="flex items-center justify-between border-b border-stone-50 pb-3">
              <span className="text-sm text-stone-500">绝育状态</span>
              <span
                className={cn(
                  'inline-flex items-center gap-1 text-sm font-medium',
                  cat.is_neutered ? 'text-emerald-600' : 'text-amber-600'
                )}
              >
                {cat.is_neutered ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : (
                  <XCircle className="h-4 w-4" />
                )}
                {cat.is_neutered ? '已绝育' : '未绝育'}
              </span>
            </div>
            <div className="flex items-center justify-between border-b border-stone-50 pb-3">
              <span className="text-sm text-stone-500">剪耳标记</span>
              <span
                className={cn(
                  'inline-flex items-center gap-1 text-sm font-medium',
                  cat.is_ear_tipped ? 'text-amber-600' : 'text-stone-500'
                )}
              >
                {cat.is_ear_tipped ? (
                  <Scissors className="h-4 w-4" />
                ) : (
                    <XCircle className="h-4 w-4" />
                  )}
                {cat.is_ear_tipped ? '已剪耳' : '未剪耳'}
              </span>
            </div>
            {colony && (
              <div className="flex items-start justify-between gap-4 border-b border-stone-50 pb-3">
                <span className="flex items-center gap-1 text-sm text-stone-500">
                  <MapPin className="h-4 w-4" />
                  所属群落
                </span>
                <Link
                  to={`/colonies/${colony.id}`}
                  className="text-right text-sm font-medium text-primary-600 hover:underline"
                >
                  {colony.name}
                </Link>
              </div>
            )}
            {cat.identifying_features && (
              <div className="pt-2">
                <div className="mb-2 flex items-center gap-1 text-sm text-stone-500">
                  <Info className="h-4 w-4" />
                  识别特征
                </div>
                <p className="rounded-xl bg-stone-50 p-3 text-sm text-stone-700">
                  {cat.identifying_features}
                </p>
              </div>
            )}
          </div>

          <div className="mt-6 space-y-3">
            <Link
              to={`/cats/${cat.id}/edit`}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-stone-200 bg-white py-2.5 text-sm font-medium text-stone-700 transition-colors hover:bg-stone-50"
            >
              <Edit3 className="h-4 w-4" />
              编辑档案
            </Link>
            <button
              onClick={() => navigate(`/tnr/new?catId=${cat.id}`)}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-primary-500 to-primary-600 py-2.5 text-sm font-medium text-white shadow-md shadow-primary-500/25 transition-all hover:shadow-lg hover:shadow-primary-500/30"
            >
              <Syringe className="h-4 w-4" />
              发起TNR
            </button>
            <button
              onClick={() => navigate(`/health/new?catId=${cat.id}`)}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-primary-200 bg-primary-50 py-2.5 text-sm font-medium text-primary-700 transition-colors hover:bg-primary-100"
            >
              <Stethoscope className="h-4 w-4" />
              记录健康检查
            </button>
          </div>
        </div>

        <div className="space-y-6 lg:col-span-2">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
            <StatCard
              title="TNR次数"
              value={catTnrRecords.length}
              icon={<Syringe className="h-5 w-5" />}
              gradient="from-violet-500 to-purple-700"
            />
            <StatCard
              title="健康记录"
              value={catHealthRecords.length}
              icon={<HeartPulse className="h-5 w-5" />}
              gradient="from-emerald-500 to-teal-700"
            />
            <StatCard
              title="异常记录"
              value={abnormalCount}
              icon={<AlertTriangle className="h-5 w-5" />}
              gradient={
                abnormalCount > 0
                  ? 'from-amber-500 to-orange-700'
                  : 'from-stone-500 to-slate-700'
              }
            />
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-soft">
            <div className="mb-5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                  <Syringe className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-stone-800">TNR时间线</h3>
                  <p className="text-xs text-stone-500">该猫只的所有TNR操作记录</p>
                </div>
              </div>
              <span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-medium text-violet-700">
                {catTnrRecords.length} 条记录
              </span>
            </div>

            {catTnrRecords.length === 0 ? (
              <EmptyState
                title="暂无TNR记录"
                description="该猫只尚未进行过TNR操作"
                className="py-8"
                icon={<PawPrint className="h-10 w-10 text-violet-400" />}
              />
            ) : (
              <Timeline items={timelineItems} />
            )}
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-soft">
            <div className="mb-5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <HeartPulse className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-stone-800">健康记录</h3>
                  <p className="text-xs text-stone-500">历史健康检查记录</p>
                </div>
              </div>
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
                {catHealthRecords.length} 条记录
              </span>
            </div>

            <DataTable
              columns={healthColumns}
              data={catHealthRecords}
              emptyText="暂无健康记录"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
