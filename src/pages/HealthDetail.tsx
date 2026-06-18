import { useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Cat as CatIcon,
  CalendarDays,
  User,
  Stethoscope,
  Pencil,
  CheckCircle2,
  AlertTriangle,
  HeartPulse,
  Pill,
  FileText,
  Baby,
  Info,
} from 'lucide-react';
import { useAppStore } from '@/store';
import { BCS_LEVELS } from '@/constants';
import {
  formatDate,
  getBcsLevel,
  isHealthAbnormal,
} from '@/utils/helpers';
import { cn } from '@/lib/utils';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import type { HealthRecord } from '@/types';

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
];

function hashColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

function getSymptoms(record: HealthRecord): { label: string; color: string }[] {
  const symptoms: { label: string; color: string }[] = [];
  if (record.has_stomatitis) symptoms.push({ label: '口炎', color: 'bg-rose-50 text-rose-700 border-rose-200' });
  if (record.has_injury) symptoms.push({ label: record.injury_location ? `外伤(${record.injury_location})` : '外伤', color: 'bg-orange-50 text-orange-700 border-orange-200' });
  if (record.has_parasites) symptoms.push({ label: '寄生虫', color: 'bg-amber-50 text-amber-700 border-amber-200' });
  if (record.has_respiratory) symptoms.push({ label: '呼吸道症状', color: 'bg-sky-50 text-sky-700 border-sky-200' });
  if (record.has_diarrhea) symptoms.push({ label: '腹泻', color: 'bg-lime-50 text-lime-700 border-lime-200' });
  if (record.other_symptoms?.trim()) symptoms.push({ label: '其他症状', color: 'bg-stone-50 text-stone-700 border-stone-200' });
  return symptoms;
}

