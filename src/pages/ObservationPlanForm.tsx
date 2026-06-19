import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, Navigate, useLocation, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Save,
  X,
  MapPin,
  CalendarDays,
  User,
  UserPlus,
  FileText,
  Clock,
  AlertCircle,
  Check,
  Info,
  RotateCcw,
} from 'lucide-react';
import { useAppStore } from '@/store';
import {
  OBSERVATION_CYCLE_TYPES,
  OBSERVATION_CYCLE_LABELS,
  OBSERVATION_CYCLE_DAYS,
} from '@/constants';
import { formatDate } from '@/utils/helpers';
import { cn } from '@/lib/utils';
import type { ObservationCycleType, ObservationPlan } from '@/types';

interface FormData {
  colony_id: string;
  plan_name: string;
  cycle_type: ObservationCycleType;
  custom_days: number;
  next_due_date: string;
  observer_id: string;
  backup_observer_id: string;
  tasks: string;
  is_active: boolean;
}

const DEFAULT_FORM: FormData = {
  colony_id: '',
  plan_name: '',
  cycle_type: 'weekly',
  custom_days: 7,
  next_due_date: '',
  observer_id: '',
  backup_observer_id: '',
  tasks: '',
  is_active: true,
};

const CYCLE_STYLES: Record<ObservationCycleType, { bg: string; activeBg: string; text: string; activeText: string; border: string; activeBorder: string }> = {
  daily: { bg: 'bg-emerald-50', activeBg: 'bg-emerald-500', text: 'text-emerald-700', activeText: 'text-white', border: 'border-emerald-200', activeBorder: 'border-emerald-500' },
  weekly: { bg: 'bg-blue-50', activeBg: 'bg-blue-500', text: 'text-blue-700', activeText: 'text-white', border: 'border-blue-200', activeBorder: 'border-blue-500' },
  biweekly: { bg: 'bg-violet-50', activeBg: 'bg-violet-500', text: 'text-violet-700', activeText: 'text-white', border: 'border-violet-200', activeBorder: 'border-violet-500' },
  custom: { bg: 'bg-amber-50', activeBg: 'bg-amber-500', text: 'text-amber-700', activeText: 'text-white', border: 'border-amber-200', activeBorder: 'border-amber-500' },
};

function addDays(base: string | Date, days: number): string {
  const d = typeof base === 'string' ? new Date(base) : new Date(base);
  d.setDate(d.getDate() + days);
  return formatDate(d);
}

