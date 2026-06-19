import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Save,
  X,
  Check,
  ChevronRight,
  ChevronLeft,
  CalendarDays,
  MapPin,
  Box,
  Cat as CatIcon,
  FileText,
  AlertTriangle,
  AlertCircle,
  Clock,
} from 'lucide-react';
import { useAppStore } from '@/store';
import { formatDate } from '@/utils/helpers';
import { cn } from '@/lib/utils';
import type {
  TnrPlan,
  TnrPlanStatus,
  TnrPlanCageNeed,
  TnrPlanTargetCat,
  SupplyItem,
  ResourceConflict,
  Colony,
  User,
  Cat,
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

const STEPS = [
  { id: 1, title: '基本信息', description: '计划基础信息与人员安排' },
  { id: 2, title: '选择目标猫只', description: '从未绝育猫只中勾选目标' },
  { id: 3, title: '资源需求与确认', description: '笼具分配与信息汇总' },
];

interface FormData {
  plan_name: string;
  colony_id: string;
  plan_date: string;
  trap_location: string;
  trapper_ids: string[];
  hospital_id: string;
  expected_surgery_date: string;
  notes: string;
  selectedCatIds: string[];
  cage_needs: TnrPlanCageNeed[];
}

const getTomorrowStr = (): string => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return formatDate(d);
};

const getNextDayStr = (dateStr: string): string => {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr);
    d.setDate(d.getDate() + 1);
    return formatDate(d);
  } catch {
    return '';
  }
};