export default function HealthDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { healthRecords, cats, users, resolveHealthRecord } = useAppStore();

  const record = useMemo(() => healthRecords.find((r) => r.id === id), [healthRecords, id]);
  const cat = useMemo(() => cats.find((c) => c.id === record?.cat_id), [cats, record]);
  const observer = useMemo(() => users.find((u) => u.id === record?.observer_id), [users, record]);

  const isAbnormal = useMemo(() => {
    if (!record) return false;
    return isHealthAbnormal(record) && !record.is_resolved;
  }, [record]);

  const bcsLevel = useMemo(() => {
    if (!record) return BCS_LEVELS[4];
    return getBcsLevel(record.body_condition_score);
  }, [record]);

  const symptoms = useMemo(() => {
    if (!record) return [];
    return getSymptoms(record);
  }, [record]);

  if (!record) {
    return (
      <EmptyState
        title="健康记录不存在"
        description="未找到该健康记录，可能已被删除"
        actionText="返回健康列表"
        onAction={() => navigate('/health')}
      />
    );
  }

  const severityType =
    record.severity === '轻微'
      ? 'success'
      : record.severity === '中等'
      ? 'warning'
      : record.severity === '严重'
      ? 'warning'
      : 'danger';

  const handleResolve = () => {
    resolveHealthRecord(record.id);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate('/health')}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-stone-200 bg-white text-stone-600 transition-colors hover:bg-stone-50"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="flex-1">
          <nav className="flex items-center gap-2 text-xs text-stone-500">
            <Link to="/health" className="hover:text-primary-600">
              健康监测
            </Link>
            <span>/</span>
            <span className="text-stone-700">记录详情</span>
          </nav>
          <h1 className="mt-0.5 text-xl font-bold text-stone-800">健康记录详情</h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate(`/health/${record.id}/edit`)}
            className="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-4 py-2 text-sm font-medium text-stone-700 transition-colors hover:bg-stone-50"
          >
            <Pencil className="h-4 w-4" />
            编辑
          </button>
          {!record.is_resolved && (
            <button
              onClick={handleResolve}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-md shadow-emerald-500/25 transition-all hover:shadow-lg hover:shadow-emerald-500/30 active:scale-[0.98]"
            >
              <CheckCircle2 className="h-4 w-4" />
              标记已解决
            </button>
          )}
        </div>
      </div>

      {isAbnormal && (
        <div className="flex items-start gap-3 rounded-2xl border-2 border-red-200 bg-gradient-to-r from-red-50 to-rose-50 p-4">
          <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-red-100">
            <AlertTriangle className="h-5 w-5 text-red-600" />
          </div>
          <div>
            <p className="text-sm font-semibold text-red-800">健康异常提醒</p>
            <p className="mt-1 text-xs text-red-600">
              该记录被判定为异常健康状态，需要密切关注和跟进处理。
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-soft">
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary-500 to-primary-600 text-white">
                <HeartPulse className="h-5 w-5" />
              </div>
              <h2 className="text-base font-bold text-stone-800">基本信息</h2>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div className="flex items-center gap-4 rounded-xl border border-stone-100 bg-stone-50 p-4">
                <Link to={`/cats/${cat?.id}`} className="group">
                  <div
                    className={cn(
                      'flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br ring-2 ring-white shadow-md group-hover:ring-primary-200 transition-all',
                      hashColor(cat?.name || 'cat')
                    )}
                  >
                    {cat?.photo_url ? (
                      <img
                        src={cat.photo_url}
                        alt={cat.name}
                        className="h-14 w-14 rounded-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.display = 'none';
                        }}
                      />
                    ) : (
                      <CatIcon className="h-7 w-7 text-white" strokeWidth={1.8} />
                    )}
                  </div>
                </Link>
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-stone-500">关联猫只</p>
                  <Link
                    to={`/cats/${cat?.id}`}
                    className="mt-0.5 flex items-center gap-1.5 text-base font-bold text-stone-800 hover:text-primary-600"
                  >
                    {cat?.name || '-'}
                    {cat?.is_kitten && <Baby className="h-4 w-4 text-pink-500" />}
                  </Link>
                  <p className="mt-0.5 text-xs text-stone-500">{cat?.color_pattern} · {cat?.gender}</p>
                </div>
              </div>

              <div className="flex items-center gap-4 rounded-xl border border-stone-100 bg-stone-50 p-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-stone-100">
                  <User className="h-7 w-7 text-stone-500" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-stone-500">观察者</p>
                  <p className="mt-0.5 text-base font-bold text-stone-800">{observer?.name || '-'}</p>
                  <p className="mt-0.5 text-xs text-stone-500">{observer?.email || ''}</p>
                </div>
              </div>

              <div className="flex items-center gap-4 rounded-xl border border-stone-100 bg-stone-50 p-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-stone-100">
                  <CalendarDays className="h-7 w-7 text-stone-500" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-stone-500">记录日期</p>
                  <p className="mt-0.5 text-base font-bold text-stone-800">{formatDate(record.record_date)}</p>
                  <p className="mt-0.5 text-xs text-stone-500">观察记录</p>
                </div>
              </div>

              <div className="flex items-center gap-4 rounded-xl border border-stone-100 bg-stone-50 p-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-stone-100">
                  <Stethoscope className="h-7 w-7 text-stone-500" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-stone-500">处理状态</p>
                  <div className="mt-1">
                    <StatusBadge
                      status={record.is_resolved ? '已解决' : '处理中'}
                      type={record.is_resolved ? 'success' : 'info'}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-soft">
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 text-white">
                <Stethoscope className="h-5 w-5" />
              </div>
              <h2 className="text-base font-bold text-stone-800">症状与严重程度</h2>
            </div>

            <div className="mb-5 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-medium text-stone-600">严重程度：</span>
                <StatusBadge status={record.severity} type={severityType} />
              </div>

              <div>
                <p className="mb-2 text-sm font-medium text-stone-600">症状标签：</p>
                {symptoms.length === 0 ? (
                  <p className="rounded-xl border border-stone-100 bg-stone-50 px-4 py-3 text-sm text-stone-500">
                    无异常症状记录
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {symptoms.map((s, idx) => (
                      <span
                        key={idx}
                        className={cn(
                          'inline-flex items-center rounded-full border px-3 py-1.5 text-xs font-medium',
                          s.color
                        )}
                      >
                        {s.label}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {record.other_symptoms?.trim() && (
                <div className="rounded-xl border border-stone-100 bg-stone-50 p-4">
                  <p className="mb-1.5 text-xs font-medium text-stone-500">其他症状详情</p>
                  <p className="text-sm text-stone-700 whitespace-pre-wrap">{record.other_symptoms}</p>
                </div>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-soft">
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 text-white">
                <Pill className="h-5 w-5" />
              </div>
              <h2 className="text-base font-bold text-stone-800">处理方案</h2>
            </div>

            {record.treatment_plan?.trim() ? (
              <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-4">
                <p className="text-sm text-stone-700 whitespace-pre-wrap leading-relaxed">
                  {record.treatment_plan}
                </p>
              </div>
            ) : (
              <p className="rounded-xl border border-stone-100 bg-stone-50 px-4 py-6 text-center text-sm text-stone-400">
                暂无处理方案记录
              </p>
            )}
          </div>

          {record.notes?.trim() && (
            <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-soft">
              <div className="mb-5 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-stone-500 to-stone-600 text-white">
                  <FileText className="h-5 w-5" />
                </div>
                <h2 className="text-base font-bold text-stone-800">备注</h2>
              </div>
              <div className="rounded-xl border border-stone-100 bg-stone-50 p-4">
                <p className="text-sm text-stone-700 whitespace-pre-wrap leading-relaxed">
                  {record.notes}
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-soft">
            <div className="mb-4 flex items-center gap-2">
              <Info className="h-4 w-4 text-stone-400" />
              <h3 className="text-sm font-bold text-stone-700">BCS 体况评分</h3>
            </div>

            <div className="text-center">
              <div
                className="mx-auto mb-3 flex h-20 w-20 items-center justify-center rounded-2xl text-white shadow-lg"
                style={{ backgroundColor: bcsLevel.color }}
              >
                <span className="text-3xl font-bold">{record.body_condition_score}</span>
              </div>
              <p className="text-lg font-bold text-stone-800">{bcsLevel.label}</p>
              <p className="mt-1 text-xs text-stone-500">1-9 评分体系，5分为理想体况</p>
            </div>

            <div className="mt-5 space-y-1.5">
              {BCS_LEVELS.map((level) => (
                <div
                  key={level.score}
                  className={cn(
                    'flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs transition-all',
                    level.score === record.body_condition_score
                      ? 'bg-stone-100 font-semibold'
                      : 'text-stone-500'
                  )}
                >
                  <span
                    className="h-3 w-3 flex-shrink-0 rounded-full shadow-sm"
                    style={{ backgroundColor: level.color }}
                  />
                  <span className="w-6 text-stone-600">{level.score}</span>
                  <span className="flex-1">{level.label}</span>
                  {level.score === 5 && (
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-medium text-emerald-700">
                      理想
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3 rounded-2xl border border-stone-200 bg-gradient-to-br from-primary-50/50 to-accent-50/50 p-5 shadow-soft">
            <h3 className="text-sm font-bold text-stone-700">快捷操作</h3>
            <Link
              to={`/cats/${cat?.id}`}
              className="flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-medium text-stone-700 shadow-sm transition-colors hover:bg-primary-50 hover:text-primary-700"
            >
              <CatIcon className="h-4 w-4" />
              查看猫只档案
            </Link>
            <Link
              to={`/health/new?catId=${cat?.id}`}
              className="flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-medium text-stone-700 shadow-sm transition-colors hover:bg-emerald-50 hover:text-emerald-700"
            >
              <Stethoscope className="h-4 w-4" />
              为该猫新建记录
            </Link>
            <Link
              to="/health"
              className="flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-medium text-stone-700 shadow-sm transition-colors hover:bg-stone-100"
            >
              <ArrowLeft className="h-4 w-4" />
              返回健康记录列表
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