export default function ObservationPlanForm() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const prefillColonyId = searchParams.get('colonyId') || '';

  const isNewMode =
    id === 'new' ||
    location.pathname.endsWith('/new') ||
    location.pathname.includes('/observation-plans/new');
  const isEditMode = !isNewMode && !!id;
  const pageTitle = isEditMode ? '编辑观察计划' : '新建观察计划';

  const {
    colonies,
    users,
    observationPlans,
    addObservationPlan,
    updateObservationPlan,
    currentUserId,
  } = useAppStore();

  const editingPlan: ObservationPlan | null = useMemo(() => {
    if (!isEditMode || !id) return null;
    return observationPlans.find((p) => p.id === id) || null;
  }, [observationPlans, id, isEditMode]);

  const editingColony = useMemo(() => {
    if (!editingPlan) return null;
    return colonies.find((c) => c.id === editingPlan.colony_id) || null;
  }, [colonies, editingPlan]);

  const activeUsers = useMemo(
    () => users.filter((u) => u.is_active),
    [users]
  );

  const [formData, setFormData] = useState<FormData>(DEFAULT_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (isEditMode && editingPlan) {
      setFormData({
        colony_id: editingPlan.colony_id,
        plan_name: editingPlan.plan_name,
        cycle_type: editingPlan.cycle_type,
        custom_days: editingPlan.custom_days || OBSERVATION_CYCLE_DAYS[editingPlan.cycle_type],
        next_due_date: editingPlan.next_due_date,
        observer_id: editingPlan.observer_id,
        backup_observer_id: editingPlan.backup_observer_id || '',
        tasks: editingPlan.tasks,
        is_active: editingPlan.is_active,
      });
    } else {
      const today = formatDate(new Date());
      const initialObserverId = currentUserId || users[0]?.id || '';
      const defaultCycleDays = OBSERVATION_CYCLE_DAYS.weekly;

      setFormData({
        ...DEFAULT_FORM,
        colony_id: prefillColonyId,
        next_due_date: addDays(today, 0),
        observer_id: initialObserverId,
        custom_days: defaultCycleDays,
      });
    }
  }, [isEditMode, editingPlan, prefillColonyId, users, currentUserId]);

  const cycleDays: number = useMemo(() => {
    if (formData.cycle_type === 'custom') {
      return Math.max(1, Math.min(365, formData.custom_days || 7));
    }
    return OBSERVATION_CYCLE_DAYS[formData.cycle_type];
  }, [formData.cycle_type, formData.custom_days]);

  const setField = <K extends keyof FormData>(key: K, value: FormData[K]) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
    if (errors[key as string]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key as string];
        return next;
      });
    }
  };

  const handleCycleTypeChange = (type: ObservationCycleType) => {
    setField('cycle_type', type);
    if (type !== 'custom') {
      const days = OBSERVATION_CYCLE_DAYS[type];
      setField('custom_days', days);
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!formData.colony_id) newErrors.colony_id = '请选择所属群落';
    if (!formData.plan_name.trim()) newErrors.plan_name = '请输入计划名称';
    if (!formData.next_due_date) newErrors.next_due_date = '请选择下次观察日期';
    if (!formData.observer_id) newErrors.observer_id = '请选择负责人';
    if (formData.cycle_type === 'custom') {
      if (!formData.custom_days || formData.custom_days < 1) {
        newErrors.custom_days = '请输入有效的自定义天数';
      }
      if (formData.custom_days > 365) {
        newErrors.custom_days = '自定义天数不能超过365天';
      }
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    const finalCycleDays = formData.cycle_type === 'custom'
      ? Math.max(1, Math.min(365, formData.custom_days))
      : OBSERVATION_CYCLE_DAYS[formData.cycle_type];

    const planPayload = {
      colony_id: formData.colony_id,
      plan_name: formData.plan_name.trim(),
      cycle_type: formData.cycle_type,
      cycle_days: finalCycleDays,
      custom_days: formData.cycle_type === 'custom' ? formData.custom_days : null,
      next_due_date: formData.next_due_date,
      observer_id: formData.observer_id,
      backup_observer_id: formData.backup_observer_id || null,
      tasks: formData.tasks.trim(),
      is_active: formData.is_active,
    };

    const targetColonyId = formData.colony_id;

    if (isEditMode && id) {
      updateObservationPlan(id, planPayload);
    } else {
      addObservationPlan(planPayload);
    }
    navigate(`/colonies/${targetColonyId}`);
  };

  const handleCancel = () => {
    if (isEditMode && id && editingPlan) {
      navigate(`/colonies/${editingPlan.colony_id}`);
    } else if (formData.colony_id) {
      navigate(`/colonies/${formData.colony_id}`);
    } else {
      navigate('/colonies');
    }
  };

  if (!isNewMode && !editingPlan) {
    return <Navigate to="/colonies" replace />;
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center gap-4">
        <button
          onClick={handleCancel}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-stone-200 bg-white text-stone-600 transition-colors hover:bg-stone-50"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="flex-1">
          <nav className="flex items-center gap-2 text-xs text-stone-500">
            <Link to="/colonies" className="hover:text-primary-600">
              群落管理
            </Link>
            <span>/</span>
            {isEditMode && editingColony ? (
              <>
                <Link
                  to={`/colonies/${editingColony.id}`}
                  className="hover:text-primary-600"
                >
                  {editingColony.name}
                </Link>
                <span>/</span>
              </>
            ) : null}
            <span className="text-stone-700">{pageTitle}</span>
          </nav>
          <h1 className="mt-0.5 text-xl font-bold text-stone-800">{pageTitle}</h1>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-soft">
          <h2 className="mb-5 text-base font-bold text-stone-800">基本信息</h2>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-medium text-stone-700">
                所属群落 <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                <select
                  value={formData.colony_id}
                  onChange={(e) => setField('colony_id', e.target.value)}
                  disabled={isEditMode}
                  className={cn(
                    'w-full rounded-xl border bg-stone-50 py-2.5 pl-10 pr-4 text-sm text-stone-700 focus:bg-white focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60',
                    errors.colony_id
                      ? 'border-red-300 focus:border-red-400 focus:ring-red-100'
                      : 'border-stone-200 focus:border-primary-400 focus:ring-primary-100'
                  )}
                >
                  <option value="">请选择所属群落...</option>
                  {colonies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              {errors.colony_id && (
                <p className="mt-1 flex items-center gap-1 text-xs text-red-500">
                  <AlertCircle className="h-3 w-3" />
                  {errors.colony_id}
                </p>
              )}
              {isEditMode && (
                <p className="mt-1 flex items-center gap-1 text-xs text-stone-400">
                  <Info className="h-3 w-3" />
                  编辑模式下不可更改所属群落
                </p>
              )}
            </div>

            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-medium text-stone-700">
                计划名称 <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <FileText className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                <input
                  type="text"
                  value={formData.plan_name}
                  onChange={(e) => setField('plan_name', e.target.value)}
                  placeholder="例如：樱花公园每周常规观察、重点群落健康巡检等"
                  className={cn(
                    'w-full rounded-xl border bg-stone-50 px-4 py-2.5 pl-10 text-sm text-stone-700 placeholder:text-stone-400 focus:bg-white focus:outline-none focus:ring-2',
                    errors.plan_name
                      ? 'border-red-300 focus:border-red-400 focus:ring-red-100'
                      : 'border-stone-200 focus:border-primary-400 focus:ring-primary-100'
                  )}
                />
              </div>
              {errors.plan_name && (
                <p className="mt-1 flex items-center gap-1 text-xs text-red-500">
                  <AlertCircle className="h-3 w-3" />
                  {errors.plan_name}
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-soft">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-stone-800">观察周期</h2>
              <p className="mt-0.5 text-xs text-stone-500">
                设置观察的频率间隔
              </p>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-stone-200 bg-stone-50 px-3 py-1.5">
              <Clock className="h-4 w-4 text-stone-500" />
              <span className="text-xs font-medium text-stone-700">
                每 <span className="text-primary-600 font-bold">{cycleDays}</span> 天观察一次
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 mb-4">
            {OBSERVATION_CYCLE_TYPES.map((type) => {
              const style = CYCLE_STYLES[type];
              const active = formData.cycle_type === type;
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => handleCycleTypeChange(type)}
                  className={cn(
                    'flex flex-col items-center gap-2 rounded-xl border-2 p-4 transition-all',
                    active
                      ? `${style.activeBorder} ${style.activeBg} text-white shadow-lg scale-105`
                      : `${style.border} ${style.bg} hover:bg-white hover:scale-[1.02]`
                  )}
                >
                  <RotateCcw
                    className={cn(
                      'h-6 w-6',
                      active ? style.activeText : style.text
                    )}
                  />
                  <span
                    className={cn(
                      'text-base font-bold',
                      active ? style.activeText : style.text
                    )}
                  >
                    {OBSERVATION_CYCLE_LABELS[type]}
                  </span>
                  <span
                    className={cn(
                      'text-[10px]',
                      active ? 'text-white/80' : 'text-stone-500'
                    )}
                  >
                    {type === 'daily' && '每天一次'}
                    {type === 'weekly' && '7天间隔'}
                    {type === 'biweekly' && '14天间隔'}
                    {type === 'custom' && '自定义天数'}
                  </span>
                  {active && (
                    <div className="mt-1 flex h-5 w-5 items-center justify-center rounded-full bg-white/20">
                      <Check className="h-3 w-3 text-white" />
                    </div>
                  )}
                </button>
              );
            })}
          </div>

            {formData.cycle_type === 'custom' && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4">
                <label className="mb-2 block text-sm font-medium text-stone-700">
                  自定义天数 <span className="text-red-500">*</span>
                </label>
                <div className="flex items-center gap-3">
                  <div className="relative flex-1 max-w-xs">
                    <Clock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                    <input
                      type="number"
                      min={1}
                      max={365}
                      value={formData.custom_days}
                      onChange={(e) =>
                        setField(
                          'custom_days',
                          Math.max(
                            1,
                            Math.min(365, Number(e.target.value) || 1)
                          )
                        )
                      }
                      className={cn(
                        'w-full rounded-xl border bg-white py-2.5 pl-10 pr-4 text-sm text-stone-700 focus:outline-none focus:ring-2',
                        errors.custom_days
                          ? 'border-red-300 focus:border-red-400 focus:ring-red-100'
                          : 'border-stone-200 focus:border-primary-400 focus:ring-primary-100'
                      )}
                    />
                  </div>
                  <span className="text-sm text-stone-600">天</span>
                </div>
                {errors.custom_days && (
                  <p className="mt-1 flex items-center gap-1 text-xs text-red-500">
                    <AlertCircle className="h-3 w-3" />
                    {errors.custom_days}
                  </p>
                )}
                <p className="mt-2 text-xs text-amber-700">
                  自定义观察间隔天数，范围 1-365 天
                </p>
              </div>
            )}
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-soft">
          <h2 className="mb-5 text-base font-bold text-stone-800">
            时间与人员
          </h2>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-stone-700">
                下次观察日期 <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <CalendarDays className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                <input
                  type="date"
                  value={formData.next_due_date}
                  onChange={(e) => setField('next_due_date', e.target.value)}
                  className={cn(
                    'w-full rounded-xl border bg-stone-50 py-2.5 pl-10 pr-4 text-sm text-stone-700 focus:bg-white focus:outline-none focus:ring-2',
                    errors.next_due_date
                      ? 'border-red-300 focus:border-red-400 focus:ring-red-100'
                      : 'border-stone-200 focus:border-primary-400 focus:ring-primary-100'
                  )}
                />
              </div>
              {errors.next_due_date && (
                <p className="mt-1 flex items-center gap-1 text-xs text-red-500">
                  <AlertCircle className="h-3 w-3" />
                  {errors.next_due_date}
                </p>
              )}
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-stone-700">
                负责人 <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                <select
                  value={formData.observer_id}
                  onChange={(e) => setField('observer_id', e.target.value)}
                  className={cn(
                    'w-full rounded-xl border bg-stone-50 py-2.5 pl-10 pr-4 text-sm text-stone-700 focus:bg-white focus:outline-none focus:ring-2',
                    errors.observer_id
                      ? 'border-red-300 focus:border-red-400 focus:ring-red-100'
                      : 'border-stone-200 focus:border-primary-400 focus:ring-primary-100'
                  )}
                >
                  <option value="">请选择负责人...</option>
                  {activeUsers.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </select>
              </div>
              {errors.observer_id && (
                <p className="mt-1 flex items-center gap-1 text-xs text-red-500">
                  <AlertCircle className="h-3 w-3" />
                  {errors.observer_id}
                </p>
              )}
            </div>

            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-medium text-stone-700">
                备用负责人
              </label>
              <div className="relative">
                <UserPlus className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                <select
                  value={formData.backup_observer_id}
                  onChange={(e) =>
                    setField('backup_observer_id', e.target.value)
                  }
                  className="w-full rounded-xl border bg-stone-50 py-2.5 pl-10 pr-4 text-sm text-stone-700 focus:bg-white focus:outline-none focus:ring-2 border-stone-200 focus:border-primary-400 focus:ring-primary-100"
                >
                  <option value="">不设置备用负责人</option>
                  {activeUsers
                    .filter((u) => u.id !== formData.observer_id)
                    .map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name}
                      </option>
                    ))}
                </select>
              </div>
              <p className="mt-1 text-xs text-stone-400">
                负责人不在时，可由备用负责人代为执行观察任务
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-soft">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary-500 to-blue-500 text-white">
              <FileText className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-stone-800">
                观察任务清单
              </h2>
              <p className="text-xs text-stone-500">
                列出本次观察需要完成的具体任务
              </p>
            </div>
          </div>
          <textarea
            rows={5}
            value={formData.tasks}
            onChange={(e) => setField('tasks', e.target.value)}
            placeholder="例如：&#10;1. 清点群落内猫只数量，记录失踪和新增个体&#10;2. 检查重点猫只的健康状态，注意有无外伤、口炎等症状&#10;3. 确认喂食点食物和水源充足&#10;4. 观察周边环境是否有异常变化&#10;5. 记录猫只的行为变化..."
            className="w-full resize-none rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-sm text-stone-700 placeholder:text-stone-400 focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
          />
          <p className="mt-2 text-xs text-stone-400">
            清晰的任务清单有助于志愿者高效完成观察，避免遗漏关键检查项
          </p>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-soft">
          <h2 className="mb-5 text-base font-bold text-stone-800">
            计划状态
          </h2>
          <div
            className={cn(
              'flex items-center justify-between rounded-xl border p-5 transition-colors',
              formData.is_active
                ? 'border-emerald-200 bg-gradient-to-r from-emerald-50 to-teal-50'
                : 'border-stone-200 bg-stone-50'
            )}
          >
            <div className="flex items-start gap-3">
              <div
                className={cn(
                  'flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg transition-colors',
                  formData.is_active
                    ? 'bg-emerald-100 text-emerald-600'
                    : 'bg-stone-100 text-stone-500'
                )}
              >
                {formData.is_active ? (
                  <Check className="h-5 w-5" />
                ) : (
                  <X className="h-5 w-5" />
                )}
              </div>
              <div>
                <p
                  className={cn(
                    'text-sm font-bold',
                    formData.is_active
                      ? 'text-emerald-800'
                      : 'text-stone-700'
                  )}
                >
                  {formData.is_active ? '计划已启用' : '计划已暂停'}
                </p>
                <p className="mt-0.5 text-xs text-stone-500">
                  {formData.is_active
                    ? '该计划将按周期自动生成观察提醒任务'
                    : '暂停后将不会生成新的观察提醒任务'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setField('is_active', !formData.is_active)}
              className={cn(
                'relative h-6 w-11 rounded-full transition-colors',
                formData.is_active ? 'bg-emerald-500' : 'bg-stone-300'
              )}
            >
              <span
                className={cn(
                  'absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-all',
                  formData.is_active ? 'left-[1.375rem]' : 'left-0.5'
                )}
              />
            </button>
          </div>
        </div>

        <div className="sticky bottom-6 z-10 mx-auto max-w-xl">
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white/90 p-4 shadow-lg backdrop-blur">
            <div className="text-xs text-stone-500">
              <span className="font-medium text-stone-700">
                {isEditMode ? '保存修改后' : '创建完成后'}
              </span>
              ，将自动跳转到对应群落详情页
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleCancel}
                className="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-5 py-2.5 text-sm font-medium text-stone-600 transition-colors hover:bg-stone-50"
              >
                <X className="h-4 w-4" />
                取消
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary-500 to-primary-600 px-5 py-2.5 text-sm font-medium text-white shadow-md shadow-primary-500/25 transition-all hover:shadow-lg hover:shadow-primary-500/30 active:scale-[0.98]"
              >
                <Save className="h-4 w-4" />
                {isEditMode ? '保存修改' : '创建计划'}
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
