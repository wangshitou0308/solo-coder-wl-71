import { useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Cat as CatIcon,
  Scissors,
  CalendarDays,
  MapPin,
  Edit3,
  ArrowRight,
  Syringe,
  Home,
  Check,
  User,
  Building2,
  Stethoscope,
  Pill,
  Bug,
  FileText,
  Heart,
  XCircle,
} from 'lucide-react';
import { useAppStore } from '@/store';
import {
  formatDate,
  getStatusColor,
} from '@/utils/helpers';
import { cn } from '@/lib/utils';
import { Timeline } from '@/components/ui/Timeline';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import type { TnrStatus, TnrRecord } from '@/types';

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

const STEPS: Array<TnrStatus> = ['待诱捕', '已诱捕', '手术中', '恢复中', '已放归'];

const NEXT_STATUS_MAP: Record<TnrStatus, TnrStatus | null> = {
  '待诱捕': '已诱捕',
  '已诱捕': '手术中',
  '手术中': '恢复中',
  '恢复中': '已放归',
  '已放归': null,
  '取消': null,
};

interface StepConfig {
  status: TnrStatus;
  icon: typeof CatIcon;
  gradient: string;
}

const STEP_CONFIGS: StepConfig[] = [
  { status: '待诱捕', icon: Home, gradient: 'from-slate-500 to-slate-600' },
  { status: '已诱捕', icon: CatIcon, gradient: 'from-blue-500 to-blue-600' },
  { status: '手术中', icon: Scissors, gradient: 'from-violet-500 to-violet-600' },
  { status: '恢复中', icon: Heart, gradient: 'from-amber-500 to-amber-600' },
  { status: '已放归', icon: Syringe, gradient: 'from-emerald-500 to-emerald-600' },
];

