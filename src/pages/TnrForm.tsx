import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Save,
  X,
  Cat as CatIcon,
  Scissors,
  CalendarDays,
  Stethoscope,
  Heart,
  Home,
  Check,
  AlertCircle,
  Search,
} from 'lucide-react';
import { useAppStore } from '@/store';
import {
  TNR_STATUSES,
  BAIT_TYPES,
  VACCINE_TYPES,
  DEWORMING_TYPES,
  SURGERY_METHODS,
} from '@/constants';
import { formatDate } from '@/utils/helpers';
import { cn } from '@/lib/utils';
import { StatusBadge } from '@/components/ui/StatusBadge';
import type {
  TnrStatus,
  SurgeryMethod,
  EarTipSide,
  TnrRecord,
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

const STATUS_ORDER: TnrStatus[] = ['待诱捕', '已诱捕', '手术中', '恢复中', '已放归', '取消'];

function getStatusIndex(status: TnrStatus): number {
  return STATUS_ORDER.indexOf(status);
}

interface FormData {
  cat_id: string;
  colony_id: string;
  trapper_id: string;
  trap_date: string;
  trap_cage_number: string;
  bait_type: string;
  hospital_id: string;
  doctor_name: string;
  surgery_method: SurgeryMethod | '';
  surgery_date: string;
  has_ear_tip: boolean;
  ear_tip_side: EarTipSide;
  vaccines: string[];
  deworming: string;
  recovery_days: number | null;
  recovery_notes: string;
  release_date: string;
  releaser_id: string;
  release_notes: string;
  status: TnrStatus;
}

const DEFAULT_FORM: FormData = {
  cat_id: '',
  colony_id: '',
  trapper_id: '',
  trap_date: formatDate(new Date()),
  trap_cage_number: '',
  bait_type: '',
  hospital_id: '',
  doctor_name: '',
  surgery_method: '',
  surgery_date: '',
  has_ear_tip: false,
  ear_tip_side: null,
  vaccines: [],
  deworming: '',
  recovery_days: null,
  recovery_notes: '',
  release_date: '',
  releaser_id: '',
  release_notes: '',
  status: '待诱捕',
};

export default function TnrForm() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const prefillCatId = searchParams.get('catId') || '';

  const isEditMode = id !== 'new' && !!id;
  const pageTitle = isEditMode ? '编辑TNR记录' : '新建TNR记录';

  const {
    cats,
    colonies,
    users,
    hospitals,
    tnrRecords,
    addTnrRecord,
    updateTnrRecord,
  } = useAppStore();

  const editingRecord = useMemo(() => {
    if (!isEditMode) return null;
    return tnrRecords.find((r) => r.id === id) || null;
  }, [tnrRecords, id, isEditMode]);

  const prefillCat = useMemo(() => {
    if (!prefillCatId) return null;
    return cats.find((c) => c.id === prefillCatId) || null;
  }, [cats, prefillCatId]);

  const [formData, setFormData] = useState<FormData>(DEFAULT_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [catSearchOpen, setCatSearchOpen] = useState(false);
  const [catSearchText, setCatSearchText] = useState('');

  useEffect(() => {
    if (isEditMode && editingRecord) {
      setFormData({
        cat_id: editingRecord.cat_id,
        colony_id: editingRecord.colony_id,
        trapper_id: editingRecord.trapper_id,
        trap_date: editingRecord.trap_date,
        trap_cage_number: editingRecord.trap_cage_number,
        bait_type: editingRecord.bait_type,
        hospital_id: editingRecord.hospital_id || '',
        doctor_name: editingRecord.doctor_name || '',
        surgery_method: editingRecord.surgery_method || '',
        surgery_date: editingRecord.surgery_date || '',
        has_ear_tip: editingRecord.has_ear_tip,
        ear_tip_side: editingRecord.ear_tip_side,
        vaccines: editingRecord.vaccines,
        deworming: editingRecord.deworming || '',
        recovery_days: editingRecord.recovery_days,
        recovery_notes: editingRecord.recovery_notes,
        release_date: editingRecord.release_date || '',
        releaser_id: editingRecord.releaser_id || '',
        release_notes: editingRecord.release_notes,
        status: editingRecord.status,
      });
    } else if (prefillCat) {
      setFormData((prev) => ({
        ...prev,
        cat_id: prefillCat.id,
        colony_id: prefillCat.colony_id,
      }));
    }
  }, [isEditMode, editingRecord, prefillCat]);

  useEffect(() => {
    if (formData.cat_id && !formData.colony_id) {
      const cat = cats.find((c) => c.id === formData.cat_id);
      if (cat) {
        setFormData((prev) => ({ ...prev, colony_id: cat.colony_id }));
      }
    }
  }, [formData.cat_id, cats, formData.colony_id]);

  const selectedCat = useMemo(() => {
    return cats.find((c) => c.id === formData.cat_id) || null;
  }, [cats, formData.cat_id]);

  const filteredCats = useMemo(() => {
    if (!catSearchText) return cats;
    const s = catSearchText.toLowerCase();
    return cats.filter(
      (c) =>
        c.name.toLowerCase().includes(s) ||
        c.color_pattern.toLowerCase().includes(s)
    );
  }, [cats, catSearchText]);

  const statusIndex = getStatusIndex(formData.status);
  const needSurgeryFields = statusIndex >= getStatusIndex('手术中') && formData.status !== '取消';
  const needReleaseFields = statusIndex >= getStatusIndex('恢复中') && formData.status !== '取消';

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

  const toggleVaccine = (v: string) => {
    setFormData((prev) => ({
      ...prev,
      vaccines: prev.vaccines.includes(v)
        ? prev.vaccines.filter((x) => x !== v)
        : [...prev.vaccines, v],
    }));
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.cat_id) newErrors.cat_id = '请选择猫只';
    if (!formData.colony_id) newErrors.colony_id = '请选择所属群落';
    if (!formData.trapper_id) newErrors.trapper_id = '请选择诱捕人';
    if (!formData.trap_date) newErrors.trap_date = '请选择诱捕日期';

    if (needSurgeryFields) {
      if (!formData.hospital_id) newErrors.hospital_id = '请选择合作医院';
      if (!formData.doctor_name.trim()) newErrors.doctor_name = '请输入主治医生';
      if (!formData.surgery_method) newErrors.surgery_method = '请选择手术方式';
      if (!formData.surgery_date) newErrors.surgery_date = '请选择手术日期';
    }

    if (needReleaseFields) {
      if (formData.recovery_days === null) {
        newErrors.recovery_days = '请输入恢复天数';
      }
      if (!formData.release_date) newErrors.release_date = '请选择放归日期';
      if (!formData.releaser_id) newErrors.releaser_id = '请选择放归人';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    const payload: Omit<TnrRecord, 'id'> = {
      cat_id: formData.cat_id,
      colony_id: formData.colony_id,
      trapper_id: formData.trapper_id,
      trap_date: formData.trap_date,
      trap_cage_number: formData.trap_cage_number,
      bait_type: formData.bait_type,
      hospital_id: formData.hospital_id || null,
      doctor_name: formData.doctor_name.trim() || null,
      surgery_method: (formData.surgery_method as SurgeryMethod) || null,
      surgery_date: formData.surgery_date || null,
      has_ear_tip: formData.has_ear_tip,
      ear_tip_side: formData.ear_tip_side,
      vaccines: formData.vaccines,
      deworming: formData.deworming || null,
      recovery_days: formData.recovery_days,
      recovery_notes: formData.recovery_notes,
      release_date: formData.release_date || null,
      releaser_id: formData.releaser_id || null,
      release_notes: formData.release_notes,
      status: formData.status,
    };

    if (isEditMode && id) {
      updateTnrRecord(id, payload);
      navigate(`/tnr/${id}`);
    } else {
      addTnrRecord(payload);
      navigate('/tnr');
    }
  };

  const handleCancel = () => {
    if (isEditMode && id) {
      navigate(`/tnr/${id}`);
    } else {
      navigate('/tnr');
    }
  };

  const renderRequired = (required: boolean) =>
    required ? <span className="text-red-500">*</span> : null;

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
            <Link to="/tnr" className="hover:text-primary-600">
              TNR记录
            </Link>
            <span>/</span>
            {isEditMode && editingRecord ? (
              <>
                <Link
                  to={`/tnr/${editingRecord.id}`}
                  className="hover:text-primary-600"
                >
                  #{editingRecord.id.slice(-6)}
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
          <h2 className="mb-4 text-base font-bold text-stone-800">记录状态</h2>
          <div className="flex flex-wrap gap-2">
            {TNR_STATUSES.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setField('status', s)}
                className={cn(
                  'rounded-xl border px-4 py-2.5 text-sm font-medium transition-all',
                  formData.status === s
                    ? 'border-primary-300 bg-primary-50 shadow-sm'
                    : 'border-stone-200 bg-stone-50 text-stone-600 hover:bg-white hover:border-stone-300'
                )}
              >
                <StatusBadge status={s} type={tnrStatusToType(s)} />
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-soft">
          <div className="mb-5 flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <CatIcon className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-stone-800">
                诱捕信息 {renderRequired(true)}
              </h2>
              <p className="text-xs text-stone-500">基本诱捕信息，全部必填</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="md:col-span-2 relative">
              <label className="mb-2 block text-sm font-medium text-stone-700">
                选择猫只 {renderRequired(true)}
              </label>
              {selectedCat ? (
                <div
                  onClick={() => setCatSearchOpen(true)}
                  className="flex cursor-pointer items-center gap-4 rounded-xl border border-stone-200 bg-stone-50 p-3 hover:bg-white hover:border-stone-300 transition-colors"
                >
                  <div
                    className={cn(
                      'flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br shadow-sm ring-2 ring-white',
                      hashColor(selectedCat.name)
                    )}
                  >
                    {selectedCat.photo_url ? (
                      <img
                        src={selectedCat.photo_url}
                        alt={selectedCat.name}
                        className="h-12 w-12 rounded-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.display = 'none';
                        }}
                      />
                    ) : (
                      <CatIcon className="h-6 w-6 text-white" strokeWidth={1.8} />
                    )}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-stone-800">{selectedCat.name}</p>
                    <p className="text-xs text-stone-500">
                      {selectedCat.gender} · {selectedCat.color_pattern} · {selectedCat.estimated_age_months}月龄
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setField('cat_id', '');
                    }}
                    className="rounded-lg p-1.5 text-stone-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setCatSearchOpen(!catSearchOpen)}
                    className={cn(
                      'flex w-full items-center gap-2 rounded-xl border bg-stone-50 px-4 py-2.5 text-left text-sm transition-colors',
                      errors.cat_id
                        ? 'border-red-300'
                        : 'border-stone-200 hover:bg-white hover:border-stone-300'
                    )}
                  >
                    <Search className="h-4 w-4 text-stone-400" />
                    <span className="text-stone-500">搜索并选择猫只...</span>
                  </button>
                  {catSearchOpen && (
                    <div className="absolute z-30 mt-2 w-full rounded-xl border border-stone-200 bg-white p-2 shadow-lg max-h-64 overflow-y-auto">
                      <div className="mb-2 p-2">
                        <input
                          type="text"
                          placeholder="输入猫名或花色搜索..."
                          value={catSearchText}
                          onChange={(e) => setCatSearchText(e.target.value)}
                          className="w-full rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 text-sm focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
                          autoFocus
                        />
                      </div>
                      <div className="space-y-1">
                        {filteredCats.length === 0 ? (
                          <div className="px-3 py-6 text-center text-sm text-stone-400">
                            没有找到匹配的猫只
                          </div>
                        ) : (
                          filteredCats.map((cat) => (
                            <button
                              key={cat.id}
                              type="button"
                              onClick={() => {
                                setField('cat_id', cat.id);
                                setCatSearchOpen(false);
                                setCatSearchText('');
                              }}
                              className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left hover:bg-primary-50 transition-colors"
                            >
                              <div
                                className={cn(
                                  'flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br shadow-sm',
                                  hashColor(cat.name)
                                )}
                              >
                                {cat.photo_url ? (
                                  <img
                                    src={cat.photo_url}
                                    alt={cat.name}
                                    className="h-8 w-8 rounded-full object-cover"
                                    onError={(e) => {
                                      (e.target as HTMLImageElement).style.display = 'none';
                                    }}
                                  />
                                ) : (
                                  <CatIcon className="h-4 w-4 text-white" strokeWidth={1.8} />
                                )}
                              </div>
                              <div className="flex-1">
                                <p className="text-sm font-medium text-stone-800">{cat.name}</p>
                                <p className="text-xs text-stone-500">
                                  {cat.gender} · {cat.color_pattern}
                                </p>
                              </div>
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                  {errors.cat_id && (
                    <p className="mt-1 flex items-center gap-1 text-xs text-red-500">
                      <AlertCircle className="h-3 w-3" />
                      {errors.cat_id}
                    </p>
                  )}
                </div>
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
                诱捕人 {renderRequired(true)}
              </label>
              <select
                value={formData.trapper_id}
                onChange={(e) => setField('trapper_id', e.target.value)}
                className={cn(
                  'w-full rounded-xl border bg-stone-50 px-4 py-2.5 text-sm text-stone-700 focus:bg-white focus:outline-none focus:ring-2',
                  errors.trapper_id
                    ? 'border-red-300 focus:border-red-400 focus:ring-red-100'
                    : 'border-stone-200 focus:border-primary-400 focus:ring-primary-100'
                )}
              >
                <option value="">请选择诱捕人...</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
              {errors.trapper_id && (
                <p className="mt-1 flex items-center gap-1 text-xs text-red-500">
                  <AlertCircle className="h-3 w-3" />
                  {errors.trapper_id}
                </p>
              )}
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-stone-700">
                诱捕日期 {renderRequired(true)}
              </label>
              <div className="relative">
                <CalendarDays className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                <input
                  type="date"
                  value={formData.trap_date}
                  onChange={(e) => setField('trap_date', e.target.value)}
                  className={cn(
                    'w-full rounded-xl border bg-stone-50 py-2.5 pl-10 pr-4 text-sm text-stone-700 focus:bg-white focus:outline-none focus:ring-2',
                    errors.trap_date
                      ? 'border-red-300 focus:border-red-400 focus:ring-red-100'
                      : 'border-stone-200 focus:border-primary-400 focus:ring-primary-100'
                  )}
                />
              </div>
              {errors.trap_date && (
                <p className="mt-1 flex items-center gap-1 text-xs text-red-500">
                  <AlertCircle className="h-3 w-3" />
                  {errors.trap_date}
                </p>
              )}
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-stone-700">
                诱捕笼编号
              </label>
              <input
                type="text"
                value={formData.trap_cage_number}
                onChange={(e) => setField('trap_cage_number', e.target.value)}
                placeholder="如：T001、A-12..."
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-4 py-2.5 text-sm text-stone-700 placeholder:text-stone-400 focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-stone-700">
                诱饵类型
              </label>
              <select
                value={formData.bait_type}
                onChange={(e) => setField('bait_type', e.target.value)}
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-4 py-2.5 text-sm text-stone-700 focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
              >
                <option value="">请选择诱饵类型...</option>
                {BAIT_TYPES.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div
          className={cn(
            'rounded-2xl border bg-white p-6 shadow-soft transition-opacity',
            needSurgeryFields
              ? 'border-stone-200'
              : 'border-stone-100 opacity-60'
          )}
        >
          <div className="mb-5 flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
              <Scissors className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-stone-800">
                手术信息 {renderRequired(needSurgeryFields)}
              </h2>
              <p className="text-xs text-stone-500">
                {needSurgeryFields
                  ? '状态已进入手术阶段，以下字段必填'
                  : '状态进入「手术中」及以上时必填'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-stone-700">
                合作医院 {renderRequired(needSurgeryFields)}
              </label>
              <select
                value={formData.hospital_id}
                onChange={(e) => setField('hospital_id', e.target.value)}
                disabled={!needSurgeryFields}
                className={cn(
                  'w-full rounded-xl border bg-stone-50 px-4 py-2.5 text-sm text-stone-700 focus:bg-white focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60',
                  errors.hospital_id
                    ? 'border-red-300 focus:border-red-400 focus:ring-red-100'
                    : 'border-stone-200 focus:border-primary-400 focus:ring-primary-100'
                )}
              >
                <option value="">请选择合作医院...</option>
                {hospitals.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name}
                  </option>
                ))}
              </select>
              {errors.hospital_id && (
                <p className="mt-1 flex items-center gap-1 text-xs text-red-500">
                  <AlertCircle className="h-3 w-3" />
                  {errors.hospital_id}
                </p>
              )}
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-stone-700">
                主治医生 {renderRequired(needSurgeryFields)}
              </label>
              <div className="relative">
                <Stethoscope className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                <input
                  type="text"
                  value={formData.doctor_name}
                  onChange={(e) => setField('doctor_name', e.target.value)}
                  disabled={!needSurgeryFields}
                  placeholder="请输入医生姓名..."
                  className={cn(
                    'w-full rounded-xl border bg-stone-50 py-2.5 pl-10 pr-4 text-sm text-stone-700 placeholder:text-stone-400 focus:bg-white focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60',
                    errors.doctor_name
                      ? 'border-red-300 focus:border-red-400 focus:ring-red-100'
                      : 'border-stone-200 focus:border-primary-400 focus:ring-primary-100'
                  )}
                />
              </div>
              {errors.doctor_name && (
                <p className="mt-1 flex items-center gap-1 text-xs text-red-500">
                  <AlertCircle className="h-3 w-3" />
                  {errors.doctor_name}
                </p>
              )}
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-stone-700">
                手术方式 {renderRequired(needSurgeryFields)}
              </label>
              <select
                value={formData.surgery_method}
                onChange={(e) => setField('surgery_method', e.target.value as SurgeryMethod | '')}
                disabled={!needSurgeryFields}
                className={cn(
                  'w-full rounded-xl border bg-stone-50 px-4 py-2.5 text-sm text-stone-700 focus:bg-white focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60',
                  errors.surgery_method
                    ? 'border-red-300 focus:border-red-400 focus:ring-red-100'
                    : 'border-stone-200 focus:border-primary-400 focus:ring-primary-100'
                )}
              >
                <option value="">请选择手术方式...</option>
                {SURGERY_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
              {errors.surgery_method && (
                <p className="mt-1 flex items-center gap-1 text-xs text-red-500">
                  <AlertCircle className="h-3 w-3" />
                  {errors.surgery_method}
                </p>
              )}
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-stone-700">
                手术日期 {renderRequired(needSurgeryFields)}
              </label>
              <div className="relative">
                <CalendarDays className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                <input
                  type="date"
                  value={formData.surgery_date}
                  onChange={(e) => setField('surgery_date', e.target.value)}
                  disabled={!needSurgeryFields}
                  className={cn(
                    'w-full rounded-xl border bg-stone-50 py-2.5 pl-10 pr-4 text-sm text-stone-700 focus:bg-white focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60',
                    errors.surgery_date
                      ? 'border-red-300 focus:border-red-400 focus:ring-red-100'
                      : 'border-stone-200 focus:border-primary-400 focus:ring-primary-100'
                  )}
                />
              </div>
              {errors.surgery_date && (
                <p className="mt-1 flex items-center gap-1 text-xs text-red-500">
                  <AlertCircle className="h-3 w-3" />
                  {errors.surgery_date}
                </p>
              )}
            </div>

            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-medium text-stone-700">
                剪耳标记
              </label>
              <div className="rounded-xl border border-stone-200 bg-stone-50 p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-start gap-3">
                    <div
                      className={cn(
                        'flex h-10 w-10 items-center justify-center rounded-lg',
                        formData.has_ear_tip ? 'bg-amber-100 text-amber-600' : 'bg-stone-100 text-stone-500'
                      )}
                    >
                      <Scissors className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-stone-800">
                        {formData.has_ear_tip ? '已进行剪耳标记' : '未进行剪耳标记'}
                      </p>
                      <p className="text-xs text-stone-500">
                        剪耳是TNR猫只的重要识别标志，通常公猫剪左耳，母猫剪右耳
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!needSurgeryFields}
                    onClick={() => setField('has_ear_tip', !formData.has_ear_tip)}
                    className={cn(
                      'relative h-6 w-11 rounded-full transition-colors disabled:opacity-60 disabled:cursor-not-allowed',
                      formData.has_ear_tip ? 'bg-amber-500' : 'bg-stone-300'
                    )}
                  >
                    <span
                      className={cn(
                        'absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-all',
                        formData.has_ear_tip ? 'left-[1.375rem]' : 'left-0.5'
                      )}
                    />
                  </button>
                </div>
                {formData.has_ear_tip && (
                  <div className="mt-4 flex gap-2 rounded-lg border border-stone-200 bg-white p-1">
                    <button
                      type="button"
                      onClick={() => setField('ear_tip_side', '左耳')}
                      className={cn(
                        'flex-1 rounded-md px-3 py-2 text-sm font-medium transition-all',
                        formData.ear_tip_side === '左耳'
                          ? 'bg-amber-500 text-white shadow-sm'
                          : 'text-stone-600 hover:bg-stone-50'
                      )}
                    >
                      左耳（公猫）
                    </button>
                    <button
                      type="button"
                      onClick={() => setField('ear_tip_side', '右耳')}
                      className={cn(
                        'flex-1 rounded-md px-3 py-2 text-sm font-medium transition-all',
                        formData.ear_tip_side === '右耳'
                          ? 'bg-amber-500 text-white shadow-sm'
                          : 'text-stone-600 hover:bg-stone-50'
                      )}
                    >
                      右耳（母猫）
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-stone-700">
                疫苗接种
              </label>
              <div className="space-y-2 rounded-xl border border-stone-200 bg-stone-50 p-3">
                {VACCINE_TYPES.map((v) => (
                  <label
                    key={v}
                    className={cn(
                      'flex items-center gap-3 rounded-lg px-2 py-2 cursor-pointer transition-colors',
                      formData.vaccines.includes(v)
                        ? 'bg-violet-50'
                        : 'hover:bg-white'
                    )}
                  >
                    <span
                      className={cn(
                        'flex h-5 w-5 items-center justify-center rounded border transition-colors',
                        formData.vaccines.includes(v)
                          ? 'border-violet-500 bg-violet-500 text-white'
                          : 'border-stone-300 bg-white'
                      )}
                    >
                      {formData.vaccines.includes(v) && (
                        <Check className="h-3 w-3" />
                      )}
                    </span>
                    <input
                      type="checkbox"
                      className="hidden"
                      checked={formData.vaccines.includes(v)}
                      onChange={() => toggleVaccine(v)}
                      disabled={!needSurgeryFields}
                    />
                    <span className="text-sm text-stone-700">{v}</span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-stone-700">
                驱虫
              </label>
              <div className="space-y-2 rounded-xl border border-stone-200 bg-stone-50 p-3">
                {DEWORMING_TYPES.map((d) => (
                  <label
                    key={d}
                    className={cn(
                      'flex items-center gap-3 rounded-lg px-2 py-2 cursor-pointer transition-colors',
                      formData.deworming === d
                        ? 'bg-emerald-50'
                        : 'hover:bg-white'
                    )}
                  >
                    <span
                      className={cn(
                        'flex h-5 w-5 items-center justify-center rounded-full border transition-colors',
                        formData.deworming === d
                          ? 'border-emerald-500 bg-emerald-500'
                          : 'border-stone-300 bg-white'
                      )}
                    >
                      {formData.deworming === d && (
                        <span className="h-2 w-2 rounded-full bg-white" />
                      )}
                    </span>
                    <input
                      type="radio"
                      className="hidden"
                      checked={formData.deworming === d}
                      onChange={() => setField('deworming', d)}
                      disabled={!needSurgeryFields}
                    />
                    <span className="text-sm text-stone-700">{d}</span>
                  </label>
                ))}
                <button
                  type="button"
                  onClick={() => setField('deworming', '')}
                  className={cn(
                    'flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-xs text-stone-400 hover:text-stone-600 transition-colors',
                    !formData.deworming && 'opacity-50 cursor-not-allowed'
                  )}
                  disabled={!formData.deworming}
                >
                  <X className="h-3 w-3" />
                  清除选择
                </button>
              </div>
            </div>
          </div>
        </div>

        <div
          className={cn(
            'rounded-2xl border bg-white p-6 shadow-soft transition-opacity',
            needReleaseFields
              ? 'border-stone-200'
              : 'border-stone-100 opacity-60'
          )}
        >
          <div className="mb-5 flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Heart className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-stone-800">
                放归信息 {renderRequired(needReleaseFields)}
              </h2>
              <p className="text-xs text-stone-500">
                {needReleaseFields
                  ? '状态已进入恢复阶段，以下字段必填'
                  : '状态进入「恢复中」及以上时必填'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-stone-700">
                恢复天数 {renderRequired(needReleaseFields)}
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="number"
                  min={0}
                  max={60}
                  value={formData.recovery_days ?? ''}
                  onChange={(e) => {
                    const v = e.target.value;
                    setField(
                      'recovery_days',
                      v === '' ? null : Math.max(0, Math.min(60, Number(v)))
                    );
                  }}
                  disabled={!needReleaseFields}
                  placeholder="3"
                  className={cn(
                    'w-32 rounded-xl border bg-stone-50 px-4 py-2.5 text-sm text-stone-700 placeholder:text-stone-400 focus:bg-white focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60',
                    errors.recovery_days
                      ? 'border-red-300 focus:border-red-400 focus:ring-red-100'
                      : 'border-stone-200 focus:border-primary-400 focus:ring-primary-100'
                  )}
                />
                <span className="text-sm text-stone-500">天</span>
              </div>
              {errors.recovery_days && (
                <p className="mt-1 flex items-center gap-1 text-xs text-red-500">
                  <AlertCircle className="h-3 w-3" />
                  {errors.recovery_days}
                </p>
              )}
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-stone-700">
                放归日期 {renderRequired(needReleaseFields)}
              </label>
              <div className="relative">
                <Home className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                <input
                  type="date"
                  value={formData.release_date}
                  onChange={(e) => setField('release_date', e.target.value)}
                  disabled={!needReleaseFields}
                  className={cn(
                    'w-full rounded-xl border bg-stone-50 py-2.5 pl-10 pr-4 text-sm text-stone-700 focus:bg-white focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60',
                    errors.release_date
                      ? 'border-red-300 focus:border-red-400 focus:ring-red-100'
                      : 'border-stone-200 focus:border-primary-400 focus:ring-primary-100'
                  )}
                />
              </div>
              {errors.release_date && (
                <p className="mt-1 flex items-center gap-1 text-xs text-red-500">
                  <AlertCircle className="h-3 w-3" />
                  {errors.release_date}
                </p>
              )}
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-stone-700">
                放归人 {renderRequired(needReleaseFields)}
              </label>
              <select
                value={formData.releaser_id}
                onChange={(e) => setField('releaser_id', e.target.value)}
                disabled={!needReleaseFields}
                className={cn(
                  'w-full rounded-xl border bg-stone-50 px-4 py-2.5 text-sm text-stone-700 focus:bg-white focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60',
                  errors.releaser_id
                    ? 'border-red-300 focus:border-red-400 focus:ring-red-100'
                    : 'border-stone-200 focus:border-primary-400 focus:ring-primary-100'
                )}
              >
                <option value="">请选择放归人...</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
              {errors.releaser_id && (
                <p className="mt-1 flex items-center gap-1 text-xs text-red-500">
                  <AlertCircle className="h-3 w-3" />
                  {errors.releaser_id}
                </p>
              )}
            </div>

            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-medium text-stone-700">
                恢复笔记
              </label>
              <textarea
                rows={3}
                value={formData.recovery_notes}
                onChange={(e) => setField('recovery_notes', e.target.value)}
                disabled={!needReleaseFields}
                placeholder="记录术后恢复情况、用药情况、特殊状况等..."
                className="w-full resize-none rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-sm text-stone-700 placeholder:text-stone-400 focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100 disabled:cursor-not-allowed disabled:opacity-60"
              />
            </div>

            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-medium text-stone-700">
                放归备注
              </label>
              <textarea
                rows={3}
                value={formData.release_notes}
                onChange={(e) => setField('release_notes', e.target.value)}
                disabled={!needReleaseFields}
                placeholder="记录放归时的状态、放归位置等备注信息..."
                className="w-full resize-none rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-sm text-stone-700 placeholder:text-stone-400 focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100 disabled:cursor-not-allowed disabled:opacity-60"
              />
            </div>
          </div>
        </div>

        <div className="sticky bottom-6 z-10 mx-auto max-w-xl">
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white/90 p-4 shadow-lg backdrop-blur">
            <div className="text-xs text-stone-500">
              <span className="font-medium text-stone-700">
                {isEditMode ? '编辑完成后' : '创建完成后'}
              </span>
              ，将自动同步更新猫只的绝育状态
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
                {isEditMode ? '保存修改' : '创建记录'}
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
