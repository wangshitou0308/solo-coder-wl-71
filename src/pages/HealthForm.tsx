import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Save,
  X,
  Cat as CatIcon,
  CalendarDays,
  User,
  AlertTriangle,
  AlertCircle,
  Check,
  Info,
  Stethoscope,
  Pill,
  FileText,
  CheckCircle2,
} from 'lucide-react';
import { useAppStore } from '@/store';
import { SEVERITY_LEVELS, BCS_LEVELS } from '@/constants';
import {
  formatDate,
  getBcsLevel,
  isHealthAbnormal,
  clamp,
} from '@/utils/helpers';
import { cn } from '@/lib/utils';
import { StatusBadge } from '@/components/ui/StatusBadge';
import type { Severity, HealthRecord } from '@/types';

interface FormData {
  cat_id: string;
  record_date: string;
  observer_id: string;
  body_condition_score: number;
  has_stomatitis: boolean;
  has_injury: boolean;
  injury_location: string;
  has_parasites: boolean;
  has_respiratory: boolean;
  has_diarrhea: boolean;
  other_symptoms: string;
  severity: Severity;
  is_resolved: boolean;
  resolved_date: string;
  treatment_plan: string;
  notes: string;
}

const DEFAULT_FORM: FormData = {
  cat_id: '',
  record_date: formatDate(new Date()),
  observer_id: '',
  body_condition_score: 5,
  has_stomatitis: false,
  has_injury: false,
  injury_location: '',
  has_parasites: false,
  has_respiratory: false,
  has_diarrhea: false,
  other_symptoms: '',
  severity: '轻微',
  is_resolved: false,
  resolved_date: '',
  treatment_plan: '',
  notes: '',
};

const SEVERITY_STYLES: Record<Severity, { bg: string; activeBg: string; text: string; activeText: string; border: string; activeBorder: string }> = {
  '轻微': { bg: 'bg-green-50', activeBg: 'bg-green-500', text: 'text-green-700', activeText: 'text-white', border: 'border-green-200', activeBorder: 'border-green-500' },
  '中等': { bg: 'bg-amber-50', activeBg: 'bg-amber-500', text: 'text-amber-700', activeText: 'text-white', border: 'border-amber-200', activeBorder: 'border-amber-500' },
  '严重': { bg: 'bg-orange-50', activeBg: 'bg-orange-500', text: 'text-orange-700', activeText: 'text-white', border: 'border-orange-200', activeBorder: 'border-orange-500' },
  '危急': { bg: 'bg-red-50', activeBg: 'bg-red-500', text: 'text-red-700', activeText: 'text-white', border: 'border-red-200', activeBorder: 'border-red-500' },
};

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

