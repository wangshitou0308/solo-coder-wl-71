import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Cat as CatIcon,
  CalendarDays,
  MapPin,
  Edit3,
  ArrowRight,
  Home,
  Check,
  User,
  Building2,
  Box,
  FileText,
  XCircle,
  AlertTriangle,
  SkipForward,
  Plus,
  ExternalLink,
  Stethoscope,
} from 'lucide-react';
import { useAppStore } from '@/store';
import { TNR_PLAN_STATUS_LABELS } from '@/constants';
import { formatDate } from '@/utils/helpers';
import { cn } from '@/lib/utils';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { Modal } from '@/components/ui/Modal';
import { ProgressBar } from '@/components/ui/ProgressBar';
import type {
  TnrPlanStatus,
  TnrPlan,
  TnrPlanTargetCat,
  SupplyItem,
  ResourceConflict,
} from '@/types';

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

const TARGET_CAT_STATUS_FLOW: Record<
  TnrPlanTargetCat['status'],
  TnrPlanTargetCat['status'] | null
> = {
  pending: 'trapped',
  trapped: 'surgery',
  surgery: 'recovery',
  recovery: 'released',
  released: null,
  skipped: null,
};

const TARGET_CAT_STATUS_LABELS: Record<TnrPlanTargetCat['status'], string> = {
  pending: '未诱捕',
  trapped: '已诱捕',
  surgery: '手术中',
  recovery: '恢复中',
  released: '已放归',
  skipped: '已跳过',
};

function targetCatStatusToType(
  status: TnrPlanTargetCat['status']
): 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'accent' {
  switch (status) {
    case 'released':
      return 'success';
    case 'pending':
      return 'neutral';
    case 'trapped':
      return 'info';
    case 'surgery':
      return 'accent';
    case 'recovery':
      return 'warning';
    case 'skipped':
      return 'danger';
    default:
      return 'neutral';
  }
}

const PLAN_STEP_CONFIGS: Array<{
  status: TnrPlanStatus;
  label: string;
  icon: typeof Home;
  gradient: string;
}> = [
  { status: 'planned', label: '计划中', icon: FileText, gradient: 'from-blue-500 to-blue-600' },
  { status: 'in_progress', label: '执行中', icon: CatIcon, gradient: 'from-violet-500 to-violet-600' },
  { status: 'completed', label: '已完成', icon: Check, gradient: 'from-emerald-500 to-emerald-600' },
];

const NEXT_PLAN_STATUS: Record<TnrPlanStatus, TnrPlanStatus | null> = {
  planned: 'in_progress',
  in_progress: 'completed',
  completed: null,
  cancelled: null,
};