export default function TnrDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { tnrRecords, cats, colonies, hospitals, users, updateTnrStatus } = useAppStore();

  const record = useMemo(() => tnrRecords.find((r) => r.id === id), [tnrRecords, id]);
  const cat = useMemo(() => cats.find((c) => c.id === record?.cat_id), [cats, record]);
  const colony = useMemo(() => colonies.find((c) => c.id === record?.colony_id), [colonies, record]);
  const trapper = useMemo(() => users.find((u) => u.id === record?.trapper_id), [users, record]);
  const releaser = useMemo(() => {
    if (!record?.releaser_id) return null;
    return users.find((u) => u.id === record.releaser_id);
  }, [users, record]);
  const hospital = useMemo(() => {
    if (!record?.hospital_id) return null;
    return hospitals.find((h) => h.id === record.hospital_id);
  }, [hospitals, record]);

  const currentStepIndex = useMemo(() => {
    if (!record) return -1;
    if (record.status === '取消') return -1;
    return STEPS.indexOf(record.status);
  }, [record]);

  const nextStatus = record ? NEXT_STATUS_MAP[record.status] : null;

  if (!record) {
    return (
      <EmptyState
        title="TNR记录不存在"
        description="未找到该TNR记录，可能已被删除"
        actionText="返回TNR列表"
        onAction={() => navigate('/tnr')}
      />
    );
  }

  const generateTimelineItems = () => {
    const items: Array<{
      date: string;
      title: string;
      description?: string;
      status: 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'accent';
      statusText: string;
      icon?: React.ReactNode;
    }> = [];

    items.push({
      date: formatDate(record.trap_date),
      title: '创建TNR记录 / 待诱捕',
      description: trapper ? `诱捕人: ${trapper.name}` : undefined,
      status: 'neutral',
      statusText: '待诱捕',
      icon: <Home className="h-4 w-4" />,
    });

    if (['已诱捕', '手术中', '恢复中', '已放归'].includes(record.status)) {
      items.push({
        date: formatDate(record.trap_date),
        title: '成功诱捕',
        description: [
          trapper && `诱捕人: ${trapper.name}`,
          record.trap_cage_number && `诱捕笼: ${record.trap_cage_number}`,
          record.bait_type && `诱饵: ${record.bait_type}`,
        ].filter(Boolean).join(' | '),
        status: 'info',
        statusText: '已诱捕',
        icon: <CatIcon className="h-4 w-4" />,
      });
    }

    if (['手术中', '恢复中', '已放归'].includes(record.status) && record.surgery_date) {
      items.push({
        date: formatDate(record.surgery_date),
        title: '完成绝育手术',
        description: [
          hospital && `医院: ${hospital.name}`,
          record.doctor_name && `医生: ${record.doctor_name}`,
          record.surgery_method && `手术方式: ${record.surgery_method}`,
          record.has_ear_tip && `剪耳标记: ${record.ear_tip_side || '已剪'}`,
          record.vaccines.length > 0 && `疫苗: ${record.vaccines.join('、')}`,
          record.deworming && `驱虫: ${record.deworming}`,
        ].filter(Boolean).join(' | '),
        status: 'accent',
        statusText: '手术中',
        icon: <Scissors className="h-4 w-4" />,
      });
    }

    if (['恢复中', '已放归'].includes(record.status)) {
      items.push({
        date: record.surgery_date ? formatDate(record.surgery_date) : '手术当日',
        title: '术后恢复',
        description: [
          record.recovery_days !== null && `恢复天数: ${record.recovery_days}天`,
          record.recovery_notes && record.recovery_notes,
        ].filter(Boolean).join(' | '),
        status: 'warning',
        statusText: '恢复中',
        icon: <Heart className="h-4 w-4" />,
      });
    }

    if (record.status === '已放归' && record.release_date) {
      items.push({
        date: formatDate(record.release_date),
        title: '成功放归',
        description: [
          releaser && `放归人: ${releaser.name}`,
          record.release_notes && record.release_notes,
        ].filter(Boolean).join(' | '),
        status: 'success',
        statusText: '已放归',
        icon: <Check className="h-4 w-4" />,
      });
    }

    if (record.status === '取消') {
      items.push({
        date: formatDate(record.trap_date),
        title: '记录已取消',
        status: 'danger',
        statusText: '取消',
        icon: <XCircle className="h-4 w-4" />,
      });
    }

    return items;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate('/tnr')}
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
            <span className="text-stone-700">#{record.id.slice(-6)}</span>
          </nav>
          <div className="mt-1 flex items-center gap-3">
            <h1 className="text-xl font-bold text-stone-800">
              TNR记录 #{record.id.slice(-6)}
            </h1>
            <StatusBadge status={record.status} type={tnrStatusToType(record.status)} className="!text-sm !px-4 !py-1.5" />
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-soft">
        <h3 className="mb-6 text-base font-bold text-stone-800">TNR进度</h3>
        <div className="relative">
          <div className="flex items-start justify-between gap-2">
            {STEP_CONFIGS.map((config, index) => {
              const isDone = currentStepIndex > index;
              const isCurrent = currentStepIndex === index;
              const isCancelled = record.status === '取消';
              const StepIcon = config.icon;
              return (
                <div key={config.status} className="relative flex flex-1 flex-col items-center">
                  {index < STEP_CONFIGS.length - 1 && (
                    <div className="absolute left-1/2 top-5 h-0.5 w-full -translate-y-1/2">
                      <div className={cn(
                        'h-full transition-all duration-500',
                        (isDone || (isCurrent && index === 0))
                          ? 'bg-gradient-to-r from-primary-400 to-primary-500'
                          : 'bg-stone-200'
                      )} style={{ width: currentStepIndex > index ? '100%' : '50%' }} />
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
                    {config.status}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-soft">
          <div className="mb-5 flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <CatIcon className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-stone-800">诱捕信息</h3>
              <p className="text-xs text-stone-500">猫只与诱捕相关信息</p>
            </div>
          </div>

          <div className="mb-5 rounded-xl bg-stone-50 p-4">
            <div className="flex items-center gap-4">
              <div
                className={cn(
                  'flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br shadow-md ring-4 ring-white',
                  cat ? hashColor(cat.name) : 'from-stone-400 to-stone-600'
                )}
              >
                {cat?.photo_url ? (
                  <img
                    src={cat.photo_url}
                    alt={cat.name}
                    className="h-16 w-16 rounded-full object-cover"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = 'none';
                    }}
                  />
                ) : (
                  <CatIcon className="h-8 w-8 text-white" strokeWidth={1.5} />
                )}
              </div>
              <div className="flex-1">
                {cat ? (
                  <Link
                    to={`/cats/${cat.id}`}
                    className="text-lg font-bold text-stone-800 hover:text-primary-600 transition-colors"
                  >
                    {cat.name}
                  </Link>
                ) : (
                  <p className="text-lg font-bold text-stone-800">未知猫只</p>
                )}
                {cat && (
                  <p className="mt-0.5 text-sm text-stone-500">
                    {cat.gender} · {cat.color_pattern} · {cat.estimated_age_months}月龄
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-4">
            {colony && (
              <div className="flex items-start gap-3 border-b border-stone-50 pb-4">
                <MapPin className="mt-0.5 h-4 w-4 text-stone-400 flex-shrink-0" />
                <div className="flex-1">
                  <p className="text-xs text-stone-500">所属群落</p>
                  <Link
                    to={`/colonies/${colony.id}`}
                    className="text-sm font-medium text-stone-800 hover:text-primary-600 transition-colors"
                  >
                    {colony.name}
                  </Link>
                </div>
              </div>
            )}

            {trapper && (
              <div className="flex items-start gap-3 border-b border-stone-50 pb-4">
                <User className="mt-0.5 h-4 w-4 text-stone-400 flex-shrink-0" />
                <div className="flex-1">
                  <p className="text-xs text-stone-500">诱捕人</p>
                  <p className="text-sm font-medium text-stone-800">{trapper.name}</p>
                  <p className="text-xs text-stone-500">{trapper.phone}</p>
                </div>
              </div>
            )}

            <div className="flex items-start gap-3 border-b border-stone-50 pb-4">
              <CalendarDays className="mt-0.5 h-4 w-4 text-stone-400 flex-shrink-0" />
              <div className="flex-1">
                <p className="text-xs text-stone-500">诱捕日期</p>
                <p className="text-sm font-medium text-stone-800">{formatDate(record.trap_date)}</p>
              </div>
            </div>

            {record.trap_cage_number && (
              <div className="flex items-start gap-3 border-b border-stone-50 pb-4">
                <div className="mt-0.5 flex h-4 w-4 items-center justify-center flex-shrink-0">
                  <FileText className="h-4 w-4 text-stone-400" />
                </div>
                <div className="flex-1">
                  <p className="text-xs text-stone-500">诱捕笼编号</p>
                  <p className="text-sm font-medium text-stone-800">{record.trap_cage_number}</p>
                </div>
              </div>
            )}

            {record.bait_type && (
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-4 w-4 items-center justify-center flex-shrink-0">
                  <Pill className="h-4 w-4 text-stone-400" />
                </div>
                <div className="flex-1">
                  <p className="text-xs text-stone-500">诱饵类型</p>
                  <p className="text-sm font-medium text-stone-800">{record.bait_type}</p>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-soft">
            <div className="mb-5 flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                <Scissors className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-stone-800">手术信息</h3>
                <p className="text-xs text-stone-500">绝育手术相关记录</p>
              </div>
            </div>

            {!hospital && !record.doctor_name && !record.surgery_method ? (
              <div className="rounded-xl bg-stone-50 p-6 text-center">
                <Stethoscope className="mx-auto h-8 w-8 text-stone-300" />
                <p className="mt-2 text-sm text-stone-500">尚未安排手术</p>
              </div>
            ) : (
              <div className="space-y-4">
                {hospital && (
                  <div className="flex items-start gap-3 border-b border-stone-50 pb-4">
                    <Building2 className="mt-0.5 h-4 w-4 text-stone-400 flex-shrink-0" />
                    <div className="flex-1">
                      <p className="text-xs text-stone-500">合作医院</p>
                      <p className="text-sm font-medium text-stone-800">{hospital.name}</p>
                      <p className="text-xs text-stone-500">{hospital.phone}</p>
                    </div>
                  </div>
                )}

                {record.doctor_name && (
                  <div className="flex items-start gap-3 border-b border-stone-50 pb-4">
                    <Stethoscope className="mt-0.5 h-4 w-4 text-stone-400 flex-shrink-0" />
                    <div className="flex-1">
                      <p className="text-xs text-stone-500">主治医生</p>
                      <p className="text-sm font-medium text-stone-800">{record.doctor_name}</p>
                    </div>
                  </div>
                )}

                {record.surgery_method && (
                  <div className="flex items-start gap-3 border-b border-stone-50 pb-4">
                    <Scissors className="mt-0.5 h-4 w-4 text-stone-400 flex-shrink-0" />
                    <div className="flex-1">
                      <p className="text-xs text-stone-500">手术方式</p>
                      <p className="text-sm font-medium text-stone-800">{record.surgery_method}</p>
                    </div>
                  </div>
                )}

                {record.surgery_date && (
                  <div className="flex items-start gap-3 border-b border-stone-50 pb-4">
                    <CalendarDays className="mt-0.5 h-4 w-4 text-stone-400 flex-shrink-0" />
                    <div className="flex-1">
                      <p className="text-xs text-stone-500">手术日期</p>
                      <p className="text-sm font-medium text-stone-800">{formatDate(record.surgery_date)}</p>
                    </div>
                  </div>
                )}

                <div className="flex items-start gap-3 border-b border-stone-50 pb-4">
                  <Scissors className="mt-0.5 h-4 w-4 text-stone-400 flex-shrink-0" />
                  <div className="flex-1">
                    <p className="text-xs text-stone-500">剪耳标记</p>
                    <p className="text-sm font-medium text-stone-800">
                      {record.has_ear_tip
                        ? record.ear_tip_side
                          ? `已剪耳（${record.ear_tip_side}）`
                          : '已剪耳'
                        : '未剪耳'}
                    </p>
                  </div>
                </div>

                {record.vaccines.length > 0 && (
                  <div className="flex items-start gap-3 border-b border-stone-50 pb-4">
                    <Syringe className="mt-0.5 h-4 w-4 text-stone-400 flex-shrink-0" />
                    <div className="flex-1">
                      <p className="text-xs text-stone-500">接种疫苗</p>
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        {record.vaccines.map((v) => (
                          <span
                            key={v}
                            className="inline-flex items-center rounded-full bg-violet-50 px-2.5 py-0.5 text-xs font-medium text-violet-700"
                          >
                            {v}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {record.deworming && (
                  <div className="flex items-start gap-3">
                    <Bug className="mt-0.5 h-4 w-4 text-stone-400 flex-shrink-0" />
                    <div className="flex-1">
                      <p className="text-xs text-stone-500">驱虫</p>
                      <p className="text-sm font-medium text-stone-800">{record.deworming}</p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-soft">
            <div className="mb-5 flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <Heart className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-stone-800">恢复与放归</h3>
                <p className="text-xs text-stone-500">术后恢复与放归信息</p>
              </div>
            </div>

            {record.status === '待诱捕' || record.status === '已诱捕' || record.status === '手术中' ? (
              <div className="rounded-xl bg-stone-50 p-6 text-center">
                <Heart className="mx-auto h-8 w-8 text-stone-300" />
                <p className="mt-2 text-sm text-stone-500">尚未进入恢复阶段</p>
              </div>
            ) : (
              <div className="space-y-4">
                {record.recovery_days !== null && (
                  <div className="flex items-start gap-3 border-b border-stone-50 pb-4">
                    <CalendarDays className="mt-0.5 h-4 w-4 text-stone-400 flex-shrink-0" />
                    <div className="flex-1">
                      <p className="text-xs text-stone-500">恢复天数</p>
                      <p className="text-sm font-medium text-stone-800">{record.recovery_days} 天</p>
                    </div>
                  </div>
                )}

                {record.recovery_notes && (
                  <div className="flex items-start gap-3 border-b border-stone-50 pb-4">
                    <FileText className="mt-0.5 h-4 w-4 text-stone-400 flex-shrink-0" />
                    <div className="flex-1">
                      <p className="text-xs text-stone-500">恢复笔记</p>
                      <p className="mt-1 rounded-lg bg-stone-50 p-3 text-sm text-stone-700">
                        {record.recovery_notes}
                      </p>
                    </div>
                  </div>
                )}

                {record.release_date && (
                  <div className="flex items-start gap-3 border-b border-stone-50 pb-4">
                    <Home className="mt-0.5 h-4 w-4 text-stone-400 flex-shrink-0" />
                    <div className="flex-1">
                      <p className="text-xs text-stone-500">放归日期</p>
                      <p className="text-sm font-medium text-stone-800">{formatDate(record.release_date)}</p>
                    </div>
                  </div>
                )}

                {releaser && (
                  <div className="flex items-start gap-3 border-b border-stone-50 pb-4">
                    <User className="mt-0.5 h-4 w-4 text-stone-400 flex-shrink-0" />
                    <div className="flex-1">
                      <p className="text-xs text-stone-500">放归人</p>
                      <p className="text-sm font-medium text-stone-800">{releaser.name}</p>
                    </div>
                  </div>
                )}

                {record.release_notes && (
                  <div className="flex items-start gap-3">
                    <FileText className="mt-0.5 h-4 w-4 text-stone-400 flex-shrink-0" />
                    <div className="flex-1">
                      <p className="text-xs text-stone-500">放归备注</p>
                      <p className="mt-1 rounded-lg bg-stone-50 p-3 text-sm text-stone-700">
                        {record.release_notes}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-soft">
        <div className="mb-5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-stone-800">操作历史</h3>
              <p className="text-xs text-stone-500">该TNR记录的完整操作时间线</p>
            </div>
          </div>
        </div>
        <Timeline items={generateTimelineItems()} />
      </div>

      <div className="sticky bottom-6 z-10 mx-auto max-w-xl">
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white/90 p-4 shadow-lg backdrop-blur">
          <div className="text-xs text-stone-500">
            当前状态:
            <span className={cn(
              'ml-1 inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium border',
              getStatusColor(record.status)
            )}>
              {record.status}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate(`/tnr/${record.id}/edit`)}
              className="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-5 py-2.5 text-sm font-medium text-stone-600 transition-colors hover:bg-stone-50"
            >
              <Edit3 className="h-4 w-4" />
              编辑
            </button>
            {record.status !== '取消' && (
              <button
                onClick={() => updateTnrStatus(record.id, '取消')}
                className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-5 py-2.5 text-sm font-medium text-red-600 transition-colors hover:bg-red-100"
              >
                <XCircle className="h-4 w-4" />
                取消
              </button>
            )}
            {nextStatus && (
              <button
                onClick={() => updateTnrStatus(record.id, nextStatus)}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary-500 to-primary-600 px-5 py-2.5 text-sm font-medium text-white shadow-md shadow-primary-500/25 transition-all hover:shadow-lg hover:shadow-primary-500/30 active:scale-[0.98]"
              >
                <ArrowRight className="h-4 w-4" />
                更新为{nextStatus}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