function detectConflicts(
  plan: {
    id?: string;
    plan_date: string;
    trapper_ids: string[];
    hospital_id: string | null;
    cage_needs: TnrPlanCageNeed[];
  },
  allPlans: TnrPlan[],
  supplyItems: SupplyItem[],
  hospitals: { id: string; name: string; daily_capacity?: number }[],
  users: User[]
): ResourceConflict[] {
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

const CAT_PAGE_SIZE = 12;

export default function TnrPlanForm() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const isEditMode = id !== 'new' && !!id;
  const pageTitle = isEditMode ? '编辑TNR计划' : '新建TNR计划';

  const {
    cats,
    colonies,
    users,
    hospitals,
    supplyItems,
    tnrPlans,
    addTnrPlan,
    updateTnrPlan,
  } = useAppStore();

  const editingPlan = useMemo(() => {
    if (!isEditMode) return null;
    return tnrPlans.find((p) => p.id === id) || null;
  }, [tnrPlans, id, isEditMode]);

  const trapperUsers = useMemo(() => {
    return users.filter((u) =>
      ['volunteer', 'project_manager', 'admin'].includes(u.role) && u.is_active
    );
  }, [users]);

  const cageSupplyItems = useMemo(() => {
    return supplyItems.filter((s) => s.category === '诱捕笼');
  }, [supplyItems]);

  const defaultCageNeeds = useMemo(() => {
    return cageSupplyItems.map((s) => ({
      supply_item_id: s.id,
      quantity: 0,
    }));
  }, [cageSupplyItems]);

  const [currentStep, setCurrentStep] = useState(1);
  const [catPage, setCatPage] = useState(1);
  const [formData, setFormData] = useState<FormData>({
    plan_name: '',
    colony_id: '',
    plan_date: formatDate(new Date()),
    trap_location: '',
    trapper_ids: [],
    hospital_id: '',
    expected_surgery_date: getTomorrowStr(),
    notes: '',
    selectedCatIds: [],
    cage_needs: defaultCageNeeds,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (isEditMode && editingPlan) {
      const colony = colonies.find((c) => c.id === editingPlan.colony_id);
      setFormData({
        plan_name: editingPlan.plan_name,
        colony_id: editingPlan.colony_id,
        plan_date: editingPlan.plan_date,
        trap_location: editingPlan.trap_location || colony?.address || '',
        trapper_ids: editingPlan.trapper_ids,
        hospital_id: editingPlan.hospital_id || '',
        expected_surgery_date: editingPlan.expected_surgery_date || '',
        notes: editingPlan.notes,
        selectedCatIds: editingPlan.target_cats.map((tc) => tc.cat_id),
        cage_needs: editingPlan.cage_needs.length > 0
          ? editingPlan.cage_needs
          : defaultCageNeeds,
      });
    }
  }, [isEditMode, editingPlan, colonies, defaultCageNeeds]);

  useEffect(() => {
    if (formData.colony_id && !formData.trap_location) {
      const colony = colonies.find((c) => c.id === formData.colony_id);
      if (colony) {
        setFormData((prev) => ({ ...prev, trap_location: colony.address }));
      }
    }
  }, [formData.colony_id, colonies, formData.trap_location]);

  useEffect(() => {
    if (!formData.expected_surgery_date && formData.plan_date) {
      setFormData((prev) => ({
        ...prev,
        expected_surgery_date: getNextDayStr(formData.plan_date),
      }));
    }
  }, [formData.plan_date, formData.expected_surgery_date]);

  const colonyCats = useMemo(() => {
    if (!formData.colony_id) return [];
    return cats.filter((c) => c.colony_id === formData.colony_id && !c.is_neutered);
  }, [cats, formData.colony_id]);

  const pagedCats = useMemo(() => {
    const start = (catPage - 1) * CAT_PAGE_SIZE;
    return colonyCats.slice(start, start + CAT_PAGE_SIZE);
  }, [colonyCats, catPage]);

  const totalCatPages = Math.max(1, Math.ceil(colonyCats.length / CAT_PAGE_SIZE));

  const pageCatIds = useMemo(() => pagedCats.map((c) => c.id), [pagedCats]);
  const allPageSelected = pageCatIds.length > 0 && pageCatIds.every((id) => formData.selectedCatIds.includes(id));
  const somePageSelected = pageCatIds.some((id) => formData.selectedCatIds.includes(id));

  const conflicts = useMemo(() => {
    return detectConflicts(
      {
        id: isEditMode ? id : undefined,
        plan_date: formData.plan_date,
        trapper_ids: formData.trapper_ids,
        hospital_id: formData.hospital_id || null,
        cage_needs: formData.cage_needs,
      },
      tnrPlans,
      supplyItems,
      hospitals,
      users
    );
  }, [
    isEditMode, id, formData.plan_date, formData.trapper_ids,
    formData.hospital_id, formData.cage_needs, tnrPlans, supplyItems, hospitals, users,
  ]);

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

  const toggleTrapper = (userId: string) => {
    setFormData((prev) => ({
      ...prev,
      trapper_ids: prev.trapper_ids.includes(userId)
        ? prev.trapper_ids.filter((id) => id !== userId)
        : [...prev.trapper_ids, userId],
    }));
  };

  const toggleCat = (catId: string) => {
    setFormData((prev) => ({
      ...prev,
      selectedCatIds: prev.selectedCatIds.includes(catId)
        ? prev.selectedCatIds.filter((id) => id !== catId)
        : [...prev.selectedCatIds, catId],
    }));
  };

  const toggleSelectAllThisPage = () => {
    setFormData((prev) => {
      let newSelected: string[];
      if (allPageSelected) {
        newSelected = prev.selectedCatIds.filter((id) => !pageCatIds.includes(id));
      } else {
        const set = new Set([...prev.selectedCatIds, ...pageCatIds]);
        newSelected = Array.from(set);
      }
      return { ...prev, selectedCatIds: newSelected };
    });
  };

  const updateCageNeed = (supplyItemId: string, quantity: number) => {
    setFormData((prev) => ({
      ...prev,
      cage_needs: prev.cage_needs.map((cn) =>
        cn.supply_item_id === supplyItemId ? { ...cn, quantity: Math.max(0, quantity) } : cn
      ),
    }));
  };

  useEffect(() => {
    if (!isEditMode) {
      const selectedCount = formData.selectedCatIds.length;
      if (selectedCount > 0 && cageSupplyItems.length > 0) {
        const firstItemId = cageSupplyItems[0].id;
        setFormData((prev) => {
          const hasOtherNonZero = prev.cage_needs.some(
            (cn) => cn.supply_item_id !== firstItemId && cn.quantity > 0
          );
          if (hasOtherNonZero) return prev;
          return {
            ...prev,
            cage_needs: prev.cage_needs.map((cn) =>
              cn.supply_item_id === firstItemId
                ? { ...cn, quantity: selectedCount }
                : cn
            ),
          };
        });
      }
    }
  }, [formData.selectedCatIds.length, cageSupplyItems, isEditMode]);

  const validateStep = (step: number): boolean => {
    const newErrors: Record<string, string> = {};

    if (step <= 1) {
      if (!formData.plan_name.trim()) newErrors.plan_name = '请输入计划名称';
      if (!formData.colony_id) newErrors.colony_id = '请选择所属群落';
      if (!formData.plan_date) newErrors.plan_date = '请选择计划日期';
      if (formData.trapper_ids.length === 0) newErrors.trapper_ids = '请至少选择一名诱捕人';
    }

    if (step <= 2) {
      if (formData.selectedCatIds.length === 0) {
        newErrors.selectedCatIds = '请至少选择一只目标猫只';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const goToNextStep = () => {
    if (validateStep(currentStep)) {
      setCurrentStep((prev) => Math.min(3, prev + 1));
    }
  };

  const goToPrevStep = () => {
    setCurrentStep((prev) => Math.max(1, prev - 1));
  };

  const handleSubmit = () => {
    if (!validateStep(currentStep)) return;

    const target_cats: TnrPlanTargetCat[] = formData.selectedCatIds.map((catId) => {
      if (isEditMode && editingPlan) {
        const existing = editingPlan.target_cats.find((tc) => tc.cat_id === catId);
        if (existing) return existing;
      }
      return {
        cat_id: catId,
        status: 'pending',
        tnr_record_id: null,
        notes: '',
      };
    });

    const payload = {
      plan_name: formData.plan_name.trim(),
      colony_id: formData.colony_id,
      plan_date: formData.plan_date,
      trap_location: formData.trap_location.trim(),
      trapper_ids: formData.trapper_ids,
      hospital_id: formData.hospital_id || null,
      expected_surgery_date: formData.expected_surgery_date || null,
      cage_needs: formData.cage_needs.filter((cn) => cn.quantity > 0),
      target_cats,
      status: (isEditMode && editingPlan ? editingPlan.status : 'planned') as TnrPlanStatus,
      cancel_reason: editingPlan?.cancel_reason || null,
      cancelled_at: editingPlan?.cancelled_at || null,
      notes: formData.notes.trim(),
      created_by: 'user-001',
    };

    if (isEditMode && id) {
      updateTnrPlan(id, payload);
      navigate(`/tnr-plans/${id}`);
    } else {
      addTnrPlan(payload);
      navigate('/tnr-plans');
    }
  };

  const handleCancel = () => {
    if (isEditMode && id) {
      navigate(`/tnr-plans/${id}`);
    } else {
      navigate('/tnr-plans');
    }
  };

  const renderRequired = (required: boolean) =>
    required ? <span className="text-red-500">*</span> : null;

  const selectedColony: Colony | undefined = colonies.find((c) => c.id === formData.colony_id);
  const selectedHospital = hospitals.find((h) => h.id === formData.hospital_id);
  const selectedTrappers = trapperUsers.filter((u) => formData.trapper_ids.includes(u.id));
  const selectedCats = cats.filter((c) => formData.selectedCatIds.includes(c.id));
  const totalCageQty = formData.cage_needs.reduce((s, cn) => s + cn.quantity, 0);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex items-center gap-4">
        <button
          onClick={handleCancel}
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
            {isEditMode && editingPlan ? (
              <>
                <Link
                  to={`/tnr-plans/${editingPlan.id}`}
                  className="hover:text-primary-600"
                >
                  {editingPlan.plan_name}
                </Link>
                <span>/</span>
              </>
            ) : null}
            <span className="text-stone-700">{isEditMode ? '编辑' : '新建'}</span>
          </nav>
          <h1 className="mt-0.5 text-xl font-bold text-stone-800">{pageTitle}</h1>
        </div>
      </div>

      <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-soft">
        <div className="flex items-start justify-between">
          {STEPS.map((step, index) => {
            const isActive = currentStep === step.id;
            const isDone = currentStep > step.id;
            return (
              <div key={step.id} className="relative flex-1 first:pl-0 last:pr-0">
                {index < STEPS.length - 1 && (
                  <div className="absolute left-1/2 top-6 h-0.5 w-full -translate-y-1/2 z-0">
                    <div
                      className={cn(
                        'h-full transition-all duration-500',
                        isDone ? 'bg-gradient-to-r from-primary-400 to-primary-500' : 'bg-stone-200'
                      )}
                    />
                  </div>
                )}
                <div className="relative z-10 flex flex-col items-center">
                  <div
                    className={cn(
                      'flex h-12 w-12 items-center justify-center rounded-full shadow-md ring-4 ring-white transition-all',
                      isDone
                        ? 'bg-gradient-to-br from-primary-500 to-primary-600'
                        : isActive
                          ? 'bg-gradient-to-br from-primary-500 to-primary-600 scale-110 shadow-lg ring-primary-200'
                          : 'bg-stone-200'
                    )}
                  >
                    {isDone ? (
                      <Check className="h-5 w-5 text-white" />
                    ) : (
                      <span
                        className={cn(
                          'text-lg font-bold',
                          isActive ? 'text-white' : 'text-stone-500'
                        )}
                      >
                        {step.id}
                      </span>
                    )}
                  </div>
                  <h3
                    className={cn(
                      'mt-3 text-sm font-semibold',
                      isActive ? 'text-primary-600' : isDone ? 'text-stone-700' : 'text-stone-400'
                    )}
                  >
                    {step.title}
                  </h3>
                  <p className="mt-0.5 text-xs text-stone-500 text-center max-w-[140px]">
                    {step.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="space-y-6">
        {currentStep === 1 && (
          <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-soft space-y-6">
            <div className="flex items-center gap-2 border-b border-stone-100 pb-4">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                <FileText className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-stone-800">基本信息</h2>
                <p className="text-xs text-stone-500">填写计划的基础信息与人员安排</p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <div className="md:col-span-2">
                <label className="mb-2 block text-sm font-medium text-stone-700">
                  计划名称 {renderRequired(true)}
                </label>
                <input
                  type="text"
                  value={formData.plan_name}
                  onChange={(e) => setField('plan_name', e.target.value)}
                  placeholder="例如：樱花小区3月TNR行动"
                  className={cn(
                    'w-full rounded-xl border bg-stone-50 px-4 py-2.5 text-sm text-stone-700 placeholder:text-stone-400 focus:bg-white focus:outline-none focus:ring-2',
                    errors.plan_name
                      ? 'border-red-300 focus:border-red-400 focus:ring-red-100'
                      : 'border-stone-200 focus:border-primary-400 focus:ring-primary-100'
                  )}
                />
                {errors.plan_name && (
                  <p className="mt-1 flex items-center gap-1 text-xs text-red-500">
                    <AlertCircle className="h-3 w-3" />
                    {errors.plan_name}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-stone-700">
                  所属群落 {renderRequired(true)}
                </label>
                <select
                  value={formData.colony_id}
                  onChange={(e) => setField('colony_id', e.target.value)}
                  className={cn(
                    'w-full rounded-xl border bg-stone-50 px-4 py-2.5 text-sm text-stone-700 focus:bg-white focus:outline-none focus:ring-2',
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
                {errors.colony_id && (
                  <p className="mt-1 flex items-center gap-1 text-xs text-red-500">
                    <AlertCircle className="h-3 w-3" />
                    {errors.colony_id}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-stone-700">
                  计划日期 {renderRequired(true)}
                </label>
                <div className="relative">
                  <CalendarDays className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                  <input
                    type="date"
                    value={formData.plan_date}
                    onChange={(e) => setField('plan_date', e.target.value)}
                    className={cn(
                      'w-full rounded-xl border bg-stone-50 py-2.5 pl-10 pr-4 text-sm text-stone-700 focus:bg-white focus:outline-none focus:ring-2',
                      errors.plan_date
                        ? 'border-red-300 focus:border-red-400 focus:ring-red-100'
                        : 'border-stone-200 focus:border-primary-400 focus:ring-primary-100'
                    )}
                  />
                </div>
                {errors.plan_date && (
                  <p className="mt-1 flex items-center gap-1 text-xs text-red-500">
                    <AlertCircle className="h-3 w-3" />
                    {errors.plan_date}
                  </p>
                )}
              </div>

              <div className="md:col-span-2">
                <label className="mb-2 block text-sm font-medium text-stone-700">
                  诱捕地点
                </label>
                <div className="relative">
                  <MapPin className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-stone-400" />
                  <input
                    type="text"
                    value={formData.trap_location}
                    onChange={(e) => setField('trap_location', e.target.value)}
                    placeholder="默认使用群落地址，可手动修改"
                    className="w-full rounded-xl border border-stone-200 bg-stone-50 py-2.5 pl-10 pr-4 text-sm text-stone-700 placeholder:text-stone-400 focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-stone-700">
                  预计医院
                </label>
                <select
                  value={formData.hospital_id}
                  onChange={(e) => setField('hospital_id', e.target.value)}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 px-4 py-2.5 text-sm text-stone-700 focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
                >
                  <option value="">请选择预计医院...</option>
                  {hospitals.filter((h) => h.is_active).map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-stone-700">
                  预计手术日期
                </label>
                <div className="relative">
                  <Clock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                  <input
                    type="date"
                    value={formData.expected_surgery_date}
                    onChange={(e) => setField('expected_surgery_date', e.target.value)}
                    placeholder="默认计划日期后1天"
                    className="w-full rounded-xl border border-stone-200 bg-stone-50 py-2.5 pl-10 pr-4 text-sm text-stone-700 placeholder:text-stone-400 focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
                  />
                </div>
              </div>

              <div className="md:col-span-2">
                <label className="mb-2 block text-sm font-medium text-stone-700">
                  诱捕人 {renderRequired(true)}
                </label>
                <div
                  className={cn(
                    'rounded-xl border bg-stone-50 p-4',
                    errors.trapper_ids ? 'border-red-300' : 'border-stone-200'
                  )}
                >
                  {trapperUsers.length === 0 ? (
                    <p className="text-sm text-stone-400 py-2 text-center">暂无可用诱捕人</p>
                  ) : (
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
                      {trapperUsers.map((u) => {
                        const checked = formData.trapper_ids.includes(u.id);
                        return (
                          <label
                            key={u.id}
                            className={cn(
                              'flex items-center gap-2 rounded-lg px-3 py-2 cursor-pointer transition-all border',
                              checked
                                ? 'bg-primary-50 border-primary-200'
                                : 'bg-white border-stone-200 hover:bg-stone-50'
                            )}
                          >
                            <span
                              className={cn(
                                'flex h-5 w-5 items-center justify-center rounded border transition-colors',
                                checked
                                  ? 'border-primary-500 bg-primary-500 text-white'
                                  : 'border-stone-300 bg-white'
                              )}
                            >
                              {checked && <Check className="h-3 w-3" />}
                            </span>
                            <input
                              type="checkbox"
                              className="hidden"
                              checked={checked}
                              onChange={() => toggleTrapper(u.id)}
                            />
                            <span className="text-sm font-medium text-stone-700 truncate">
                              {u.name}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>
                {errors.trapper_ids && (
                  <p className="mt-1 flex items-center gap-1 text-xs text-red-500">
                    <AlertCircle className="h-3 w-3" />
                    {errors.trapper_ids}
                  </p>
                )}
              </div>

              <div className="md:col-span-2">
                <label className="mb-2 block text-sm font-medium text-stone-700">
                  备注
                </label>
                <textarea
                  rows={3}
                  value={formData.notes}
                  onChange={(e) => setField('notes', e.target.value)}
                  placeholder="特殊需求、注意事项等..."
                  className="w-full resize-none rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-sm text-stone-700 placeholder:text-stone-400 focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
                />
              </div>
            </div>
          </div>
        )}

        {currentStep === 2 && (
          <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-soft space-y-6">
            <div className="flex items-center justify-between border-b border-stone-100 pb-4">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <CatIcon className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-stone-800">选择目标猫只</h2>
                  <p className="text-xs text-stone-500">
                    {formData.colony_id
                      ? `${selectedColony?.name || ''}中未绝育的猫只`
                      : '请先在步骤1中选择群落'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                {formData.colony_id && colonyCats.length > 0 && (
                  <button
                    type="button"
                    onClick={toggleSelectAllThisPage}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-medium text-stone-600 hover:bg-stone-50 transition-colors"
                  >
                    <span
                      className={cn(
                        'flex h-4 w-4 items-center justify-center rounded border transition-colors',
                        allPageSelected
                          ? 'border-primary-500 bg-primary-500 text-white'
                          : somePageSelected
                            ? 'border-primary-400 bg-primary-100 text-primary-600'
                            : 'border-stone-300 bg-white'
                      )}
                    >
                      {allPageSelected ? (
                        <Check className="h-2.5 w-2.5" />
                      ) : somePageSelected ? (
                        <span className="w-2 h-0.5 bg-primary-600" />
                      ) : null}
                    </span>
                    全选本页
                  </button>
                )}
                <div
                  className={cn(
                    'inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-semibold',
                    formData.selectedCatIds.length > 0
                      ? 'bg-primary-50 text-primary-700'
                      : 'bg-stone-100 text-stone-500'
                  )}
                >
                  <CatIcon className="h-4 w-4" />
                  已选 {formData.selectedCatIds.length} 只
                </div>
              </div>
            </div>

            {errors.selectedCatIds && (
              <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3">
                <AlertCircle className="h-4 w-4 text-red-500 mt-0.5 flex-shrink-0" />
                <p className="text-sm text-red-600">{errors.selectedCatIds}</p>
              </div>
            )}

            {!formData.colony_id ? (
              <div className="rounded-xl bg-stone-50 p-12 text-center">
                <MapPin className="mx-auto h-10 w-10 text-stone-300" />
                <p className="mt-3 text-sm font-medium text-stone-600">请先在步骤1中选择群落</p>
                <p className="mt-1 text-xs text-stone-500">选择后将显示该群落中未绝育的猫只列表</p>
              </div>
            ) : colonyCats.length === 0 ? (
              <div className="rounded-xl bg-stone-50 p-12 text-center">
                <CatIcon className="mx-auto h-10 w-10 text-stone-300" />
                <p className="mt-3 text-sm font-medium text-stone-600">该群落暂无未绝育的猫只</p>
                <p className="mt-1 text-xs text-stone-500">所有猫只已完成绝育，无需选择</p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                  {pagedCats.map((cat: Cat) => {
                    const checked = formData.selectedCatIds.includes(cat.id);
                    return (
                      <label
                        key={cat.id}
                        className={cn(
                          'relative cursor-pointer rounded-xl border p-3 transition-all',
                          checked
                            ? 'border-primary-300 bg-primary-50/50 shadow-sm ring-2 ring-primary-100'
                            : 'border-stone-200 bg-white hover:border-stone-300 hover:shadow-sm'
                        )}
                      >
                        <div className="absolute top-2.5 right-2.5">
                          <span
                            className={cn(
                              'flex h-5 w-5 items-center justify-center rounded-md border-2 transition-all',
                              checked
                                ? 'border-primary-500 bg-primary-500 text-white'
                                : 'border-stone-300 bg-white'
                            )}
                          >
                            {checked && <Check className="h-3 w-3" />}
                          </span>
                        </div>
                        <input
                          type="checkbox"
                          className="hidden"
                          checked={checked}
                          onChange={() => toggleCat(cat.id)}
                        />
                        <div className="flex items-start gap-3 pr-8">
                          <div
                            className={cn(
                              'flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br shadow-sm ring-2 ring-white',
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
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-stone-800 truncate">
                              {cat.name}
                            </p>
                            <p className="text-xs text-stone-500 mt-0.5">
                              {cat.gender} · {cat.color_pattern}
                            </p>
                            <div className="flex flex-wrap gap-1 mt-1.5">
                              <span className="inline-flex items-center rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-medium text-stone-600">
                                {cat.age_category}
                              </span>
                              <span
                                className={cn(
                                  'inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium',
                                  cat.status === '健康'
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : 'bg-amber-50 text-amber-700'
                                )}
                              >
                                {cat.status}
                              </span>
                            </div>
                          </div>
                        </div>
                      </label>
                    );
                  })}
                </div>

                {totalCatPages > 1 && (
                  <div className="flex items-center justify-center gap-2 pt-2 border-t border-stone-100">
                    <button
                      type="button"
                      onClick={() => setCatPage((p) => Math.max(1, p - 1))}
                      disabled={catPage === 1}
                      className={cn(
                        'flex h-8 w-8 items-center justify-center rounded-lg border text-stone-600 transition-colors',
                        catPage === 1
                          ? 'border-stone-200 bg-stone-50 opacity-50 cursor-not-allowed'
                          : 'border-stone-200 hover:bg-stone-50'
                      )}
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <div className="flex items-center gap-1">
                      {Array.from({ length: totalCatPages }, (_, i) => i + 1).map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setCatPage(p)}
                          className={cn(
                            'h-8 w-8 rounded-lg text-sm font-medium transition-all',
                            catPage === p
                              ? 'bg-primary-500 text-white shadow-sm'
                              : 'text-stone-600 hover:bg-stone-50'
                          )}
                        >
                          {p}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => setCatPage((p) => Math.min(totalCatPages, p + 1))}
                      disabled={catPage === totalCatPages}
                      className={cn(
                        'flex h-8 w-8 items-center justify-center rounded-lg border text-stone-600 transition-colors',
                        catPage === totalCatPages
                          ? 'border-stone-200 bg-stone-50 opacity-50 cursor-not-allowed'
                          : 'border-stone-200 hover:bg-stone-50'
                      )}
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                )}

                <div className="rounded-xl border border-stone-200 bg-gradient-to-r from-primary-50 to-accent-50 p-4">
                  <div className="flex items-center justify-between flex-wrap gap-3">
                    <div>
                      <p className="text-xs text-stone-600">选择统计</p>
                      <p className="mt-0.5 text-lg font-bold text-stone-800">
                        共选择 <span className="text-primary-600">{formData.selectedCatIds.length}</span> 只猫只
                        <span className="text-sm font-normal text-stone-500 ml-2">
                          / 群落共 {colonyCats.length} 只未绝育
                        </span>
                      </p>
                    </div>
                    <div className="text-xs text-stone-500">
                      建议每只猫分配1个诱捕笼，笼具需求将在下一步自动估算
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {currentStep === 3 && (
          <div className="space-y-6">
            {conflicts.length > 0 && (
              <div className="rounded-2xl border border-red-200 bg-red-50/50 p-5 shadow-soft">
                <div className="flex items-start gap-3 mb-3">
                  <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-red-100 text-red-600">
                    <AlertTriangle className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-red-800">资源冲突警告</h3>
                    <p className="text-xs text-red-600 mt-0.5">
                      检测到 {conflicts.length} 个潜在资源冲突，请评估后决定是否继续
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

            <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-soft space-y-5">
              <div className="flex items-center gap-2 border-b border-stone-100 pb-4">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                  <Box className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-stone-800">笼具需求</h2>
                  <p className="text-xs text-stone-500">按物资类型填写需要的诱捕笼数量</p>
                </div>
              </div>

              {cageSupplyItems.length === 0 ? (
                <div className="rounded-xl bg-stone-50 p-8 text-center">
                  <Box className="mx-auto h-8 w-8 text-stone-300" />
                  <p className="mt-2 text-sm text-stone-500">暂无「诱捕笼」类别的物资记录</p>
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
                          可用库存
                        </th>
                        <th className="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wider text-stone-500 w-48">
                          需要数量
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {cageSupplyItems.map((s: SupplyItem) => {
                        const need = formData.cage_needs.find(
                          (cn) => cn.supply_item_id === s.id
                        );
                        const qty = need?.quantity ?? 0;
                        const insufficient = qty > s.available_quantity;
                        return (
                          <tr key={s.id} className="hover:bg-stone-50/50">
                            <td className="px-4 py-3 text-sm font-medium text-stone-800">
                              {s.name}
                            </td>
                            <td className="px-4 py-3 text-sm text-stone-600">
                              {s.model || '-'}
                            </td>
                            <td className="px-4 py-3 text-center">
                              <span
                                className={cn(
                                  'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
                                  s.available_quantity > 0
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : 'bg-stone-100 text-stone-500'
                                )}
                              >
                                {s.available_quantity} / {s.total_quantity}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex items-center justify-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => updateCageNeed(s.id, qty - 1)}
                                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-stone-200 text-stone-600 hover:bg-stone-50 transition-colors"
                                >
                                  -
                                </button>
                                <input
                                  type="number"
                                  min={0}
                                  value={qty}
                                  onChange={(e) =>
                                    updateCageNeed(s.id, Math.max(0, Number(e.target.value) || 0))
                                  }
                                  className={cn(
                                    'w-16 rounded-lg border bg-white px-2 py-1.5 text-center text-sm font-semibold text-stone-800 focus:outline-none focus:ring-2',
                                    insufficient
                                      ? 'border-red-300 focus:border-red-400 focus:ring-red-100'
                                      : 'border-stone-200 focus:border-primary-400 focus:ring-primary-100'
                                  )}
                                />
                                <button
                                  type="button"
                                  onClick={() => updateCageNeed(s.id, qty + 1)}
                                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-stone-200 text-stone-600 hover:bg-stone-50 transition-colors"
                                >
                                  +
                                </button>
                                {insufficient && (
                                  <AlertTriangle className="h-4 w-4 text-red-500" />
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="flex items-center justify-between rounded-xl bg-stone-50 p-3">
                <p className="text-sm text-stone-600">
                  总需求笼具数量：
                  <span className="font-bold text-stone-800 ml-1">{totalCageQty}</span> 个
                </p>
                <p className="text-xs text-stone-500">
                  （按已选 {formData.selectedCatIds.length} 只猫，建议每只1个笼具估算）
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-soft space-y-5">
              <div className="flex items-center gap-2 border-b border-stone-100 pb-4">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <Check className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-stone-800">信息汇总确认</h2>
                  <p className="text-xs text-stone-500">请确认以下信息，确认无误后提交</p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-xl bg-stone-50 p-4">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-stone-500 mb-2">
                    基本信息
                  </h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-stone-500">计划名称</span>
                      <span className="font-medium text-stone-800">{formData.plan_name || '-'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-stone-500">所属群落</span>
                      <span className="font-medium text-stone-800">{selectedColony?.name || '-'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-stone-500">计划日期</span>
                      <span className="font-medium text-stone-800">{formatDate(formData.plan_date) || '-'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-stone-500">预计医院</span>
                      <span className="font-medium text-stone-800">{selectedHospital?.name || '-'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-stone-500">预计手术日期</span>
                      <span className="font-medium text-stone-800">
                        {formatDate(formData.expected_surgery_date) || '-'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl bg-stone-50 p-4">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-stone-500 mb-2">
                    人员与猫只
                  </h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between items-start">
                      <span className="text-stone-500 pt-0.5">诱捕人 ({selectedTrappers.length})</span>
                      <div className="flex flex-wrap justify-end gap-1 max-w-[60%]">
                        {selectedTrappers.map((u: User) => (
                          <span
                            key={u.id}
                            className="inline-flex items-center rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-medium text-blue-700"
                          >
                            {u.name}
                          </span>
                        ))}
                        {selectedTrappers.length === 0 && (
                          <span className="text-stone-400">-</span>
                        )}
                      </div>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-stone-500">目标猫只</span>
                      <span className="font-bold text-primary-600">
                        {selectedCats.length} 只
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-stone-500">笼具总需求</span>
                      <span className="font-medium text-stone-800">{totalCageQty} 个</span>
                    </div>
                  </div>
                </div>

                <div className="md:col-span-2 rounded-xl bg-stone-50 p-4">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-stone-500 mb-2">
                    已选猫只列表 ({selectedCats.length})
                  </h4>
                  {selectedCats.length === 0 ? (
                    <p className="text-sm text-stone-400 py-2">未选择猫只</p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {selectedCats.slice(0, 20).map((c: Cat) => (
                        <span
                          key={c.id}
                          className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-xs font-medium text-stone-700 border border-stone-200"
                        >
                          <span
                            className={cn(
                              'flex h-4 w-4 items-center justify-center rounded-full bg-gradient-to-br text-white text-[8px] font-bold',
                              hashColor(c.name)
                            )}
                          >
                            {c.name.slice(0, 1)}
                          </span>
                          {c.name}
                        </span>
                      ))}
                      {selectedCats.length > 20 && (
                        <span className="inline-flex items-center rounded-full bg-stone-100 px-2.5 py-1 text-xs font-medium text-stone-600">
                          +{selectedCats.length - 20} 更多
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {formData.notes && (
                  <div className="md:col-span-2 rounded-xl bg-stone-50 p-4">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-stone-500 mb-2">
                      备注
                    </h4>
                    <p className="text-sm text-stone-700 whitespace-pre-wrap">{formData.notes}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="sticky bottom-6 z-10 mx-auto max-w-xl">
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white/90 p-4 shadow-lg backdrop-blur">
          <div className="text-xs text-stone-500">
            步骤 <span className="font-bold text-stone-700">{currentStep}</span> / {STEPS.length}
          </div>
          <div className="flex items-center gap-3">
            {currentStep > 1 && (
              <button
                type="button"
                onClick={goToPrevStep}
                className="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-5 py-2.5 text-sm font-medium text-stone-600 transition-colors hover:bg-stone-50"
              >
                <ChevronLeft className="h-4 w-4" />
                上一步
              </button>
            )}
            <button
              type="button"
              onClick={handleCancel}
              className="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-5 py-2.5 text-sm font-medium text-stone-600 transition-colors hover:bg-stone-50"
            >
              <X className="h-4 w-4" />
              取消
            </button>
            {currentStep < 3 ? (
              <button
                type="button"
                onClick={goToNextStep}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary-500 to-primary-600 px-5 py-2.5 text-sm font-medium text-white shadow-md shadow-primary-500/25 transition-all hover:shadow-lg hover:shadow-primary-500/30 active:scale-[0.98]"
              >
                下一步
                <ChevronRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmit}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary-500 to-primary-600 px-5 py-2.5 text-sm font-medium text-white shadow-md shadow-primary-500/25 transition-all hover:shadow-lg hover:shadow-primary-500/30 active:scale-[0.98]"
              >
                <Save className="h-4 w-4" />
                {isEditMode ? '保存修改' : '创建计划'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