function detectConflicts(plan: TnrPlan, allPlans: TnrPlan[], supplyItems: SupplyItem[]): ResourceConflict[] {
  const conflicts: ResourceConflict[] = [];
  const { hospitals, users } = useAppStore.getState();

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

export default function TnrPlanDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const {
    tnrPlans,
    cats,
    colonies,
    hospitals,
    users,
    supplyItems,
    tnrRecords,
    updateTnrPlanStatus,
    updateTnrPlanTargetCat,
  } = useAppStore();

  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');

  const plan = useMemo(() => tnrPlans.find((p) => p.id === id), [tnrPlans, id]);
  const colony = useMemo(() => colonies.find((c) => c.id === plan?.colony_id), [colonies, plan]);
  const hospital = useMemo(
    () => (plan?.hospital_id ? hospitals.find((h) => h.id === plan.hospital_id) : null),
    [hospitals, plan]
  );
  const trappers = useMemo(() => {
    if (!plan) return [];
    return plan.trapper_ids.map((tid) => users.find((u) => u.id === tid)).filter(Boolean);
  }, [users, plan]);

  const conflicts = useMemo(() => {
    if (!plan) return [];
    return detectConflicts(plan, tnrPlans, supplyItems);
  }, [plan, tnrPlans, supplyItems]);

  const currentPlanStepIndex = useMemo(() => {
    if (!plan) return -1;
    if (plan.status === 'cancelled') return -1;
    return PLAN_STEP_CONFIGS.findIndex((c) => c.status === plan.status);
  }, [plan]);

  const progressStats = useMemo(() => {
    if (!plan) return { total: 0, done: 0, percent: 0 };
    const total = plan.target_cats.length;
    const done = plan.target_cats.filter(
      (tc) => tc.status === 'released' || tc.status === 'skipped'
    ).length;
    return {
      total,
      done,
      percent: total > 0 ? Math.round((done / total) * 100) : 0,
    };
  }, [plan]);

  const nextPlanStatus = plan ? NEXT_PLAN_STATUS[plan.status] : null;

  const handleCancelPlan = () => {
    if (!plan) return;
    updateTnrPlanStatus(plan.id, 'cancelled', cancelReason);
    setCancelModalOpen(false);
    setCancelReason('');
  };

  const handleUpdatePlanStatus = () => {
    if (!plan || !nextPlanStatus) return;
    updateTnrPlanStatus(plan.id, nextPlanStatus);
  };

  const handleAdvanceCat = (catId: string, current: TnrPlanTargetCat['status']) => {
    if (!plan) return;
    const nextStatus = TARGET_CAT_STATUS_FLOW[current];
    if (nextStatus) {
      updateTnrPlanTargetCat(plan.id, catId, { status: nextStatus });
    }
  };

  const handleSkipCat = (catId: string) => {
    if (!plan) return;
    updateTnrPlanTargetCat(plan.id, catId, { status: 'skipped' });
  };

  if (!plan) {
    return (
      <EmptyState
        title="TNR计划不存在"
        description="未找到该TNR计划，可能已被删除"
        actionText="返回计划列表"
        onAction={() => navigate('/tnr-plans')}
      />
    );
  }

  const totalCageQty = plan.cage_needs.reduce((s, cn) => s + cn.quantity, 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate('/tnr-plans')}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-stone-200 bg-white text-stone-600 transition-colors hover:bg-stone-50"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="flex-1">
          <nav className="flex items-center gap-2 text-xs text-stone-500">
            <Link to="/tnr-plans" className="hover:text-primary-600">
              TNR计划
            </Link>
            <span>/</span>
            <span className="text-stone-700">{plan.plan_name}</span>
          </nav>
          <div className="mt-1 flex flex-wrap items-center gap-3">
            <h1 className="text-xl font-bold text-stone-800">{plan.plan_name}</h1>
            <StatusBadge
              status={TNR_PLAN_STATUS_LABELS[plan.status]}
              type={tnrPlanStatusToType(plan.status)}
              className="!text-sm !px-4 !py-1.5"
            />
            {plan.status !== 'cancelled' && conflicts.length > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-3 py-1 text-xs font-medium text-red-700 border border-red-200">
                <AlertTriangle className="h-3.5 w-3.5" />
                {conflicts.length} 个资源冲突
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-soft">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <CalendarDays className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs text-stone-500">计划日期</p>
                <p className="text-sm font-semibold text-stone-800 mt-0.5">
                  {formatDate(plan.plan_date)}
                </p>
                {plan.expected_surgery_date && (
                  <p className="text-xs text-stone-500 mt-1 flex items-center gap-1">
                    <Stethoscope className="h-3 w-3" />
                    预计手术：{formatDate(plan.expected_surgery_date)}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <MapPin className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs text-stone-500">诱捕地点</p>
                <Link
                  to={colony ? `/colonies/${colony.id}` : '#'}
                  className="text-sm font-semibold text-stone-800 mt-0.5 hover:text-primary-600 transition-colors inline-flex items-center gap-1"
                >
                  {colony?.name || '未知群落'}
                </Link>
                {plan.trap_location && (
                  <p className="text-xs text-stone-500 mt-1">{plan.trap_location}</p>
                )}
              </div>
            </div>

            {hospital && (
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                  <Building2 className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs text-stone-500">合作医院</p>
                  <p className="text-sm font-semibold text-stone-800 mt-0.5">
                    {hospital.name}
                  </p>
                  <p className="text-xs text-stone-500 mt-1">
                    {hospital.phone}
                    {hospital.daily_capacity && (
                      <span className="ml-2">日容量: {hospital.daily_capacity}</span>
                    )}
                  </p>
                </div>
              </div>
            )}

            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                <User className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <p className="text-xs text-stone-500">诱捕人 ({trappers.length})</p>
                {trappers.length === 0 ? (
                  <p className="text-sm text-stone-400 mt-0.5">未安排诱捕人</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5 mt-1.5">
                    {trappers.map((u) => (
                      <span
                        key={u?.id}
                        className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700"
                      >
                        <span className="flex h-4 w-4 items-center justify-center rounded-full bg-gradient-to-br from-blue-400 to-blue-600 text-white text-[8px] font-bold">
                          {u?.name?.slice(0, 1)}
                        </span>
                        {u?.name}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="rounded-xl bg-gradient-to-r from-primary-50 to-accent-50 p-5">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <p className="text-xs font-medium text-stone-600">整体进度</p>
                  <p className="text-2xl font-bold text-stone-800 mt-1">
                    {progressStats.done}
                    <span className="text-base font-normal text-stone-500">
                      {' '}
                      / {progressStats.total} 只猫
                    </span>
                  </p>
                </div>
                <div className="flex items-center gap-2 rounded-full bg-white px-4 py-2 shadow-sm">
                  <span className="text-3xl font-bold text-primary-600">
                    {progressStats.percent}%
                  </span>
                </div>
              </div>
              <ProgressBar
                value={progressStats.percent}
                color="from-primary-500 to-accent-500"
                className="!h-3"
              />
            </div>

            {plan.notes && (
              <div className="rounded-xl border border-stone-200 bg-stone-50 p-4">
                <div className="flex items-start gap-2">
                  <FileText className="h-4 w-4 text-stone-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-xs text-stone-500">备注</p>
                    <p className="text-sm text-stone-700 mt-0.5 whitespace-pre-wrap">
                      {plan.notes}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {plan.status === 'cancelled' && plan.cancel_reason && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-4">
                <div className="flex items-start gap-2">
                  <XCircle className="h-4 w-4 text-red-500 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-xs font-medium text-red-600">取消原因</p>
                    <p className="text-sm text-red-700 mt-0.5">{plan.cancel_reason}</p>
                    {plan.cancelled_at && (
                      <p className="text-xs text-red-500 mt-1">
                        取消时间：{formatDate(plan.cancelled_at)}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {conflicts.length > 0 && plan.status !== 'cancelled' && (
        <div className="rounded-2xl border border-red-200 bg-red-50/50 p-5 shadow-soft">
          <div className="flex items-start gap-3 mb-3">
            <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-red-100 text-red-600">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-red-800">资源冲突警告</h3>
              <p className="text-xs text-red-600 mt-0.5">
                检测到 {conflicts.length} 个潜在资源冲突
              </p>
            </div>
          </div>
          <div className="space-y-2">
            {conflicts.map((c, i) => (
              <div
                key={i}
                className={cn(
                  'flex items-start gap-2 rounded-lg p-3',
                  c.severity === 'error' ? 'bg-red-100' : 'bg-amber-50'
                )}
              >
                <span
                  className={cn(
                    'mt-0.5 inline-flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full text-white text-xs font-bold',
                    c.severity === 'error' ? 'bg-red-500' : 'bg-amber-500'
                  )}
                >
                  !
                </span>
                <div>
                  <p
                    className={cn(
                      'text-sm font-medium',
                      c.severity === 'error' ? 'text-red-800' : 'text-amber-800'
                    )}
                  >
                    {c.type === 'cage' && '笼具不足'}
                    {c.type === 'hospital' && '医院排期冲突'}
                    {c.type === 'assignee' && '诱捕人过载'}
                  </p>
                  <p
                    className={cn(
                      'text-xs mt-0.5',
                      c.severity === 'error' ? 'text-red-600' : 'text-amber-600'
                    )}
                  >
                    {c.message}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-soft">
        <h3 className="mb-6 text-base font-bold text-stone-800">计划状态流程</h3>
        <div className="relative">
          <div className="flex items-start justify-between gap-2">
            {PLAN_STEP_CONFIGS.map((config, index) => {
              const isDone = currentPlanStepIndex > index;
              const isCurrent = currentPlanStepIndex === index;
              const isCancelled = plan.status === 'cancelled';
              const StepIcon = config.icon;
              return (
                <div key={config.status} className="relative flex flex-1 flex-col items-center">
                  {index < PLAN_STEP_CONFIGS.length - 1 && (
                    <div className="absolute left-1/2 top-5 h-0.5 w-full -translate-y-1/2">
                      <div
                        className={cn(
                          'h-full transition-all duration-500',
                          (isDone || (isCurrent && index === 0))
                            ? 'bg-gradient-to-r from-primary-400 to-primary-500'
                            : 'bg-stone-200'
                        )}
                        style={{ width: currentPlanStepIndex > index ? '100%' : '50%' }}
                      />
                      <div
                        className={cn(
                          'absolute right-0 top-0 h-full transition-all duration-500',
                          isDone ? 'bg-primary-500' : 'bg-stone-200'
                        )}
                        style={{ width: '50%' }}
                      />
                    </div>
                  )}
                  <div className="relative z-10">
                    <div
                      className={cn(
                        'flex h-10 w-10 items-center justify-center rounded-full shadow-md ring-4 ring-white transition-all',
                        isCancelled
                          ? 'bg-stone-300'
                          : isDone
                          ? `bg-gradient-to-br ${config.gradient}`
                          : isCurrent
                          ? `bg-gradient-to-br ${config.gradient} scale-110 shadow-lg ring-primary-200`
                          : 'bg-stone-200'
                      )}
                    >
                      {isDone ? (
                        <Check className="h-5 w-5 text-white" />
                      ) : (
                        <StepIcon
                          className={cn(
                            'h-5 w-5',
                            isCurrent || isCancelled ? 'text-white' : 'text-stone-500'
                          )}
                          strokeWidth={isCurrent ? 2.2 : 1.8}
                        />
                      )}
                    </div>
                  </div>
                  <p
                    className={cn(
                      'mt-3 text-xs font-medium text-center',
                      isCurrent ? 'text-primary-600' : isDone ? 'text-stone-700' : 'text-stone-400'
                    )}
                  >
                    {config.label}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {plan.status === 'cancelled' && (
          <div className="mt-5 flex items-center justify-center gap-2 rounded-xl bg-red-50 p-3 border border-red-200">
            <XCircle className="h-5 w-5 text-red-500" />
            <p className="text-sm font-medium text-red-700">该计划已被取消</p>
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-soft">
        <div className="mb-5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <CatIcon className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-stone-800">目标猫只</h3>
              <p className="text-xs text-stone-500">
                共 {plan.target_cats.length} 只，已完成 {progressStats.done} 只
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs text-stone-500">
            <span className="inline-flex items-center gap-1 rounded-full bg-stone-100 px-2.5 py-1 font-medium text-stone-600">
              点击状态流转按钮快速更新
            </span>
          </div>
        </div>

        {plan.target_cats.length === 0 ? (
          <div className="rounded-xl bg-stone-50 p-10 text-center">
            <CatIcon className="mx-auto h-10 w-10 text-stone-300" />
            <p className="mt-3 text-sm font-medium text-stone-600">暂无目标猫只</p>
            <p className="mt-1 text-xs text-stone-500">编辑计划以添加目标猫只</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {plan.target_cats.map((tc) => {
              const cat = cats.find((c) => c.id === tc.cat_id);
              if (!cat) return null;
              const nextCatStatus = TARGET_CAT_STATUS_FLOW[tc.status];
              const linkedTnr = tc.tnr_record_id
                ? tnrRecords.find((r) => r.id === tc.tnr_record_id)
                : null;
              const canCreateTnr = tc.status === 'trapped' && !tc.tnr_record_id;
              const isSkipped = tc.status === 'skipped';

              return (
                <div
                  key={tc.cat_id}
                  className={cn(
                    'rounded-xl border p-4 transition-all',
                    isSkipped
                      ? 'border-stone-200 bg-stone-50 opacity-60'
                      : tc.status === 'released'
                      ? 'border-emerald-200 bg-emerald-50/30'
                      : 'border-stone-200 bg-white hover:border-stone-300 hover:shadow-sm'
                  )}
                >
                  <div className="flex items-start gap-3">
                    <Link
                      to={`/cats/${cat.id}`}
                      className="flex-shrink-0 hover:opacity-80 transition-opacity"
                    >
                      <div
                        className={cn(
                          'flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br shadow-sm ring-2 ring-white',
                          hashColor(cat.name)
                        )}
                      >
                        {cat.photo_url ? (
                          <img
                            src={cat.photo_url}
                            alt={cat.name}
                            className="h-12 w-12 rounded-full object-cover"
                            onError={(e) => {
                              (e.target as HTMLImageElement).style.display = 'none';
                            }}
                          />
                        ) : (
                          <CatIcon className="h-6 w-6 text-white" strokeWidth={1.8} />
                        )}
                      </div>
                    </Link>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          to={`/cats/${cat.id}`}
                          className="text-sm font-semibold text-stone-800 hover:text-primary-600 transition-colors truncate"
                        >
                          {cat.name}
                        </Link>
                        <StatusBadge
                          status={TARGET_CAT_STATUS_LABELS[tc.status]}
                          type={targetCatStatusToType(tc.status)}
                          className="!text-[10px] !px-2 !py-0.5 flex-shrink-0"
                        />
                      </div>
                      <p className="text-xs text-stone-500 mt-0.5">
                        {cat.gender} · {cat.color_pattern}
                      </p>
                      {linkedTnr && (
                        <Link
                          to={`/tnr/${linkedTnr.id}`}
                          className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-primary-600 hover:text-primary-700 transition-colors"
                        >
                          <ExternalLink className="h-3 w-3" />
                          查看TNR记录
                        </Link>
                      )}
                    </div>
                  </div>

                  <div className="mt-3 pt-3 border-t border-stone-100 flex items-center gap-2 flex-wrap">
                    {nextCatStatus && !isSkipped && plan.status !== 'cancelled' && (
                      <button
                        onClick={() => handleAdvanceCat(tc.cat_id, tc.status)}
                        className="inline-flex items-center gap-1 rounded-lg bg-gradient-to-r from-primary-500 to-primary-600 px-3 py-1.5 text-xs font-medium text-white shadow-sm transition-all hover:shadow-md active:scale-[0.98]"
                      >
                        <ArrowRight className="h-3 w-3" />
                        → {TARGET_CAT_STATUS_LABELS[nextCatStatus]}
                      </button>
                    )}
                    {canCreateTnr && (
                      <Link
                        to={`/tnr/new?catId=${cat.id}&colonyId=${plan.colony_id}&planId=${plan.id}`}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-1.5 text-xs font-medium text-emerald-700 transition-colors hover:bg-emerald-100"
                      >
                        <Plus className="h-3 w-3" />
                        创建TNR记录
                      </Link>
                    )}
                    {!isSkipped && plan.status !== 'cancelled' && tc.status !== 'released' && (
                      <button
                        onClick={() => handleSkipCat(tc.cat_id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-600 transition-colors hover:bg-stone-50"
                      >
                        <SkipForward className="h-3 w-3" />
                        跳过
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-soft">
        <div className="mb-5 flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
            <Box className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-stone-800">笼具需求清单</h3>
            <p className="text-xs text-stone-500">总需求 {totalCageQty} 个</p>
          </div>
        </div>

        {plan.cage_needs.length === 0 ? (
          <div className="rounded-xl bg-stone-50 p-8 text-center">
            <Box className="mx-auto h-8 w-8 text-stone-300" />
            <p className="mt-2 text-sm text-stone-500">暂未设置笼具需求</p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-stone-200">
            <table className="w-full">
              <thead>
                <tr className="bg-stone-50 border-b border-stone-200">
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-stone-500">
                    物资名称
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-stone-500">
                    型号
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wider text-stone-500">
                    存放位置
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wider text-stone-500">
                    需求数量
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {plan.cage_needs.map((cn) => {
                  const item = supplyItems.find((s) => s.id === cn.supply_item_id);
                  return (
                    <tr key={cn.supply_item_id}>
                      <td className="px-4 py-3 text-sm font-medium text-stone-800">
                        {item?.name || '未知物资'}
                      </td>
                      <td className="px-4 py-3 text-sm text-stone-600">
                        {item?.model || '-'}
                      </td>
                      <td className="px-4 py-3 text-center text-sm text-stone-600">
                        {item?.location || '-'}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className="inline-flex items-center rounded-full bg-amber-50 px-3 py-1 text-sm font-semibold text-amber-700 border border-amber-200">
                          {cn.quantity} 个
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {plan.status !== 'cancelled' && (
        <div className="sticky bottom-6 z-10 mx-auto max-w-2xl">
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white/90 p-4 shadow-lg backdrop-blur">
            <div className="text-xs text-stone-500 flex items-center gap-2">
              <span>当前状态:</span>
              <StatusBadge
                status={TNR_PLAN_STATUS_LABELS[plan.status]}
                type={tnrPlanStatusToType(plan.status)}
                className="!text-xs !px-2.5 !py-0.5"
              />
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => navigate(`/tnr-plans/${plan.id}/edit`)}
                className="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-5 py-2.5 text-sm font-medium text-stone-600 transition-colors hover:bg-stone-50"
              >
                <Edit3 className="h-4 w-4" />
                编辑计划
              </button>
              {plan.status !== 'completed' && (
                <button
                  onClick={() => setCancelModalOpen(true)}
                  className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-5 py-2.5 text-sm font-medium text-red-600 transition-colors hover:bg-red-100"
                >
                  <XCircle className="h-4 w-4" />
                  取消计划
                </button>
              )}
              {nextPlanStatus && (
                <button
                  onClick={handleUpdatePlanStatus}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary-500 to-primary-600 px-5 py-2.5 text-sm font-medium text-white shadow-md shadow-primary-500/25 transition-all hover:shadow-lg hover:shadow-primary-500/30 active:scale-[0.98]"
                >
                  <ArrowRight className="h-4 w-4" />
                  更新为「{TNR_PLAN_STATUS_LABELS[nextPlanStatus]}」
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <Modal
        open={cancelModalOpen}
        onClose={() => setCancelModalOpen(false)}
        title="取消TNR计划"
        footer={
          <>
            <button
              onClick={() => setCancelModalOpen(false)}
              className="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-4 py-2 text-sm font-medium text-stone-600 transition-colors hover:bg-stone-50"
            >
              返回
            </button>
            <button
              onClick={handleCancelPlan}
              disabled={!cancelReason.trim()}
              className={cn(
                'inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition-all',
                cancelReason.trim()
                  ? 'bg-gradient-to-r from-red-500 to-red-600 text-white shadow-md shadow-red-500/25 hover:shadow-lg'
                  : 'bg-stone-200 text-stone-400 cursor-not-allowed'
              )}
            >
              <XCircle className="h-4 w-4" />
              确认取消
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-xl bg-red-50 p-4 border border-red-200">
            <AlertTriangle className="h-5 w-5 text-red-500 mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-sm font-semibold text-red-800">取消后将无法恢复</p>
              <p className="text-xs text-red-600 mt-0.5">
                计划取消后，已创建的TNR记录将保留，但计划状态将标记为已取消。
              </p>
            </div>
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium text-stone-700">
              取消原因 <span className="text-red-500">*</span>
            </label>
            <textarea
              rows={4}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="请填写取消该计划的原因..."
              className="w-full resize-none rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-sm text-stone-700 placeholder:text-stone-400 focus:border-red-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-100"
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}
