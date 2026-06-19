import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams, Navigate } from 'react-router-dom';
import {
  ArrowLeft,
  Save,
  X,
  CalendarDays,
  Cloud,
  Cat as CatIcon,
  Users,
  FileText,
  Plus,
  Trash2,
  Image,
  Stethoscope,
  PawPrint,
  AlertCircle,
  User as UserIcon,
  Info,
} from 'lucide-react';
import { useAppStore } from '@/store';
import { WEATHER_OPTIONS, OBSERVATION_CYCLE_LABELS } from '@/constants';
import { formatDate } from '@/utils/helpers';
import { cn } from '@/lib/utils';
import type { AbnormalCatNote, ObservationPlan, Colony, Cat, User } from '@/types';

interface AbnormalCatForm {
  cat_id: string;
  cat_name: string;
  description: string;
  photo_url: string;
}

const DEFAULT_ABNORMAL_CAT: AbnormalCatForm = {
  cat_id: '',
  cat_name: '',
  description: '',
  photo_url: '',
};

export default function ObservationExecute() {
  const { planId } = useParams<{ planId: string }>();
  const navigate = useNavigate();

  const {
    observationPlans,
    colonies,
    cats,
    users,
    currentUserId,
    executeObservationPlan,
  } = useAppStore();

  const plan: ObservationPlan | undefined = useMemo(
    () => observationPlans.find((p) => p.id === planId),
    [observationPlans, planId]
  );

  const colony: Colony | undefined = useMemo(
    () => (plan ? colonies.find((c) => c.id === plan.colony_id) : undefined),
    [colonies, plan]
  );

  const colonyCats: Cat[] = useMemo(
    () => (colony ? cats.filter((c) => c.colony_id === colony.id) : []),
    [cats, colony]
  );

  const observer: User | undefined = useMemo(
    () => (plan ? users.find((u) => u.id === plan.observer_id) : undefined),
    [plan, users]
  );

  const backupObserver: User | undefined = useMemo(() => {
    if (!plan || !plan.backup_observer_id) return undefined;
    return users.find((u) => u.id === plan.backup_observer_id);
  }, [plan, users]);

  const [abnormalCats, setAbnormalCats] = useState<AbnormalCatForm[]>([
    { ...DEFAULT_ABNORMAL_CAT },
  ]);
  const [weather, setWeather] = useState<string>(WEATHER_OPTIONS[0]);
  const [catCountSeen, setCatCountSeen] = useState<number>(0);
  const [catCountExpected, setCatCountExpected] = useState<number>(
    colonyCats.length
  );
  const [notes, setNotes] = useState<string>('');
  const [photos, setPhotos] = useState<string[]>(['', '', '']);
  const today = new Date().toISOString().split('T')[0];
  const [observationDate, setObservationDate] = useState<string>(today);
  const [observerId, setObserverId] = useState<string>(
    currentUserId || plan?.observer_id || ''
  );
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validAbnormalCatsForHealth = useMemo(() => {
    return abnormalCats.filter(
      (ac) =>
        (ac.cat_id && ac.cat_id !== 'new' && ac.description.trim()) ||
        (ac.cat_name.trim() && ac.description.trim())
    );
  }, [abnormalCats]);

  const hasNewCat = useMemo(() => {
    return abnormalCats.some((ac) => ac.cat_id === 'new' && ac.cat_name.trim());
  }, [abnormalCats]);

  if (!plan || !colony) {
    return <Navigate to="/colonies" replace />;
  }

  const handleAbnormalCatChange = (
    index: number,
    field: keyof AbnormalCatForm,
    value: string
  ) => {
    setAbnormalCats((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      if (field === 'cat_id' && value && value !== 'new') {
        const cat = colonyCats.find((c) => c.id === value);
        if (cat) {
          next[index] = { ...next[index], cat_name: cat.name };
        }
      }
      if (field === 'cat_id' && value === 'new') {
        next[index] = { ...next[index], cat_name: '' };
      }
      return next;
    });
  };

  const addAbnormalCat = () => {
    setAbnormalCats((prev) => [...prev, { ...DEFAULT_ABNORMAL_CAT }]);
  };

  const removeAbnormalCat = (index: number) => {
    setAbnormalCats((prev) => prev.filter((_, i) => i !== index));
  };

  const handlePhotoChange = (index: number, value: string) => {
    setPhotos((prev) => {
      const next = [...prev];
      next[index] = value;
      return next;
    });
  };

  const addPhotoField = () => {
    setPhotos((prev) => [...prev, '']);
  };

  const removePhotoField = (index: number) => {
    if (photos.length <= 1) return;
    setPhotos((prev) => prev.filter((_, i) => i !== index));
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!observationDate) newErrors.observationDate = '请选择观察日期';
    if (!weather) newErrors.weather = '请选择天气';
    if (catCountSeen < 0) newErrors.catCountSeen = '猫只数量不能为负数';
    if (catCountExpected < 0)
      newErrors.catCountExpected = '预期数量不能为负数';
    if (!observerId) newErrors.observerId = '请选择观察者';

    abnormalCats.forEach((ac, idx) => {
      if (ac.cat_id || ac.cat_name.trim() || ac.description.trim()) {
        if (!ac.cat_id && !ac.cat_name.trim()) {
          newErrors[`abnormal_${idx}_cat`] = '请选择或填写猫只名称';
        }
        if (ac.cat_id === 'new' && !ac.cat_name.trim()) {
          newErrors[`abnormal_${idx}_cat`] = '请填写新猫名称';
        }
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    const validAbnormalCats: AbnormalCatNote[] = abnormalCats
      .filter(
        (ac) =>
          (ac.cat_id && ac.cat_id !== 'new') ||
          ac.cat_name.trim() ||
          ac.description.trim()
      )
      .map((ac) => ({
        cat_id: ac.cat_id && ac.cat_id !== 'new' ? ac.cat_id : null,
        cat_name: ac.cat_name.trim() || '未知猫',
        description: ac.description.trim(),
        photo_url: ac.photo_url.trim() || null,
      }));

    const validPhotos = photos.filter((p) => p.trim());

    const recordPayload = {
      colony_id: colony.id,
      observer_id: observerId,
      observation_date: observationDate,
      observation_plan_id: plan.id,
      weather,
      cat_count_seen: catCountSeen,
      cat_count_expected: catCountExpected || null,
      abnormal_cats: validAbnormalCats,
      notes: notes.trim(),
      photos: validPhotos,
    };

    executeObservationPlan(plan.id, recordPayload);
    navigate(`/colonies/${colony.id}`);
  };

  const handleCreateHealthRecord = () => {
    if (validAbnormalCatsForHealth.length === 0) return;
    const firstAbnormal = validAbnormalCatsForHealth[0];
    const catId =
      firstAbnormal.cat_id && firstAbnormal.cat_id !== 'new'
        ? firstAbnormal.cat_id
        : '';
    const params = new URLSearchParams();
    if (catId) params.set('catId', catId);
    if (firstAbnormal.description.trim()) {
      params.set('symptoms', firstAbnormal.description.trim());
    }
    params.set('severity', '中等');
    params.set('source', 'observation');
    navigate(`/health/new?${params.toString()}`);
  };

  const handleCreateNewCat = () => {
    const params = new URLSearchParams();
    params.set('colonyId', colony.id);
    const newCatEntry = abnormalCats.find(
      (ac) => ac.cat_id === 'new' && ac.cat_name.trim()
    );
    if (newCatEntry) {
      params.set('name', newCatEntry.cat_name.trim());
    }
    navigate(`/cats/new?${params.toString()}`);
  };

  const handleCancel = () => {
    navigate(-1);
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
            <Link to="/colonies" className="hover:text-primary-600">
              群落管理
            </Link>
            <span>/</span>
            <Link to={`/colonies/${colony.id}`} className="hover:text-primary-600">
              {colony.name}
            </Link>
            <span>/</span>
            <span className="text-stone-700">执行观察</span>
          </nav>
          <h1 className="mt-0.5 text-xl font-bold text-stone-800">
            执行观察计划 - {plan.plan_name}
          </h1>
        </div>
      </div>

      <div className="rounded-2xl border border-primary-200 bg-gradient-to-r from-primary-50 to-blue-50 p-5 shadow-soft">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-primary-100 text-primary-600">
              <PawPrint className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs text-stone-500">群落</p>
              <p className="text-sm font-bold text-stone-800">{colony.name}</p>
              <p className="text-xs text-stone-500">{colony.location}</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs text-stone-500">计划名称</p>
              <p className="text-sm font-bold text-stone-800">{plan.plan_name}</p>
              <p className="text-xs text-stone-500">
                周期：{OBSERVATION_CYCLE_LABELS[plan.cycle_type]}（
                {plan.cycle_days}天）
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600">
              <UserIcon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs text-stone-500">负责人</p>
              <p className="text-sm font-bold text-stone-800">
                {observer?.name || '未指定'}
              </p>
              {backupObserver && (
                <p className="text-xs text-stone-500">
                  备用：{backupObserver.name}
                </p>
              )}
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs text-stone-500">群落猫只数</p>
              <p className="text-sm font-bold text-stone-800">
                {colonyCats.length} 只
              </p>
              <p className="text-xs text-stone-500">
                下次应观察：{plan.next_due_date}
              </p>
            </div>
          </div>
        </div>
        {plan.tasks && (
          <div className="mt-4 flex items-start gap-3 rounded-xl border border-primary-200 bg-white/60 p-3">
            <Info className="mt-0.5 h-4 w-4 flex-shrink-0 text-primary-500" />
            <div>
              <p className="text-xs font-medium text-primary-700">观察任务清单</p>
              <p className="mt-0.5 text-sm text-stone-700 whitespace-pre-wrap">
                {plan.tasks}
              </p>
            </div>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-soft">
          <h2 className="mb-5 text-base font-bold text-stone-800">基本观察信息</h2>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-stone-700">
                观察日期 <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <CalendarDays className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                <input
                  type="date"
                  value={observationDate}
                  onChange={(e) => setObservationDate(e.target.value)}
                  className={cn(
                    'w-full rounded-xl border bg-stone-50 py-2.5 pl-10 pr-4 text-sm text-stone-700 focus:bg-white focus:outline-none focus:ring-2',
                    errors.observationDate
                      ? 'border-red-300 focus:border-red-400 focus:ring-red-100'
                      : 'border-stone-200 focus:border-primary-400 focus:ring-primary-100'
                  )}
                />
              </div>
              {errors.observationDate && (
                <p className="mt-1 flex items-center gap-1 text-xs text-red-500">
                  <AlertCircle className="h-3 w-3" />
                  {errors.observationDate}
                </p>
              )}
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-stone-700">
                天气 <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Cloud className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                <select
                  value={weather}
                  onChange={(e) => setWeather(e.target.value)}
                  className={cn(
                    'w-full rounded-xl border bg-stone-50 py-2.5 pl-10 pr-4 text-sm text-stone-700 focus:bg-white focus:outline-none focus:ring-2',
                    errors.weather
                      ? 'border-red-300 focus:border-red-400 focus:ring-red-100'
                      : 'border-stone-200 focus:border-primary-400 focus:ring-primary-100'
                  )}
                >
                  {WEATHER_OPTIONS.map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </select>
              </div>
              {errors.weather && (
                <p className="mt-1 flex items-center gap-1 text-xs text-red-500">
                  <AlertCircle className="h-3 w-3" />
                  {errors.weather}
                </p>
              )}
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-stone-700">
                现场猫只数量 <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <CatIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                <input
                  type="number"
                  min={0}
                  value={catCountSeen}
                  onChange={(e) =>
                    setCatCountSeen(Math.max(0, Number(e.target.value) || 0))
                  }
                  className={cn(
                    'w-full rounded-xl border bg-stone-50 py-2.5 pl-10 pr-4 text-sm text-stone-700 focus:bg-white focus:outline-none focus:ring-2',
                    errors.catCountSeen
                      ? 'border-red-300 focus:border-red-400 focus:ring-red-100'
                      : 'border-stone-200 focus:border-primary-400 focus:ring-primary-100'
                  )}
                />
              </div>
              {errors.catCountSeen && (
                <p className="mt-1 flex items-center gap-1 text-xs text-red-500">
                  <AlertCircle className="h-3 w-3" />
                  {errors.catCountSeen}
                </p>
              )}
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-stone-700">
                预期猫只数量
              </label>
              <div className="relative">
                <Users className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                <input
                  type="number"
                  min={0}
                  value={catCountExpected}
                  onChange={(e) =>
                    setCatCountExpected(Math.max(0, Number(e.target.value) || 0))
                  }
                  className={cn(
                    'w-full rounded-xl border bg-stone-50 py-2.5 pl-10 pr-4 text-sm text-stone-700 focus:bg-white focus:outline-none focus:ring-2',
                    errors.catCountExpected
                      ? 'border-red-300 focus:border-red-400 focus:ring-red-100'
                      : 'border-stone-200 focus:border-primary-400 focus:ring-primary-100'
                  )}
                />
              </div>
              {errors.catCountExpected && (
                <p className="mt-1 flex items-center gap-1 text-xs text-red-500">
                  <AlertCircle className="h-3 w-3" />
                  {errors.catCountExpected}
                </p>
              )}
            </div>

            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-medium text-stone-700">
                观察者 <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <UserIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                <select
                  value={observerId}
                  onChange={(e) => setObserverId(e.target.value)}
                  className={cn(
                    'w-full rounded-xl border bg-stone-50 py-2.5 pl-10 pr-4 text-sm text-stone-700 focus:bg-white focus:outline-none focus:ring-2',
                    errors.observerId
                      ? 'border-red-300 focus:border-red-400 focus:ring-red-100'
                      : 'border-stone-200 focus:border-primary-400 focus:ring-primary-100'
                  )}
                >
                  <option value="">请选择观察者...</option>
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </select>
              </div>
              {errors.observerId && (
                <p className="mt-1 flex items-center gap-1 text-xs text-red-500">
                  <AlertCircle className="h-3 w-3" />
                  {errors.observerId}
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-soft">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-stone-800">异常猫只记录</h2>
              <p className="mt-0.5 text-xs text-stone-500">
                记录观察中发现的异常猫只，包括健康问题、新猫等
              </p>
            </div>
            <button
              type="button"
              onClick={addAbnormalCat}
              className="inline-flex items-center gap-1.5 rounded-xl border border-primary-200 bg-primary-50 px-3 py-2 text-xs font-medium text-primary-700 transition-colors hover:bg-primary-100"
            >
              <Plus className="h-3.5 w-3.5" />
              添加异常记录
            </button>
          </div>

          <div className="space-y-4">
            {abnormalCats.map((ac, index) => {
              const errorKey = `abnormal_${index}_cat`;
              const selectedCat = colonyCats.find((c) => c.id === ac.cat_id);
              return (
                <div
                  key={index}
                  className="rounded-xl border border-stone-200 bg-stone-50 p-4"
                >
                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-stone-200 text-xs font-bold text-stone-600">
                        {index + 1}
                      </div>
                      <span className="text-sm font-medium text-stone-700">
                        异常猫只记录
                      </span>
                    </div>
                    {abnormalCats.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeAbnormalCat(index)}
                        className="inline-flex items-center gap-1 rounded-lg p-1.5 text-stone-400 transition-colors hover:bg-red-50 hover:text-red-500"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                      <label className="mb-2 block text-sm font-medium text-stone-700">
                        选择猫只
                      </label>
                      <div className="relative">
                        <CatIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                        <select
                          value={ac.cat_id}
                          onChange={(e) =>
                            handleAbnormalCatChange(index, 'cat_id', e.target.value)
                          }
                          className={cn(
                            'w-full rounded-xl border bg-white py-2.5 pl-10 pr-4 text-sm text-stone-700 focus:outline-none focus:ring-2',
                            errors[errorKey]
                              ? 'border-red-300 focus:border-red-400 focus:ring-red-100'
                              : 'border-stone-200 focus:border-primary-400 focus:ring-primary-100'
                          )}
                        >
                          <option value="">请选择...</option>
                          {colonyCats.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}（{c.color_pattern}）
                            </option>
                          ))}
                          <option value="new">新猫 / 未知猫</option>
                        </select>
                      </div>
                      {errors[errorKey] && (
                        <p className="mt-1 flex items-center gap-1 text-xs text-red-500">
                          <AlertCircle className="h-3 w-3" />
                          {errors[errorKey]}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-medium text-stone-700">
                        猫名
                        {(ac.cat_id === 'new' || !ac.cat_id) && (
                          <span className="text-red-500 ml-1">*</span>
                        )}
                      </label>
                      <div className="relative">
                        <PawPrint className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                        <input
                          type="text"
                          value={ac.cat_name}
                          onChange={(e) =>
                            handleAbnormalCatChange(
                              index,
                              'cat_name',
                              e.target.value
                            )
                          }
                          placeholder={
                            selectedCat
                              ? selectedCat.name
                              : '请输入猫名或描述...'
                          }
                          disabled={!!selectedCat}
                          className={cn(
                            'w-full rounded-xl border bg-white py-2.5 pl-10 pr-4 text-sm text-stone-700 placeholder:text-stone-400 focus:outline-none focus:ring-2 disabled:bg-stone-100 disabled:text-stone-500',
                            errors[errorKey]
                              ? 'border-red-300 focus:border-red-400 focus:ring-red-100'
                              : 'border-stone-200 focus:border-primary-400 focus:ring-primary-100'
                          )}
                        />
                      </div>
                    </div>

                    <div className="md:col-span-2">
                      <label className="mb-2 block text-sm font-medium text-stone-700">
                        异常描述
                      </label>
                      <div className="relative">
                        <FileText className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-stone-400" />
                        <textarea
                          rows={3}
                          value={ac.description}
                          onChange={(e) =>
                            handleAbnormalCatChange(
                              index,
                              'description',
                              e.target.value
                            )
                          }
                          placeholder="描述异常情况：如健康问题、受伤、行为异常等..."
                          className="w-full resize-none rounded-xl border border-stone-200 bg-white py-3 pl-10 pr-4 text-sm text-stone-700 placeholder:text-stone-400 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-100"
                        />
                      </div>
                    </div>

                    <div className="md:col-span-2">
                      <label className="mb-2 block text-sm font-medium text-stone-700">
                        照片URL（可选）
                      </label>
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <Image className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                          <input
                            type="text"
                            value={ac.photo_url}
                            onChange={(e) =>
                              handleAbnormalCatChange(
                                index,
                                'photo_url',
                                e.target.value
                              )
                            }
                            placeholder="https://... 图片链接"
                            className="w-full rounded-xl border border-stone-200 bg-white py-2.5 pl-10 pr-4 text-sm text-stone-700 placeholder:text-stone-400 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-100"
                          />
                        </div>
                      </div>
                      {ac.photo_url && (
                        <div className="mt-2 flex items-start gap-4 rounded-xl border border-stone-200 bg-white p-3">
                          <div className="relative h-20 w-28 flex-shrink-0 overflow-hidden rounded-lg">
                            <img
                              src={ac.photo_url}
                              alt="预览"
                              className="h-full w-full object-cover"
                              onError={(e) => {
                                (e.target as HTMLImageElement).style.display =
                                  'none';
                              }}
                            />
                          </div>
                          <div className="flex-1 pt-1 text-xs text-stone-500 break-all">
                            {ac.photo_url}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-soft">
          <h2 className="mb-5 text-base font-bold text-stone-800">观察备注</h2>
          <div className="relative">
            <FileText className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-stone-400" />
            <textarea
              rows={4}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="记录其他观察信息：如周边环境变化、喂食情况、社区反馈等..."
              className="w-full resize-none rounded-xl border border-stone-200 bg-stone-50 py-3 pl-10 pr-4 text-sm text-stone-700 placeholder:text-stone-400 focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
            />
          </div>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-soft">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-stone-800">现场照片</h2>
              <p className="mt-0.5 text-xs text-stone-500">
                上传或填写现场照片URL（1-3张起步，可添加更多）
              </p>
            </div>
            <button
              type="button"
              onClick={addPhotoField}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-medium text-stone-600 transition-colors hover:bg-stone-50"
            >
              <Plus className="h-3.5 w-3.5" />
              添加照片
            </button>
          </div>

          <div className="space-y-3">
            {photos.map((photo, index) => (
              <div key={index} className="flex items-start gap-3">
                <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-stone-100 text-stone-500">
                  <Image className="h-4 w-4" />
                </div>
                <div className="flex-1 space-y-2">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={photo}
                      onChange={(e) => handlePhotoChange(index, e.target.value)}
                      placeholder={`照片 ${index + 1} URL`}
                      className="flex-1 rounded-xl border border-stone-200 bg-stone-50 px-4 py-2.5 text-sm text-stone-700 placeholder:text-stone-400 focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
                    />
                    {photos.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removePhotoField(index)}
                        className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl border border-stone-200 text-stone-400 transition-colors hover:bg-red-50 hover:text-red-500 hover:border-red-200"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  {photo && (
                    <div className="flex items-start gap-4 rounded-xl border border-stone-200 bg-white p-3">
                      <div className="relative h-20 w-28 flex-shrink-0 overflow-hidden rounded-lg">
                        <img
                          src={photo}
                          alt={`照片${index + 1}预览`}
                          className="h-full w-full object-cover"
                          onError={(e) => {
                            (e.target as HTMLImageElement).style.display =
                              'none';
                          }}
                        />
                      </div>
                      <div className="flex-1 pt-1 text-xs text-stone-500 break-all">
                        {photo}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <button
            type="button"
            onClick={handleCreateHealthRecord}
            disabled={validAbnormalCatsForHealth.length === 0}
            className={cn(
              'flex items-center justify-center gap-2 rounded-2xl border p-4 text-sm font-medium transition-all',
              validAbnormalCatsForHealth.length > 0
                ? 'border-rose-200 bg-gradient-to-r from-rose-50 to-pink-50 text-rose-700 hover:from-rose-100 hover:to-pink-100 shadow-soft'
                : 'border-stone-200 bg-stone-50 text-stone-400 cursor-not-allowed'
            )}
          >
            <Stethoscope className="h-5 w-5" />
            <div className="text-left">
              <p className="font-bold">创建健康记录</p>
              <p className="text-xs font-normal opacity-75">
                {validAbnormalCatsForHealth.length > 0
                  ? `从 ${validAbnormalCatsForHealth.length} 条异常记录生成`
                  : '先填写异常猫只记录'}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={handleCreateNewCat}
            disabled={!hasNewCat}
            className={cn(
              'flex items-center justify-center gap-2 rounded-2xl border p-4 text-sm font-medium transition-all',
              hasNewCat
                ? 'border-violet-200 bg-gradient-to-r from-violet-50 to-purple-50 text-violet-700 hover:from-violet-100 hover:to-purple-100 shadow-soft'
                : 'border-stone-200 bg-stone-50 text-stone-400 cursor-not-allowed'
            )}
          >
            <PawPrint className="h-5 w-5" />
            <div className="text-left">
              <p className="font-bold">创建新猫档案</p>
              <p className="text-xs font-normal opacity-75">
                {hasNewCat ? '为发现的新猫创建档案' : '先添加「新猫/未知猫」记录'}
              </p>
            </div>
          </button>
        </div>

        <div className="sticky bottom-6 z-10 mx-auto max-w-xl">
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white/90 p-4 shadow-lg backdrop-blur">
            <div className="text-xs text-stone-500">
              <span className="font-medium text-stone-700">提交完成后</span>
              ，将自动更新下次观察日期并跳转群落详情页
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
                提交观察记录
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
