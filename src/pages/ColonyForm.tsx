import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, Navigate, useLocation } from 'react-router-dom';
import {
  ArrowLeft,
  Save,
  X,
  MapPin,
  Upload,
  Info,
  AlertCircle,
  Star,
  User,
  Clock,
  FileText,
} from 'lucide-react';
import { useAppStore } from '@/store';
import { cn } from '@/lib/utils';
import type { Colony } from '@/types';

interface FormData {
  name: string;
  address: string;
  location: string;
  manager_id: string;
  observation_cycle: string;
  description: string;
  cover_image: string;
  is_focus: boolean;
  lat: number;
  lng: number;
}

const DEFAULT_FORM: FormData = {
  name: '',
  address: '',
  location: '',
  manager_id: '',
  observation_cycle: '7天',
  description: '',
  cover_image: '',
  is_focus: false,
  lat: 0,
  lng: 0,
};

const OBSERVATION_CYCLES = [
  '2天',
  '3天',
  '5天',
  '7天',
  '10天',
  '14天',
  '30天',
];

export default function ColonyForm() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();

  const isNewMode = id === 'new' || location.pathname.endsWith('/new');
  const isEditMode = !isNewMode && !!id;
  const pageTitle = isEditMode ? '编辑群落档案' : '新建群落档案';

  const { colonies, users, addColony, updateColony } = useAppStore();

  const editingColony = useMemo<Colony | null>(() => {
    if (!isEditMode || !id) return null;
    return colonies.find((c) => c.id === id) || null;
  }, [colonies, id, isEditMode]);

  const activeUsers = useMemo(
    () => users.filter((u) => u.is_active),
    [users]
  );

  const [formData, setFormData] = useState<FormData>(DEFAULT_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (isEditMode && editingColony) {
      setFormData({
        name: editingColony.name,
        address: editingColony.address,
        location: editingColony.location,
        manager_id: editingColony.manager_id,
        observation_cycle: editingColony.observation_cycle,
        description: editingColony.description,
        cover_image: editingColony.cover_image,
        is_focus: editingColony.is_focus,
        lat: editingColony.lat,
        lng: editingColony.lng,
      });
    }
  }, [isEditMode, editingColony]);

  const setField = <K extends keyof FormData>(
    key: K,
    value: FormData[K]
  ) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
    if (errors[key as string]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key as string];
        return next;
      });
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!formData.name.trim()) newErrors.name = '请输入群落名称';
    if (!formData.address.trim()) newErrors.address = '请输入详细地址';
    if (!formData.location.trim()) newErrors.location = '请输入位置说明';
    if (!formData.manager_id) newErrors.manager_id = '请选择负责人';
    if (!formData.observation_cycle)
      newErrors.observation_cycle = '请选择观察周期';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    const colonyPayload = {
      name: formData.name.trim(),
      address: formData.address.trim(),
      location: formData.location.trim(),
      manager_id: formData.manager_id,
      observation_cycle: formData.observation_cycle,
      description: formData.description.trim(),
      cover_image: formData.cover_image.trim(),
      lat: formData.lat,
      lng: formData.lng,
    };

    if (isEditMode && id) {
      updateColony(id, {
        ...colonyPayload,
        is_focus: formData.is_focus,
      });
    } else {
      addColony(colonyPayload);
    }
    navigate('/colonies');
  };

  const handleCancel = () => {
    if (isEditMode && id) {
      navigate(`/colonies/${id}`);
    } else {
      navigate('/colonies');
    }
  };

  if (!isNewMode && !editingColony) {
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
                群落名称 <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setField('name', e.target.value)}
                placeholder="例如：樱花公园群落"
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

            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-medium text-stone-700">
                详细地址 <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) => setField('address', e.target.value)}
                  placeholder="详细到门牌号或明显地标，例如：城东区樱花大道88号樱花公园内西北角"
                  className={cn(
                    'w-full rounded-xl border bg-stone-50 py-2.5 pl-10 pr-4 text-sm text-stone-700 placeholder:text-stone-400 focus:bg-white focus:outline-none focus:ring-2',
                    errors.address
                      ? 'border-red-300 focus:border-red-400 focus:ring-red-100'
                      : 'border-stone-200 focus:border-primary-400 focus:ring-primary-100'
                  )}
                />
              </div>
              {errors.address && (
                <p className="mt-1 flex items-center gap-1 text-xs text-red-500">
                  <AlertCircle className="h-3 w-3" />
                  {errors.address}
                </p>
              )}
            </div>

            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-medium text-stone-700">
                位置说明 <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.location}
                onChange={(e) => setField('location', e.target.value)}
                placeholder="简短位置描述，例如：城东樱花公园 / 阳光花园小区"
                className={cn(
                  'w-full rounded-xl border bg-stone-50 px-4 py-2.5 text-sm text-stone-700 placeholder:text-stone-400 focus:bg-white focus:outline-none focus:ring-2',
                  errors.location
                    ? 'border-red-300 focus:border-red-400 focus:ring-red-100'
                    : 'border-stone-200 focus:border-primary-400 focus:ring-primary-100'
                )}
              />
              {errors.location && (
                <p className="mt-1 flex items-center gap-1 text-xs text-red-500">
                  <AlertCircle className="h-3 w-3" />
                  {errors.location}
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
                  value={formData.manager_id}
                  onChange={(e) => setField('manager_id', e.target.value)}
                  className={cn(
                    'w-full rounded-xl border bg-stone-50 py-2.5 pl-10 pr-4 text-sm text-stone-700 focus:bg-white focus:outline-none focus:ring-2',
                    errors.manager_id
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
              {errors.manager_id && (
                <p className="mt-1 flex items-center gap-1 text-xs text-red-500">
                  <AlertCircle className="h-3 w-3" />
                  {errors.manager_id}
                </p>
              )}
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-stone-700">
                观察周期 <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Clock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                <select
                  value={formData.observation_cycle}
                  onChange={(e) =>
                    setField('observation_cycle', e.target.value)
                  }
                  className={cn(
                    'w-full rounded-xl border bg-stone-50 py-2.5 pl-10 pr-4 text-sm text-stone-700 focus:bg-white focus:outline-none focus:ring-2',
                    errors.observation_cycle
                      ? 'border-red-300 focus:border-red-400 focus:ring-red-100'
                      : 'border-stone-200 focus:border-primary-400 focus:ring-primary-100'
                  )}
                >
                  {OBSERVATION_CYCLES.map((c) => (
                    <option key={c} value={c}>
                      每 {c}
                    </option>
                  ))}
                </select>
              </div>
              {errors.observation_cycle && (
                <p className="mt-1 flex items-center gap-1 text-xs text-red-500">
                  <AlertCircle className="h-3 w-3" />
                  {errors.observation_cycle}
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-soft">
          <h2 className="mb-5 text-base font-bold text-stone-800">详细信息</h2>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-medium text-stone-700">
                群落描述
              </label>
              <div className="relative">
                <FileText className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-stone-400" />
                <textarea
                  rows={5}
                  value={formData.description}
                  onChange={(e) => setField('description', e.target.value)}
                  placeholder="描述该群落的环境特点、猫只活动范围、注意事项、周边情况等..."
                  className="w-full resize-none rounded-xl border border-stone-200 bg-stone-50 py-3 pl-10 pr-4 text-sm text-stone-700 placeholder:text-stone-400 focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
                />
              </div>
              <p className="mt-1 flex items-center gap-1 text-xs text-stone-400">
                <Info className="h-3 w-3" />
                详细的描述有助于志愿者快速了解该群落的基本情况
              </p>
            </div>

            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-medium text-stone-700">
                封面图URL
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={formData.cover_image}
                  onChange={(e) => setField('cover_image', e.target.value)}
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
              {formData.cover_image && (
                <div className="mt-3 flex items-start gap-4 rounded-xl border border-stone-200 bg-stone-50 p-3">
                  <div className="relative h-24 w-32 flex-shrink-0 overflow-hidden rounded-lg">
                    <img
                      src={formData.cover_image}
                      alt="预览"
                      className="h-full w-full object-cover"
                      onError={(e) => {
                        (e.target as HTMLImageElement).style.display = 'none';
                      }}
                    />
                  </div>
                  <div className="flex-1 pt-1 text-xs text-stone-500">
                    <p className="font-medium text-stone-700">图片预览</p>
                    <p className="mt-1 break-all">{formData.cover_image}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setField('cover_image', '')}
                    className="text-stone-400 hover:text-red-500"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>

            <div className="md:col-span-2">
              <div
                className={cn(
                  'flex items-center justify-between rounded-xl border p-5 transition-colors',
                  formData.is_focus
                    ? 'border-amber-200 bg-gradient-to-r from-amber-50 to-orange-50'
                    : 'border-stone-200 bg-stone-50'
                )}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={cn(
                      'flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg transition-colors',
                      formData.is_focus
                        ? 'bg-amber-100 text-amber-600'
                        : 'bg-stone-100 text-stone-500'
                    )}
                  >
                    <Star
                      className={cn(
                        'h-5 w-5 transition-colors',
                        formData.is_focus && 'fill-current'
                      )}
                    />
                  </div>
                  <div>
                    <p
                      className={cn(
                        'text-sm font-bold',
                        formData.is_focus
                          ? 'text-amber-800'
                          : 'text-stone-700'
                      )}
                    >
                      {formData.is_focus
                        ? '已标记为重点群落'
                        : '设为重点群落'}
                    </p>
                    <p className="mt-0.5 text-xs text-stone-500">
                      重点群落将在列表中高亮显示，便于优先关注绝育率低、健康问题多或幼猫数量多的群落
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setField('is_focus', !formData.is_focus)}
                  className={cn(
                    'relative h-6 w-11 rounded-full transition-colors',
                    formData.is_focus ? 'bg-amber-500' : 'bg-stone-300'
                  )}
                >
                  <span
                    className={cn(
                      'absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-all',
                      formData.is_focus ? 'left-[1.375rem]' : 'left-0.5'
                    )}
                  />
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="sticky bottom-6 z-10 mx-auto max-w-xl">
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white/90 p-4 shadow-lg backdrop-blur">
            <div className="text-xs text-stone-500">
              <span className="font-medium text-stone-700">
                {isEditMode ? '编辑完成后' : '创建完成后'}
              </span>
              ，将自动跳转到群落列表页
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
                {isEditMode ? '保存修改' : '创建群落'}
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
