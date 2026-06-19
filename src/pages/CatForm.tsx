import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Save,
  X,
  Baby,
  CalendarDays,
  Upload,
  Info,
  AlertCircle,
} from 'lucide-react';
import { useAppStore } from '@/store';
import { COLOR_PATTERNS, GENDERS, CAT_STATUSES } from '@/constants';
import { formatDate, monthsToAgeCategory } from '@/utils/helpers';
import { cn } from '@/lib/utils';
import { StatusBadge } from '@/components/ui/StatusBadge';
import type { ColorPattern, Gender, CatStatus, AgeCategory, Cat } from '@/types';

interface FormData {
  colony_id: string;
  name: string;
  color_pattern: ColorPattern;
  gender: Gender;
  estimated_age_months: number;
  is_kitten: boolean;
  is_neutered: boolean;
  is_ear_tipped: boolean;
  photo_url: string;
  identifying_features: string;
  first_seen: string;
  status: CatStatus;
  expected_neuter_age_weeks: number | null;
}

const DEFAULT_FORM: FormData = {
  colony_id: '',
  name: '',
  color_pattern: '橘猫',
  gender: '未知',
  estimated_age_months: 12,
  is_kitten: false,
  is_neutered: false,
  is_ear_tipped: false,
  photo_url: '',
  identifying_features: '',
  first_seen: formatDate(new Date()),
  status: '健康',
  expected_neuter_age_weeks: null,
};

function getInitialAgeCategory(months: number): AgeCategory {
  return monthsToAgeCategory(months);
}