export default function HealthForm() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const catIdFromQuery = searchParams.get('catId');

  const isEditMode = !!(id && id !== 'new');
  const pageTitle = isEditMode ? '编辑健康记录' : '新建健康记录';

  const { cats, users, healthRecords, addHealthRecord, updateHealthRecord, currentUserId } = useAppStore();

  const editingRecord = useMemo(() => {
    if (!isEditMode || !id) return null;
    return healthRecords.find((r) => r.id === id) || null;
  }, [healthRecords, id, isEditMode]);

  const editingCat = useMemo(() => {
    if (!editingRecord) return null;
    return cats.find((c) => c.id === editingRecord.cat_id) || null;
  }, [cats, editingRecord]);

  const [formData, setFormData] = useState<FormData>(DEFAULT_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [catSearchOpen, setCatSearchOpen] = useState(false);
  const [catSearchText, setCatSearchText] = useState('');
  const [showAbnormalWarning, setShowAbnormalWarning] = useState(false);

  useEffect(() => {
    if (isEditMode && editingRecord) {
      setFormData({
        cat_id: editingRecord.cat_id,
        record_date: editingRecord.record_date,
        observer_id: editingRecord.observer_id,
        body_condition_score: editingRecord.body_condition_score,
        has_stomatitis: editingRecord.has_stomatitis,
        has_injury: editingRecord.has_injury,
        injury_location: editingRecord.injury_location || '',
        has_parasites: editingRecord.has_parasites,
        has_respiratory: editingRecord.has_respiratory,
        has_diarrhea: editingRecord.has_diarrhea,
        other_symptoms: editingRecord.other_symptoms,
        severity: editingRecord.severity,
        is_resolved: editingRecord.is_resolved,
        resolved_date: editingRecord.is_resolved ? editingRecord.record_date : '',
        treatment_plan: editingRecord.treatment_plan,
        notes: editingRecord.notes,
      });
    } else {
      const initialCatId = catIdFromQuery || '';
      const initialObserverId = currentUserId || users[0]?.id || '';
      setFormData((prev) => ({
        ...prev,
        cat_id: initialCatId,
        observer_id: initialObserverId,
      }));
      if (initialCatId) {
        const cat = cats.find((c) => c.id === initialCatId);
        if (cat) setCatSearchText(cat.name);
      }
    }
  }, [isEditMode, editingRecord, catIdFromQuery, cats, users, currentUserId]);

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

  const selectedCat = useMemo(
    () => cats.find((c) => c.id === formData.cat_id) || null,
    [cats, formData.cat_id]
  );

  const filteredCats = useMemo(() => {
    if (!catSearchText.trim()) return cats;
    const text = catSearchText.toLowerCase();
    return cats.filter(
      (c) =>
        c.name.toLowerCase().includes(text) ||
        c.color_pattern.toLowerCase().includes(text)
    );
  }, [cats, catSearchText]);

  const bcsLevel = getBcsLevel(formData.body_condition_score);

  const abnormalCheck = useMemo(() => {
    const checkRecord: HealthRecord = {
      id: 'temp',
      cat_id: formData.cat_id,
      observer_id: formData.observer_id,
      record_date: formData.record_date,
      body_condition_score: formData.body_condition_score,
      has_stomatitis: formData.has_stomatitis,
      has_injury: formData.has_injury,
      injury_location: formData.injury_location || null,
      has_parasites: formData.has_parasites,
      has_respiratory: formData.has_respiratory,
      has_diarrhea: formData.has_diarrhea,
      other_symptoms: formData.other_symptoms,
      severity: formData.severity,
      is_resolved: formData.is_resolved,
      treatment_plan: formData.treatment_plan,
      notes: formData.notes,
    };
    return isHealthAbnormal(checkRecord);
  }, [formData]);

  const abnormalWarnings = useMemo(() => {
    const warnings: string[] = [];
    if (formData.body_condition_score <= 2) warnings.push('BCS体况评分过低（≤2分），猫只极瘦');
    if (formData.body_condition_score >= 8) warnings.push('BCS体况评分过高（≥8分），猫只过度肥胖');
    if (formData.severity === '危急') warnings.push('严重程度为「危急」，需立即处理');
    if (formData.severity === '严重' && !formData.is_resolved) warnings.push('严重程度为「严重」且未解决');
    if (formData.has_stomatitis && !formData.is_resolved) warnings.push('存在口炎症状且未解决');
    if (formData.has_injury && !formData.is_resolved && formData.severity === '严重') warnings.push('存在外伤且严重程度为「严重」');
    if (formData.has_respiratory && !formData.is_resolved) warnings.push('存在呼吸道症状且未解决');
    return warnings;
  }, [formData]);

  const handleCatSelect = (catId: string) => {
    const cat = cats.find((c) => c.id === catId);
    if (cat) setCatSearchText(cat.name);
    setField('cat_id', catId);
    setCatSearchOpen(false);
  };

  const handleBcsChange = (value: number) => {
    setField('body_condition_score', clamp(Math.round(value), 1, 9));
  };

  const toggleCheckbox = (key: keyof Pick<FormData, 'has_stomatitis' | 'has_injury' | 'has_parasites' | 'has_respiratory' | 'has_diarrhea' | 'is_resolved'>) => {
    setField(key, !formData[key]);
    if (key === 'is_resolved' && !formData[key]) {
      setField('resolved_date', formatDate(new Date()));
    }
    if (key === 'is_resolved' && formData[key]) {
      setField('resolved_date', '');
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!formData.cat_id) newErrors.cat_id = '请选择猫只';
    if (!formData.record_date) newErrors.record_date = '请选择记录日期';
    if (!formData.observer_id) newErrors.observer_id = '请选择观察者';
    if (formData.body_condition_score < 1 || formData.body_condition_score > 9) {
      newErrors.body_condition_score = 'BCS评分必须在1-9之间';
    }
    if (formData.has_injury && !formData.injury_location.trim()) {
      newErrors.injury_location = '请填写外伤部位';
    }
    if (formData.is_resolved && !formData.resolved_date) {
      newErrors.resolved_date = '请选择解决日期';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    if (abnormalCheck && !showAbnormalWarning && !formData.is_resolved) {
      setShowAbnormalWarning(true);
      return;
    }

    const basePayload = {
      cat_id: formData.cat_id,
      observer_id: formData.observer_id,
      record_date: formData.record_date,
      body_condition_score: formData.body_condition_score,
      has_stomatitis: formData.has_stomatitis,
      has_injury: formData.has_injury,
      injury_location: formData.has_injury ? formData.injury_location.trim() || null : null,
      has_parasites: formData.has_parasites,
      has_respiratory: formData.has_respiratory,
      has_diarrhea: formData.has_diarrhea,
      other_symptoms: formData.other_symptoms.trim(),
      severity: formData.severity,
      treatment_plan: formData.treatment_plan.trim(),
      notes: formData.notes.trim(),
    };

    if (isEditMode && id) {
      updateHealthRecord(id, {
        ...basePayload,
        is_resolved: formData.is_resolved,
      });
      navigate(`/health/${id}`);
    } else {
      addHealthRecord(basePayload);
      navigate('/health');
    }
  };

  const handleCancel = () => {
    if (isEditMode && id) {
      navigate(`/health/${id}`);
    } else {
      navigate('/health');
    }
  };

  const confirmSubmitAnyway = () => {
    setShowAbnormalWarning(false);
    const fakeEvent = { preventDefault: () => {} } as React.FormEvent;
    const basePayload = {
      cat_id: formData.cat_id,
      observer_id: formData.observer_id,
      record_date: formData.record_date,
      body_condition_score: formData.body_condition_score,
      has_stomatitis: formData.has_stomatitis,
      has_injury: formData.has_injury,
      injury_location: formData.has_injury ? formData.injury_location.trim() || null : null,
      has_parasites: formData.has_parasites,
      has_respiratory: formData.has_respiratory,
      has_diarrhea: formData.has_diarrhea,
      other_symptoms: formData.other_symptoms.trim(),
      severity: formData.severity,
      treatment_plan: formData.treatment_plan.trim(),
      notes: formData.notes.trim(),
    };
    if (isEditMode && id) {
      updateHealthRecord(id, { ...basePayload, is_resolved: formData.is_resolved });
      navigate(`/health/${id}`);
    } else {
      addHealthRecord(basePayload);
      navigate('/health');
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
            <Link to="/health" className="hover:text-primary-600">
              健康监测
            </Link>
            <span>/</span>
            {isEditMode && editingCat ? (
              <>
                <Link to={`/health/${id}`} className="hover:text-primary-600">
                  {editingCat.name}的记录
                </Link>
                <span>/</span>
              </>
            ) : null}
            <span className="text-stone-700">{isEditMode ? '编辑' : '新建'}</span>
          </nav>
          <h1 className="mt-0.5 text-xl font-bold text-stone-800">{pageTitle}</h1>
        </div>
      </div>

      {showAbnormalWarning && (
        <div className="rounded-2xl border-2 border-red-300 bg-gradient-to-r from-red-50 to-rose-50 p-5 shadow-md">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-red-100">
              <AlertTriangle className="h-5 w-5 text-red-600" />
            </div>
            <div className="flex-1">
              <h3 className="text-base font-bold text-red-800">健康异常检测提示</h3>
              <p className="mt-1 text-sm text-red-700">
                系统检测到以下异常情况，请确认是否继续提交：
              </p>
              <ul className="mt-3 space-y-1.5">
                {abnormalWarnings.map((w, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-red-700">
                    <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" />
                    {w}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="mt-4 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowAbnormalWarning(false)}
              className="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-5 py-2 text-sm font-medium text-stone-600 transition-colors hover:bg-stone-50"
            >
              <X className="h-4 w-4" />
              返回修改
            </button>
            <button
              type="button"
              onClick={confirmSubmitAnyway}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-red-500 to-red-600 px-5 py-2 text-sm font-medium text-white shadow-md shadow-red-500/25 transition-all hover:shadow-lg hover:shadow-red-500/30 active:scale-[0.98]"
            >
              <Check className="h-4 w-4" />
              确认提交
            </button>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-soft">
          <h2 className="mb-5 text-base font-bold text-stone-800">基本信息</h2>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="md:col-span-2 relative">
              <label className="mb-2 block text-sm font-medium text-stone-700">
                选择猫只 <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setCatSearchOpen(!catSearchOpen)}
                  className={cn(
                    'w-full rounded-xl border bg-stone-50 px-4 py-2.5 text-left text-sm transition-colors focus:outline-none focus:ring-2',
                    errors.cat_id
                      ? 'border-red-300 focus:border-red-400 focus:ring-red-100'
                      : 'border-stone-200 focus:border-primary-400 focus:ring-primary-100 hover:bg-white'
                  )}
                >
                  {selectedCat ? (
                    <div className="flex items-center gap-3">
                      <div
                        className={cn(
                          'flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br ring-1 ring-white shadow-sm',
                          hashColor(selectedCat.name)
                        )}
                      >
                        {selectedCat.photo_url ? (
                          <img
                            src={selectedCat.photo_url}
                            alt={selectedCat.name}
                            className="h-8 w-8 rounded-full object-cover"
                            onError={(e) => {
                              (e.target as HTMLImageElement).style.display = 'none';
                            }}
                          />
                        ) : (
                          <CatIcon className="h-4 w-4 text-white" strokeWidth={1.8} />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-stone-800">{selectedCat.name}</p>
                        <p className="text-xs text-stone-500">
                          {selectedCat.color_pattern} · {selectedCat.gender} · {selectedCat.status}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <span className="text-stone-400">点击选择猫只...</span>
                  )}
                </button>

                {catSearchOpen && (
                  <div className="absolute z-30 mt-2 w-full rounded-xl border border-stone-200 bg-white shadow-lg overflow-hidden">
                    <div className="border-b border-stone-100 p-2">
                      <div className="relative">
                        <CatIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                        <input
                          type="text"
                          placeholder="搜索猫名或花色..."
                          value={catSearchText}
                          onChange={(e) => setCatSearchText(e.target.value)}
                          className="w-full rounded-lg border border-stone-200 bg-stone-50 py-2 pl-9 pr-3 text-sm text-stone-700 placeholder:text-stone-400 focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
                          autoFocus
                        />
                      </div>
                    </div>
                    <div className="max-h-64 overflow-y-auto">
                      {filteredCats.length === 0 ? (
                        <p className="py-8 text-center text-sm text-stone-400">没有找到匹配的猫只</p>
                      ) : (
                        filteredCats.map((cat) => (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() => handleCatSelect(cat.id)}
                            className={cn(
                              'flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors',
                              formData.cat_id === cat.id
                                ? 'bg-primary-50'
                                : 'hover:bg-stone-50'
                            )}
                          >
                            <div
                              className={cn(
                                'flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br ring-1 ring-white shadow-sm',
                                hashColor(cat.name)
                              )}
                            >
                              {cat.photo_url ? (
                                <img
                                  src={cat.photo_url}
                                  alt={cat.name}
                                  className="h-9 w-9 rounded-full object-cover"
                                  onError={(e) => {
                                    (e.target as HTMLImageElement).style.display = 'none';
                                  }}
                                />
                              ) : (
                                <CatIcon className="h-4.5 w-4.5 text-white" strokeWidth={1.8} />
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-stone-800 truncate">{cat.name}</p>
                              <p className="text-xs text-stone-500 truncate">
                                {cat.color_pattern} · {cat.gender}
                              </p>
                            </div>
                            <StatusBadge
                              status={cat.status}
                              type={
                                cat.status === '健康' ? 'success' :
                                cat.status === '观察中' ? 'info' :
                                cat.status === '治疗中' ? 'warning' :
                                cat.status === '失踪' ? 'danger' : 'accent'
                              }
                            />
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
              {errors.cat_id && (
                <p className="mt-1 flex items-center gap-1 text-xs text-red-500">
                  <AlertCircle className="h-3 w-3" />
                  {errors.cat_id}
                </p>
              )}
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-stone-700">
                记录日期 <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <CalendarDays className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                <input
                  type="date"
                  value={formData.record_date}
                  onChange={(e) => setField('record_date', e.target.value)}
                  className={cn(
                    'w-full rounded-xl border bg-stone-50 py-2.5 pl-10 pr-4 text-sm text-stone-700 focus:bg-white focus:outline-none focus:ring-2',
                    errors.record_date
                      ? 'border-red-300 focus:border-red-400 focus:ring-red-100'
                      : 'border-stone-200 focus:border-primary-400 focus:ring-primary-100'
                  )}
                />
              </div>
              {errors.record_date && (
                <p className="mt-1 flex items-center gap-1 text-xs text-red-500">
                  <AlertCircle className="h-3 w-3" />
                  {errors.record_date}
                </p>
              )}
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-stone-700">
                观察者 <span className="text-red-500">*</span>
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
                  <option value="">请选择观察者...</option>
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}（{u.role === 'admin' ? '管理员' : u.role === 'volunteer' ? '志愿者' : u.role === 'project_manager' ? '项目管理' : '合作医院'}）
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
          </div>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-soft">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-base font-bold text-stone-800">体况评分 BCS</h2>
            <StatusBadge
              status={`${bcsLevel.label}`}
              type={
                bcsLevel.score === 5 ? 'success' :
                bcsLevel.score === 4 || bcsLevel.score === 6 ? 'success' :
                bcsLevel.score === 3 || bcsLevel.score === 7 ? 'warning' : 'danger'
              }
            />
          </div>

          <div className="space-y-5">
            <div className="flex items-center gap-5">
              <div
                className={cn(
                  'flex h-16 w-16 flex-shrink-0 items-center justify-center rounded-2xl text-white shadow-lg transition-all',
                )}
                style={{ backgroundColor: bcsLevel.color }}
              >
                <span className="text-2xl font-bold">{formData.body_condition_score}</span>
              </div>
              <div className="flex-1">
                <input
                  type="range"
                  min={1}
                  max={9}
                  step={1}
                  value={formData.body_condition_score}
                  onChange={(e) => handleBcsChange(Number(e.target.value))}
                  className="w-full h-2 bg-stone-200 rounded-full appearance-none cursor-pointer accent-primary-500"
                  style={{ accentColor: bcsLevel.color }}
                />
                <div className="mt-2 flex justify-between text-[10px] text-stone-400">
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                    <span
                      key={n}
                      className={cn(
                        'w-4 text-center transition-all',
                        n === formData.body_condition_score && 'font-bold text-stone-700 scale-125'
                      )}
                    >
                      {n}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-9">
              {BCS_LEVELS.map((level) => (
                <button
                  key={level.score}
                  type="button"
                  onClick={() => handleBcsChange(level.score)}
                  className={cn(
                    'flex flex-col items-center gap-1 rounded-xl border p-2 transition-all',
                    level.score === formData.body_condition_score
                      ? 'border-primary-300 bg-primary-50 ring-2 ring-primary-200 shadow-sm scale-105'
                      : 'border-stone-200 bg-stone-50 hover:bg-white'
                  )}
                >
                  <span
                    className="flex h-6 w-6 items-center justify-center rounded-lg text-xs font-bold text-white shadow-sm"
                    style={{ backgroundColor: level.color }}
                  >
                    {level.score}
                  </span>
                  <span className={cn(
                    'text-[10px]',
                    level.score === formData.body_condition_score ? 'font-semibold text-primary-700' : 'text-stone-500'
                  )}>
                    {level.label}
                  </span>
                  {level.score === 5 && (
                    <span className="text-[8px] text-emerald-600 font-medium">理想</span>
                  )}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-stone-100 bg-stone-50 p-3">
              <Info className="h-4 w-4 text-stone-400 flex-shrink-0" />
              <p className="text-xs text-stone-600">
                BCS 1-9 评分体系：<span className="font-medium text-stone-800">5分为理想体况</span>，
                1-2分为过瘦，3-4分为偏瘦，6-7分为偏胖，8-9分为肥胖。
                {formData.body_condition_score <= 2 && <span className="text-red-600 font-medium ml-1">⚠ 当前评分过低，需关注营养摄入</span>}
                {formData.body_condition_score >= 8 && <span className="text-orange-600 font-medium ml-1">⚠ 当前评分过高，需控制体重</span>}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-soft">
          <h2 className="mb-5 text-base font-bold text-stone-800">症状记录</h2>

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {[
                { key: 'has_stomatitis' as const, label: '口炎', icon: '🦷', desc: '口腔炎症' },
                { key: 'has_injury' as const, label: '外伤', icon: '🩹', desc: '外部伤口' },
                { key: 'has_parasites' as const, label: '寄生虫', icon: '🐛', desc: '体内外寄生虫' },
                { key: 'has_respiratory' as const, label: '呼吸道', icon: '😷', desc: '咳嗽喷嚏等' },
                { key: 'has_diarrhea' as const, label: '腹泻', icon: '💩', desc: '消化道异常' },
              ].map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => toggleCheckbox(item.key)}
                  className={cn(
                    'flex flex-col items-center gap-1 rounded-xl border-2 p-3 transition-all',
                    formData[item.key]
                      ? 'border-primary-400 bg-primary-50 shadow-sm'
                      : 'border-stone-200 bg-stone-50 hover:bg-white hover:border-stone-300'
                  )}
                >
                  <span className="text-2xl">{item.icon}</span>
                  <span className={cn(
                    'text-sm font-bold',
                    formData[item.key] ? 'text-primary-700' : 'text-stone-700'
                  )}>
                    {item.label}
                  </span>
                  <span className="text-[10px] text-stone-500">{item.desc}</span>
                  {formData[item.key] && (
                    <div className="mt-1 flex h-5 w-5 items-center justify-center rounded-full bg-primary-500 text-white">
                      <Check className="h-3 w-3" />
                    </div>
                  )}
                </button>
              ))}
            </div>

            {formData.has_injury && (
              <div className="rounded-xl border border-orange-200 bg-orange-50/50 p-4">
                <label className="mb-2 block text-sm font-medium text-stone-700">
                  外伤部位 <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="例如：左前爪、后颈、腹部等..."
                  value={formData.injury_location}
                  onChange={(e) => setField('injury_location', e.target.value)}
                  className={cn(
                    'w-full rounded-xl border bg-white px-4 py-2.5 text-sm text-stone-700 placeholder:text-stone-400 focus:outline-none focus:ring-2',
                    errors.injury_location
                      ? 'border-red-300 focus:border-red-400 focus:ring-red-100'
                      : 'border-stone-200 focus:border-primary-400 focus:ring-primary-100'
                  )}
                />
                {errors.injury_location && (
                  <p className="mt-1 flex items-center gap-1 text-xs text-red-500">
                    <AlertCircle className="h-3 w-3" />
                    {errors.injury_location}
                  </p>
                )}
              </div>
            )}

            <div>
              <label className="mb-2 block text-sm font-medium text-stone-700">
                其他症状描述
              </label>
              <textarea
                rows={3}
                value={formData.other_symptoms}
                onChange={(e) => setField('other_symptoms', e.target.value)}
                placeholder="描述未在上述选项中列出的其他症状，如：精神萎靡、食欲不振、脱毛等..."
                className="w-full resize-none rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-sm text-stone-700 placeholder:text-stone-400 focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
              />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-soft">
          <h2 className="mb-5 text-base font-bold text-stone-800">严重程度评估</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {SEVERITY_LEVELS.map((level) => {
              const style = SEVERITY_STYLES[level];
              const active = formData.severity === level;
              return (
                <button
                  key={level}
                  type="button"
                  onClick={() => setField('severity', level)}
                  className={cn(
                    'flex flex-col items-center gap-2 rounded-xl border-2 p-4 transition-all',
                    active
                      ? `${style.activeBorder} ${style.activeBg} text-white shadow-lg scale-105`
                      : `${style.border} ${style.bg} hover:bg-white hover:scale-[1.02]`
                  )}
                >
                  <AlertTriangle className={cn('h-6 w-6', active ? 'text-white' : style.text)} />
                  <span className={cn('text-base font-bold', active ? style.activeText : style.text)}>
                    {level}
                  </span>
                  <span className={cn(
                    'text-[10px]',
                    active ? 'text-white/80' : 'text-stone-500'
                  )}>
                    {level === '轻微' && '可自行恢复'}
                    {level === '中等' && '需观察跟进'}
                    {level === '严重' && '需医疗干预'}
                    {level === '危急' && '需立即送医'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-soft">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 text-white">
              <Pill className="h-4.5 w-4.5" />
            </div>
            <h2 className="text-base font-bold text-stone-800">处理方案</h2>
          </div>
          <textarea
            rows={4}
            value={formData.treatment_plan}
            onChange={(e) => setField('treatment_plan', e.target.value)}
            placeholder="详细描述处理方案：如药物名称及用量、护理措施、复查时间、饮食建议等..."
            className="w-full resize-none rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-sm text-stone-700 placeholder:text-stone-400 focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
          />
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-soft">
          <h2 className="mb-5 text-base font-bold text-stone-800">解决状态</h2>

          <div
            className={cn(
              'flex items-center justify-between rounded-xl border p-4 mb-4',
              formData.is_resolved
                ? 'border-emerald-200 bg-emerald-50'
                : 'border-stone-200 bg-stone-50'
            )}
          >
            <div className="flex items-center gap-3">
              <CheckCircle2 className={cn(
                'h-6 w-6',
                formData.is_resolved ? 'text-emerald-600' : 'text-stone-400'
              )} />
              <div>
                <p className={cn(
                  'text-sm font-semibold',
                  formData.is_resolved ? 'text-emerald-700' : 'text-stone-700'
                )}>
                  {formData.is_resolved ? '问题已解决' : '处理中 / 跟进中'}
                </p>
                <p className="text-xs text-stone-500">
                  {formData.is_resolved ? '该健康问题已处理完毕，猫只恢复健康' : '问题仍在处理或观察中'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => toggleCheckbox('is_resolved')}
              className={cn(
                'relative h-6 w-11 rounded-full transition-colors',
                formData.is_resolved ? 'bg-emerald-500' : 'bg-stone-300'
              )}
            >
              <span
                className={cn(
                  'absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-all',
                  formData.is_resolved ? 'left-[1.375rem]' : 'left-0.5'
                )}
              />
            </button>
          </div>

          {formData.is_resolved && (
            <div>
              <label className="mb-2 block text-sm font-medium text-stone-700">
                解决日期
              </label>
              <div className="relative">
                <CalendarDays className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                <input
                  type="date"
                  value={formData.resolved_date}
                  onChange={(e) => setField('resolved_date', e.target.value)}
                  className={cn(
                    'w-full rounded-xl border bg-stone-50 py-2.5 pl-10 pr-4 text-sm text-stone-700 focus:bg-white focus:outline-none focus:ring-2',
                    errors.resolved_date
                      ? 'border-red-300 focus:border-red-400 focus:ring-red-100'
                      : 'border-stone-200 focus:border-primary-400 focus:ring-primary-100'
                  )}
                />
              </div>
              {errors.resolved_date && (
                <p className="mt-1 flex items-center gap-1 text-xs text-red-500">
                  <AlertCircle className="h-3 w-3" />
                  {errors.resolved_date}
                </p>
              )}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-soft">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-stone-500 to-stone-600 text-white">
              <FileText className="h-4.5 w-4.5" />
            </div>
            <h2 className="text-base font-bold text-stone-800">备注</h2>
          </div>
          <textarea
            rows={3}
            value={formData.notes}
            onChange={(e) => setField('notes', e.target.value)}
            placeholder="补充说明：如观察时的环境情况、猫只的行为变化、其他志愿者的反馈等..."
            className="w-full resize-none rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-sm text-stone-700 placeholder:text-stone-400 focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
          />
        </div>

        {abnormalCheck && !formData.is_resolved && !showAbnormalWarning && (
          <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
            <Stethoscope className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-amber-800">系统将在提交时进行异常检测</p>
              <p className="mt-1 text-xs text-amber-700">
                检测到 {abnormalWarnings.length} 项潜在异常提示，提交时会再次确认。
              </p>
            </div>
          </div>
        )}

        <div className="sticky bottom-6 z-10 mx-auto max-w-xl">
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white/90 p-4 shadow-lg backdrop-blur">
            <div className="text-xs text-stone-500">
              <span className="font-medium text-stone-700">
                {isEditMode ? '保存修改后' : '创建完成后'}
              </span>
              ，将自动跳转到{isEditMode ? '详情页' : '健康列表页'}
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