export default function CatForm() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const colonyIdFromQuery = searchParams.get('colonyId');
  const catNameFromQuery = searchParams.get('name');
  const navigate = useNavigate();

  const isEditMode = id !== 'new' && !!id;
  const pageTitle = isEditMode ? '编辑猫只档案' : '新建猫只档案';

  const { cats, colonies, addCat, updateCat } = useAppStore();

  const editingCat = useMemo(() => {
    if (!isEditMode) return null;
    return cats.find((c) => c.id === id) || null;
  }, [cats, id, isEditMode]);

  const [formData, setFormData] = useState<FormData>(DEFAULT_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showAgeHint, setShowAgeHint] = useState(false);
  const [autoKittenMessage, setAutoKittenMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isEditMode && editingCat) {
      setFormData({
        colony_id: editingCat.colony_id,
        name: editingCat.name,
        color_pattern: editingCat.color_pattern,
        gender: editingCat.gender,
        estimated_age_months: editingCat.estimated_age_months,
        is_kitten: editingCat.is_kitten,
        is_neutered: editingCat.is_neutered,
        is_ear_tipped: editingCat.is_ear_tipped,
        photo_url: editingCat.photo_url,
        identifying_features: editingCat.identifying_features,
        first_seen: editingCat.first_seen,
        status: editingCat.status,
        expected_neuter_age_weeks: editingCat.expected_neuter_age_weeks,
      });
    }
  }, [isEditMode, editingCat]);

  useEffect(() => {
    if (!isEditMode) {
      if (colonyIdFromQuery) {
        setFormData((prev) => ({ ...prev, colony_id: colonyIdFromQuery }));
      }
      if (catNameFromQuery) {
        setFormData((prev) => ({ ...prev, name: catNameFromQuery }));
      }
    }
  }, [isEditMode, colonyIdFromQuery, catNameFromQuery]);

  useEffect(() => {
    const autoIsKitten = formData.estimated_age_months < 6;
    if (autoIsKitten !== formData.is_kitten && showAgeHint) {
      return;
    }
    if (autoIsKitten !== formData.is_kitten) {
      setAutoKittenMessage(
        autoIsKitten
          ? `月龄 < 6月，自动判定为幼猫`
          : `月龄 ≥ 6月，自动判定为非幼猫`
      );
      const timeout = setTimeout(() => {
        setAutoKittenMessage(null);
      }, 3000);
      return () => clearTimeout(timeout);
    }
  }, [formData.estimated_age_months, formData.is_kitten, showAgeHint]);

  const ageCategoryPreview: AgeCategory = getInitialAgeCategory(
    formData.estimated_age_months
  );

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

  const handleAgeMonthsChange = (value: number) => {
    const safeValue = Math.max(0, Math.min(240, value));
    const autoIsKitten = safeValue < 6;
    setField('estimated_age_months', safeValue);
    if (!showAgeHint) {
      setField('is_kitten', autoIsKitten);
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!formData.colony_id) newErrors.colony_id = '请选择所属群落';
    if (!formData.name.trim()) newErrors.name = '请输入猫只名称';
    if (formData.estimated_age_months <= 0) {
      newErrors.estimated_age_months = '预估月龄必须大于0';
    }
    if (formData.is_kitten && formData.expected_neuter_age_weeks !== null) {
      if (formData.expected_neuter_age_weeks < 8) {
        newErrors.expected_neuter_age_weeks = '预计绝育周龄通常不早于8周';
      }
      if (formData.expected_neuter_age_weeks > 26) {
        newErrors.expected_neuter_age_weeks = '预计绝育周龄通常不晚于26周';
      }
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    const catPayload: Omit<Cat, 'id'> = {
      colony_id: formData.colony_id,
      name: formData.name.trim(),
      color_pattern: formData.color_pattern,
      gender: formData.gender,
      estimated_age_months: formData.estimated_age_months,
      age_category: getInitialAgeCategory(formData.estimated_age_months),
      is_neutered: formData.is_neutered,
      is_ear_tipped: formData.is_ear_tipped,
      is_kitten: formData.is_kitten,
      expected_neuter_age_weeks: formData.is_kitten
        ? formData.expected_neuter_age_weeks
        : null,
      identifying_features: formData.identifying_features.trim(),
      photo_url: formData.photo_url.trim(),
      status: formData.status,
      first_seen: formData.first_seen,
    };

    if (isEditMode && id) {
      updateCat(id, catPayload);
    } else {
      addCat(catPayload);
    }
    navigate('/cats');
  };

  const handleCancel = () => {
    if (isEditMode && id) {
      navigate(`/cats/${id}`);
    } else {
      navigate('/cats');
    }
  };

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
            <Link to="/cats" className="hover:text-primary-600">
              猫只档案
            </Link>
            <span>/</span>
            {isEditMode && editingCat ? (
              <>
                <Link
                  to={`/cats/${editingCat.id}`}
                  className="hover:text-primary-600"
                >
                  {editingCat.name}
                </Link>
                <span>/</span>
              </>
            ) : null}
            <span className="text-stone-700">{isEditMode ? '编辑' : '新建'}</span>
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

            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-medium text-stone-700">
                猫只名称 <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setField('name', e.target.value)}
                placeholder="给这只猫起个名字..."
                className={cn(
                  'w-full rounded-xl border bg-stone-50 px-4 py-2.5 text-sm text-stone-700 placeholder:text-stone-400 focus:bg-white focus:outline-none focus:ring-2',
                  errors.name
                    ? 'border-red-300 focus:border-red-400 focus:ring-red-100'
                    : 'border-stone-200 focus:border-primary-400 focus:ring-primary-100'
                )}
              />
              {errors.name && (
                <p className="mt-1 flex items-center gap-1 text-xs text-red-500">
                  <AlertCircle className="h-3 w-3" />
                  {errors.name}
                </p>
              )}
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-stone-700">
                花色
              </label>
              <select
                value={formData.color_pattern}
                onChange={(e) =>
                  setField('color_pattern', e.target.value as ColorPattern)
                }
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-4 py-2.5 text-sm text-stone-700 focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
              >
                {COLOR_PATTERNS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-stone-700">
                性别
              </label>
              <div className="flex gap-2 rounded-xl border border-stone-200 bg-stone-50 p-1">
                {GENDERS.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setField('gender', g)}
                    className={cn(
                      'flex-1 rounded-lg px-3 py-2 text-sm font-medium transition-all',
                      formData.gender === g
                        ? g === '公'
                          ? 'bg-sky-500 text-white shadow-sm'
                          : g === '母'
                          ? 'bg-rose-500 text-white shadow-sm'
                          : 'bg-stone-600 text-white shadow-sm'
                        : 'text-stone-600 hover:bg-white'
                    )}
                  >
                    {g === '公' ? '♂ ' : g === '母' ? '♀ ' : '? '}
                    {g}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-soft">
          <h2 className="mb-5 text-base font-bold text-stone-800">年龄与生育状态</h2>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-stone-700">
                预估月龄 <span className="text-red-500">*</span>
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="number"
                  min={1}
                  max={240}
                  value={formData.estimated_age_months}
                  onChange={(e) =>
                    handleAgeMonthsChange(Number(e.target.value) || 0)
                  }
                  className={cn(
                    'flex-1 rounded-xl border bg-stone-50 px-4 py-2.5 text-sm text-stone-700 focus:bg-white focus:outline-none focus:ring-2',
                    errors.estimated_age_months
                      ? 'border-red-300 focus:border-red-400 focus:ring-red-100'
                      : 'border-stone-200 focus:border-primary-400 focus:ring-primary-100'
                  )}
                />
                <span className="text-sm text-stone-500">月</span>
              </div>
              <div className="mt-2 flex items-center justify-between">
                <span className="text-xs text-stone-400">
                  年龄段: {ageCategoryPreview}
                </span>
                {autoKittenMessage && (
                  <span className="text-xs text-amber-600">
                    {autoKittenMessage}
                  </span>
                )}
              </div>
              {errors.estimated_age_months && (
                <p className="mt-1 flex items-center gap-1 text-xs text-red-500">
                  <AlertCircle className="h-3 w-3" />
                  {errors.estimated_age_months}
                </p>
              )}
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <label className="text-sm font-medium text-stone-700">
                  是否为幼猫
                </label>
                <button
                  type="button"
                  onClick={() => setShowAgeHint(!showAgeHint)}
                  className={cn(
                    'text-xs transition-colors',
                    showAgeHint ? 'text-primary-600' : 'text-stone-400 hover:text-stone-600'
                  )}
                >
                  {showAgeHint ? '已锁定手动调整' : '自动判定，点击手动调整'}
                </button>
              </div>
              <div
                className={cn(
                  'flex items-center justify-between rounded-xl border p-4',
                  formData.is_kitten
                    ? 'border-pink-200 bg-pink-50'
                    : 'border-stone-200 bg-stone-50'
                )}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={cn(
                      'flex h-10 w-10 items-center justify-center rounded-lg',
                      formData.is_kitten ? 'bg-pink-100 text-pink-600' : 'bg-stone-100 text-stone-500'
                    )}
                  >
                    <Baby className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-stone-800">
                      {formData.is_kitten ? '幼猫（<6月龄）' : '成体/亚成体'}
                    </p>
                    <p className="text-xs text-stone-500">
                      {formData.is_kitten
                        ? '需要特别关注成长与绝育时间'
                        : '按照常规观察周期管理'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setField('is_kitten', !formData.is_kitten)}
                  disabled={!showAgeHint && formData.estimated_age_months < 6}
                  className={cn(
                    'relative h-6 w-11 rounded-full transition-colors',
                    formData.is_kitten ? 'bg-pink-500' : 'bg-stone-300',
                    !showAgeHint && formData.estimated_age_months < 6 && 'opacity-60 cursor-not-allowed'
                  )}
                >
                  <span
                    className={cn(
                      'absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-all',
                      formData.is_kitten ? 'left-[1.375rem]' : 'left-0.5'
                    )}
                  />
                </button>
              </div>
            </div>

            {formData.is_kitten && (
              <div className="md:col-span-2">
                <div className="mb-2 flex items-center justify-between">
                  <label className="text-sm font-medium text-stone-700">
                    预计绝育周龄
                  </label>
                  <span className="text-xs text-stone-400">
                    通常建议 12 ~ 16 周龄绝育
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    min={0}
                    max={52}
                    value={formData.expected_neuter_age_weeks ?? ''}
                    onChange={(e) => {
                      const v = e.target.value;
                      setField(
                        'expected_neuter_age_weeks',
                        v === '' ? null : Math.max(0, Math.min(52, Number(v)))
                      );
                    }}
                    placeholder="12"
                    className={cn(
                      'w-32 rounded-xl border bg-stone-50 px-4 py-2.5 text-sm text-stone-700 placeholder:text-stone-400 focus:bg-white focus:outline-none focus:ring-2',
                      errors.expected_neuter_age_weeks
                        ? 'border-red-300 focus:border-red-400 focus:ring-red-100'
                        : 'border-stone-200 focus:border-primary-400 focus:ring-primary-100'
                    )}
                  />
                  <span className="text-sm text-stone-500">周</span>
                  {formData.expected_neuter_age_weeks &&
                    formData.expected_neuter_age_weeks >= 12 && (
                      <StatusBadge
                        status="已到绝育适龄"
                        type="success"
                      />
                    )}
                  {formData.expected_neuter_age_weeks &&
                    formData.expected_neuter_age_weeks < 12 && (
                      <StatusBadge
                        status="待绝育"
                        type="warning"
                      />
                    )}
                </div>
                {errors.expected_neuter_age_weeks && (
                  <p className="mt-1 flex items-center gap-1 text-xs text-red-500">
                    <AlertCircle className="h-3 w-3" />
                    {errors.expected_neuter_age_weeks}
                  </p>
                )}
              </div>
            )}

            <div>
              <label className="mb-2 block text-sm font-medium text-stone-700">
                是否绝育
              </label>
              <div
                className={cn(
                  'flex items-center justify-between rounded-xl border p-4',
                  formData.is_neutered
                    ? 'border-emerald-200 bg-emerald-50'
                    : 'border-stone-200 bg-stone-50'
                )}
              >
                <span
                  className={cn(
                    'text-sm font-medium',
                    formData.is_neutered ? 'text-emerald-700' : 'text-stone-600'
                  )}
                >
                  {formData.is_neutered ? '已完成绝育手术' : '尚未绝育'}
                </span>
                <button
                  type="button"
                  onClick={() => setField('is_neutered', !formData.is_neutered)}
                  className={cn(
                    'relative h-6 w-11 rounded-full transition-colors',
                    formData.is_neutered ? 'bg-emerald-500' : 'bg-stone-300'
                  )}
                >
                  <span
                    className={cn(
                      'absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-all',
                      formData.is_neutered ? 'left-[1.375rem]' : 'left-0.5'
                    )}
                  />
                </button>
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-stone-700">
                是否剪耳
              </label>
              <div
                className={cn(
                  'flex items-center justify-between rounded-xl border p-4',
                  formData.is_ear_tipped
                    ? 'border-amber-200 bg-amber-50'
                    : 'border-stone-200 bg-stone-50'
                )}
              >
                <span
                  className={cn(
                    'text-sm font-medium',
                    formData.is_ear_tipped ? 'text-amber-700' : 'text-stone-600'
                  )}
                >
                  {formData.is_ear_tipped ? '已剪耳标记（TNR标志）' : '未剪耳'}
                </span>
                <button
                  type="button"
                  onClick={() => setField('is_ear_tipped', !formData.is_ear_tipped)}
                  className={cn(
                    'relative h-6 w-11 rounded-full transition-colors',
                    formData.is_ear_tipped ? 'bg-amber-500' : 'bg-stone-300'
                  )}
                >
                  <span
                    className={cn(
                      'absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-all',
                      formData.is_ear_tipped ? 'left-[1.375rem]' : 'left-0.5'
                    )}
                  />
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-soft">
          <h2 className="mb-5 text-base font-bold text-stone-800">外观与特征</h2>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-medium text-stone-700">
                特征照片URL
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={formData.photo_url}
                  onChange={(e) => setField('photo_url', e.target.value)}
                  placeholder="https://... 图片链接"
                  className="flex-1 rounded-xl border border-stone-200 bg-stone-50 px-4 py-2.5 text-sm text-stone-700 placeholder:text-stone-400 focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
                />
                <button
                  type="button"
                  className="flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-sm font-medium text-stone-600 transition-colors hover:bg-stone-50"
                >
                  <Upload className="h-4 w-4" />
                  上传
                </button>
              </div>
              {formData.photo_url && (
                <div className="mt-3 flex items-start gap-4 rounded-xl border border-stone-200 bg-stone-50 p-3">
                  <img
                    src={formData.photo_url}
                    alt="预览"
                    className="h-20 w-20 rounded-lg object-cover"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = 'none';
                    }}
                  />
                  <div className="flex-1 pt-1 text-xs text-stone-500">
                    <p className="font-medium text-stone-700">图片预览</p>
                    <p className="mt-1 break-all">{formData.photo_url}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setField('photo_url', '')}
                    className="text-stone-400 hover:text-red-500"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>

            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-medium text-stone-700">
                识别特征
              </label>
              <textarea
                rows={4}
                value={formData.identifying_features}
                onChange={(e) => setField('identifying_features', e.target.value)}
                placeholder="描述该猫只的独特特征，如：毛色分布、特殊标记、性格特征等..."
                className="w-full resize-none rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-sm text-stone-700 placeholder:text-stone-400 focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
              />
              <p className="mt-1 flex items-center gap-1 text-xs text-stone-400">
                <Info className="h-3 w-3" />
                详细的识别特征有助于在观察中准确识别个体
              </p>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-stone-700">
                首次发现日期
              </label>
              <div className="relative">
                <CalendarDays className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                <input
                  type="date"
                  value={formData.first_seen}
                  onChange={(e) => setField('first_seen', e.target.value)}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 py-2.5 pl-10 pr-4 text-sm text-stone-700 focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-stone-700">
                当前状态
              </label>
              <select
                value={formData.status}
                onChange={(e) => setField('status', e.target.value as CatStatus)}
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-4 py-2.5 text-sm text-stone-700 focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
              >
                {CAT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="sticky bottom-6 z-10 mx-auto max-w-xl">
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white/90 p-4 shadow-lg backdrop-blur">
            <div className="text-xs text-stone-500">
              <span className="font-medium text-stone-700">
                {isEditMode ? '编辑完成后' : '创建完成后'}
              </span>
              ，将自动跳转到猫只列表页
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
                {isEditMode ? '保存修改' : '创建档案'}
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
