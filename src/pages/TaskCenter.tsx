import { useMemo, useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Plus,
  Filter,
  ChevronDown,
  ArrowRight,
  Scissors,
  HeartPulse,
  Eye,
  Package,
  ClipboardList,
  Clock,
  AlertCircle,
  User,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  CheckCircle2,
  XCircle,
  Loader2,
  AlertTriangle,
  X,
} from 'lucide-react';
import { useAppStore } from '@/store';
import {
  TASK_TYPES,
  TASK_TYPE_LABELS,
  TASK_STATUSES,
  TASK_STATUS_LABELS,
  TASK_PRIORITIES,
  TASK_PRIORITY_LABELS,
} from '@/constants';
import {
  formatDate,
  formatRelative,
  getDaysUntil,
} from '@/utils/helpers';
import { cn } from '@/lib/utils';
import { DataTable } from '@/components/ui/DataTable';
import { EmptyState } from '@/components/ui/EmptyState';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Modal } from '@/components/ui/Modal';
import { StatCard } from '@/components/ui/StatCard';
import type {
  Task,
  TaskStatus,
  TaskPriority,
  TaskType,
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
  'from-teal-400 to-cyan-500',
  'from-fuchsia-400 to-pink-500',
];

function hashColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

const TASK_TYPE_ICONS: Record<TaskType, typeof Scissors> = {
  release: Scissors,
  health: HeartPulse,
  observation: Eye,
  supply: Package,
  custom: ClipboardList,
};

const TASK_TYPE_ICON_BG: Record<TaskType, string> = {
  release: 'bg-violet-50 text-violet-600',
  health: 'bg-rose-50 text-rose-600',
  observation: 'bg-sky-50 text-sky-600',
  supply: 'bg-amber-50 text-amber-600',
  custom: 'bg-teal-50 text-teal-600',
};

function taskStatusToType(
  status: TaskStatus
): 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'accent' {
  switch (status) {
    case 'completed':
      return 'success';
    case 'pending':
      return 'warning';
    case 'processing':
      return 'info';
    case 'ignored':
      return 'neutral';
    default:
      return 'neutral';
  }
}

function priorityToColor(priority: TaskPriority): string {
  switch (priority) {
    case 'high':
      return 'bg-red-50 text-red-700 border-red-200';
    case 'medium':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'low':
      return 'bg-stone-100 text-stone-600 border-stone-200';
  }
}

const DEADLINE_SORT_OPTIONS = [
  { value: 'none', label: '不排序' },
  { value: 'asc', label: '截止时间升序' },
  { value: 'desc', label: '截止时间降序' },
] as const;

type DeadlineSort = (typeof DEADLINE_SORT_OPTIONS)[number]['value'];

const RELATED_RECORD_OPTIONS = [
  { value: 'none', label: '不关联' },
  { value: 'cat', label: '关联猫只' },
  { value: 'colony', label: '关联群落' },
] as const;

type RelatedRecordOption = (typeof RELATED_RECORD_OPTIONS)[number]['value'];

interface TaskFormData {
  title: string;
  description: string;
  type: TaskType;
  priority: TaskPriority;
  assignee_id: string;
  deadline: string;
  related_type: RelatedRecordOption;
  related_id: string;
  processing_notes: string;
}

const initialFormData: TaskFormData = {
  title: '',
  description: '',
  type: 'custom',
  priority: 'medium',
  assignee_id: '',
  deadline: '',
  related_type: 'none',
  related_id: '',
  processing_notes: '',
};

export default function TaskCenter() {
  const {
    tasks,
    users,
    cats,
    colonies,
    observationPlans,
    addTask,
    updateTaskStatus,
    generateAutoTasks,
  } = useAppStore();

  const [searchText, setSearchText] = useState('');
  const [typeFilter, setTypeFilter] = useState<TaskType | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<TaskStatus | 'all'>('all');
  const [assigneeFilter, setAssigneeFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | 'all'>('all');
  const [deadlineSort, setDeadlineSort] = useState<DeadlineSort>('none');
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState<TaskFormData>(initialFormData);
  const [formErrors, setFormErrors] = useState<Partial<Record<keyof TaskFormData, string>>>({});

  useEffect(() => {
    generateAutoTasks();
  }, [generateAutoTasks]);

  const stats = useMemo(() => {
    const s: Record<TaskStatus, number> = {
      pending: 0,
      processing: 0,
      completed: 0,
      ignored: 0,
    };
    tasks.forEach((t) => {
      s[t.status]++;
    });
    return s;
  }, [tasks]);

  const statConfigs: { status: TaskStatus; label: string; icon: typeof Clock; gradient: string }[] = [
    {
      status: 'pending',
      label: '待处理',
      icon: AlertCircle,
      gradient: 'from-amber-500 to-orange-600',
    },
    {
      status: 'processing',
      label: '处理中',
      icon: Loader2,
      gradient: 'from-sky-500 to-blue-600',
    },
    {
      status: 'completed',
      label: '已完成',
      icon: CheckCircle2,
      gradient: 'from-emerald-500 to-teal-600',
    },
    {
      status: 'ignored',
      label: '已忽略',
      icon: XCircle,
      gradient: 'from-stone-500 to-slate-600',
    },
  ];

  const filteredTasks = useMemo(() => {
    let result = [...tasks];

    if (searchText) {
      const s = searchText.toLowerCase();
      result = result.filter(
        (t) =>
          t.title.toLowerCase().includes(s) ||
          t.description.toLowerCase().includes(s)
      );
    }

    if (typeFilter !== 'all') {
      result = result.filter((t) => t.type === typeFilter);
    }

    if (statusFilter !== 'all') {
      result = result.filter((t) => t.status === statusFilter);
    }

    if (assigneeFilter !== 'all') {
      result = result.filter((t) => t.assignee_id === assigneeFilter);
    }

    if (priorityFilter !== 'all') {
      result = result.filter((t) => t.priority === priorityFilter);
    }

    if (deadlineSort !== 'none') {
      result.sort((a, b) => {
        if (!a.deadline && !b.deadline) return 0;
        if (!a.deadline) return 1;
        if (!b.deadline) return -1;
        const dateA = new Date(a.deadline).getTime();
        const dateB = new Date(b.deadline).getTime();
        return deadlineSort === 'asc' ? dateA - dateB : dateB - dateA;
      });
    }

    return result;
  }, [tasks, searchText, typeFilter, statusFilter, assigneeFilter, priorityFilter, deadlineSort]);

  const userMap = useMemo(() => {
    const map = new Map<string, (typeof users)[number]>();
    users.forEach((u) => map.set(u.id, u));
    return map;
  }, [users]);

  const observationPlanMap = useMemo(() => {
    const map = new Map<string, (typeof observationPlans)[number]>();
    observationPlans.forEach((p) => map.set(p.id, p));
    return map;
  }, [observationPlans]);

  const toggleDropdown = (id: string) => {
    setOpenDropdown(openDropdown === id ? null : id);
  };

  const handleQuickUpdate = (task: Task, nextStatus: TaskStatus) => {
    updateTaskStatus(task.id, nextStatus);
    setOpenDropdown(null);
  };

  const getRelatedLink = (task: Task): { to: string; label: string } | null => {
    if (!task.related_record_type || !task.related_record_id) return null;

    switch (task.related_record_type) {
      case 'cat':
        return { to: `/cats/${task.related_record_id}`, label: '查看猫只' };
      case 'colony':
        return { to: `/colonies/${task.related_record_id}`, label: '查看群落' };
      case 'tnr':
        return { to: `/tnr/${task.related_record_id}`, label: '查看TNR' };
      case 'supply':
        return { to: '/resources/supplies', label: '查看物资' };
      case 'observation_plan': {
        const plan = observationPlanMap.get(task.related_record_id);
        if (plan) {
          return { to: `/colonies/${plan.colony_id}`, label: '查看群落' };
        }
        return null;
      }
      default:
        return null;
    }
  };

  const isOverdue = (deadline: string | null): boolean => {
    if (!deadline) return false;
    return getDaysUntil(deadline) < 0;
  };

  const handleStatCardClick = (status: TaskStatus) => {
    if (statusFilter === status) {
      setStatusFilter('all');
    } else {
      setStatusFilter(status);
    }
  };

  const validateForm = (): boolean => {
    const errors: Partial<Record<keyof TaskFormData, string>> = {};

    if (!formData.title.trim()) {
      errors.title = '请输入任务标题';
    }
    if (!formData.description.trim()) {
      errors.description = '请输入任务描述';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = () => {
    if (!validateForm()) return;

    const currentUser = users[0] || { id: 'user-001' };

    addTask({
      title: formData.title.trim(),
      description: formData.description.trim(),
      type: formData.type,
      status: 'pending',
      priority: formData.priority,
      assignee_id: formData.assignee_id || null,
      creator_id: currentUser.id,
      deadline: formData.deadline || null,
      source_type: 'manual',
      related_record_type:
        formData.related_type === 'none' ? null : (formData.related_type as Task['related_record_type']),
      related_record_id:
        formData.related_type === 'none' || !formData.related_id ? null : formData.related_id,
      processing_notes: formData.processing_notes.trim(),
    });

    setIsModalOpen(false);
    setFormData(initialFormData);
    setFormErrors({});
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setFormData(initialFormData);
    setFormErrors({});
  };

  const columns = [
    {
      key: 'type',
      title: '类型',
      width: '120px',
      render: (task: Task) => {
        const Icon = TASK_TYPE_ICONS[task.type];
        return (
          <div className="flex items-center gap-2">
            <div
              className={cn(
                'flex h-8 w-8 items-center justify-center rounded-lg',
                TASK_TYPE_ICON_BG[task.type]
              )}
            >
              <Icon className="h-4 w-4" />
            </div>
            <span className="text-sm font-medium text-stone-700">
              {TASK_TYPE_LABELS[task.type]}
            </span>
          </div>
        );
      },
    },
    {
      key: 'title',
      title: '任务标题',
      render: (task: Task) => (
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-stone-800">{task.title}</p>
          <p className="mt-0.5 truncate text-xs text-stone-500">{task.description}</p>
        </div>
      ),
    },
    {
      key: 'priority',
      title: '优先级',
      width: '100px',
      align: 'center' as const,
      render: (task: Task) => (
        <span
          className={cn(
            'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium',
            priorityToColor(task.priority)
          )}
        >
          {task.priority === 'high' && <AlertTriangle className="h-3 w-3" />}
          {TASK_PRIORITY_LABELS[task.priority]}
        </span>
      ),
    },
    {
      key: 'assignee',
      title: '负责人',
      width: '140px',
      render: (task: Task) => {
        const assignee = task.assignee_id ? userMap.get(task.assignee_id) : null;
        if (!assignee) {
          return (
            <span className="inline-flex items-center gap-1 text-xs text-stone-400">
              <User className="h-3.5 w-3.5" />
              未分配
            </span>
          );
        }
        return (
          <div className="flex items-center gap-2">
            <div
              className={cn(
                'flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br ring-1 ring-white',
                hashColor(assignee.name)
              )}
            >
              {assignee.avatar ? (
                <img
                  src={assignee.avatar}
                  alt={assignee.name}
                  className="h-7 w-7 rounded-full object-cover"
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = 'none';
                  }}
                />
              ) : (
                <span className="text-[10px] font-bold text-white">
                  {assignee.name.slice(0, 1)}
                </span>
              )}
            </div>
            <span className="text-sm text-stone-700">{assignee.name}</span>
          </div>
        );
      },
    },
    {
      key: 'deadline',
      title: '截止时间',
      width: '140px',
      align: 'center' as const,
      render: (task: Task) => {
        if (!task.deadline) {
          return <span className="text-xs text-stone-400">无截止</span>;
        }
        const overdue = isOverdue(task.deadline) && task.status !== 'completed' && task.status !== 'ignored';
        return (
          <div className="flex flex-col items-center gap-1">
            <span
              className={cn(
                'text-sm font-medium',
                overdue ? 'text-red-600' : 'text-stone-700'
              )}
            >
              {formatDate(task.deadline)}
            </span>
            <StatusBadge
              status={overdue ? `已逾期${Math.abs(getDaysUntil(task.deadline))}天` : formatRelative(task.deadline)}
              type={overdue ? 'danger' : 'info'}
            />
          </div>
        );
      },
    },
    {
      key: 'status',
      title: '状态',
      width: '110px',
      align: 'center' as const,
      render: (task: Task) => (
        <StatusBadge
          status={TASK_STATUS_LABELS[task.status]}
          type={taskStatusToType(task.status)}
        />
      ),
    },
    {
      key: 'actions',
      title: '操作',
      width: '220px',
      align: 'right' as const,
      render: (task: Task) => {
        const relatedLink = getRelatedLink(task);
        return (
          <div className="flex items-center justify-end gap-2">
            {relatedLink && (
              <Link
                to={relatedLink.to}
                className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-600 transition-colors hover:bg-stone-50"
              >
                {relatedLink.label}
              </Link>
            )}
            <div className="relative">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  toggleDropdown(task.id);
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-primary-50 px-3 py-1.5 text-xs font-medium text-primary-700 transition-colors hover:bg-primary-100"
              >
                <ArrowRight className="h-3.5 w-3.5" />
                更新状态
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
              {openDropdown === task.id && (
                <div
                  className="absolute right-0 z-30 mt-1 w-48 rounded-xl border border-stone-200 bg-white p-2 shadow-lg"
                  onClick={(e) => e.stopPropagation()}
                >
                  <p className="px-2 py-1 text-[10px] font-medium uppercase tracking-wider text-stone-400">
                    切换状态
                  </p>
                  {TASK_STATUSES.filter((s) => s !== task.status).map((s) => (
                    <button
                      key={s}
                      onClick={() => handleQuickUpdate(task, s)}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-stone-50"
                    >
                      <StatusBadge
                        status={TASK_STATUS_LABELS[s]}
                        type={taskStatusToType(s)}
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-6" onClick={() => setOpenDropdown(null)}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-stone-800">任务中心</h1>
          <p className="mt-1 text-sm text-stone-500">
            自动生成与手动创建的任务统一管理，高效协作处理救助事务
          </p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary-500 to-primary-600 px-5 py-2.5 text-sm font-medium text-white shadow-md shadow-primary-500/25 transition-all hover:shadow-lg hover:shadow-primary-500/30 active:scale-[0.98]"
        >
          <Plus className="h-4 w-4" />
          创建手动任务
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statConfigs.map((config) => {
          const count = stats[config.status];
          const isActive = statusFilter === config.status;
          return (
            <button
              key={config.status}
              onClick={() => handleStatCardClick(config.status)}
              className={cn(
                'text-left transition-all duration-300',
                isActive && 'ring-2 ring-primary-400 ring-offset-2 rounded-2xl'
              )}
            >
              <StatCard
                title={config.label}
                value={count}
                icon={<config.icon className="h-5 w-5" />}
                gradient={config.gradient}
              />
            </button>
          );
        })}
      </div>

      <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-soft">
        <div className="mb-4 flex items-center gap-2 text-sm font-medium text-stone-600">
          <Filter className="h-4 w-4" />
          筛选条件
        </div>

        <div className="mb-4">
          <p className="mb-2 text-xs font-medium text-stone-500">任务类型</p>
          <div className="flex flex-wrap gap-1 rounded-xl border border-stone-200 bg-stone-50 p-1">
            <button
              onClick={() => setTypeFilter('all')}
              className={cn(
                'rounded-lg px-4 py-2 text-sm font-medium transition-all',
                typeFilter === 'all'
                  ? 'bg-white text-primary-600 shadow-sm'
                  : 'text-stone-600 hover:text-stone-800'
              )}
            >
              全部
            </button>
            {TASK_TYPES.map((type) => {
              const Icon = TASK_TYPE_ICONS[type];
              return (
                <button
                  key={type}
                  onClick={() => setTypeFilter(type)}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium transition-all',
                    typeFilter === type
                      ? 'bg-white text-primary-600 shadow-sm'
                      : 'text-stone-600 hover:text-stone-800'
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {TASK_TYPE_LABELS[type]}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mb-4">
          <p className="mb-2 text-xs font-medium text-stone-500">任务状态</p>
          <div className="flex flex-wrap gap-1 rounded-xl border border-stone-200 bg-stone-50 p-1">
            <button
              onClick={() => setStatusFilter('all')}
              className={cn(
                'rounded-lg px-4 py-2 text-sm font-medium transition-all',
                statusFilter === 'all'
                  ? 'bg-white text-primary-600 shadow-sm'
                  : 'text-stone-600 hover:text-stone-800'
              )}
            >
              全部
            </button>
            {TASK_STATUSES.map((status) => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={cn(
                  'rounded-lg px-4 py-2 text-sm font-medium transition-all',
                  statusFilter === status
                    ? 'bg-white text-primary-600 shadow-sm'
                    : 'text-stone-600 hover:text-stone-800'
                )}
              >
                {TASK_STATUS_LABELS[status]}
              </button>
            ))}
          </div>
        </div>

        <div className="mb-4">
          <p className="mb-2 text-xs font-medium text-stone-500">优先级</p>
          <div className="flex flex-wrap gap-1 rounded-xl border border-stone-200 bg-stone-50 p-1">
            <button
              onClick={() => setPriorityFilter('all')}
              className={cn(
                'rounded-lg px-4 py-2 text-sm font-medium transition-all',
                priorityFilter === 'all'
                  ? 'bg-white text-primary-600 shadow-sm'
                  : 'text-stone-600 hover:text-stone-800'
              )}
            >
              全部
            </button>
            {TASK_PRIORITIES.map((priority) => (
              <button
                key={priority}
                onClick={() => setPriorityFilter(priority)}
                className={cn(
                  'rounded-lg px-4 py-2 text-sm font-medium transition-all',
                  priorityFilter === priority
                    ? 'bg-white text-primary-600 shadow-sm'
                    : 'text-stone-600 hover:text-stone-800'
                )}
              >
                {TASK_PRIORITY_LABELS[priority]}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              placeholder="按标题、描述搜索..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 py-2.5 pl-10 pr-4 text-sm text-stone-700 placeholder:text-stone-400 focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
            />
          </div>

          <div>
            <select
              value={assigneeFilter}
              onChange={(e) => setAssigneeFilter(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-4 py-2.5 text-sm text-stone-700 focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
            >
              <option value="all">负责人筛选: 全部</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="relative">
              <select
                value={deadlineSort}
                onChange={(e) => setDeadlineSort(e.target.value as DeadlineSort)}
                className="w-full appearance-none rounded-xl border border-stone-200 bg-stone-50 px-4 py-2.5 pr-10 text-sm text-stone-700 focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
              >
                {DEADLINE_SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    截止时间: {opt.label}
                  </option>
                ))}
              </select>
              <div className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-stone-400">
                {deadlineSort === 'asc' ? (
                  <ArrowUp className="h-4 w-4" />
                ) : deadlineSort === 'desc' ? (
                  <ArrowDown className="h-4 w-4" />
                ) : (
                  <ArrowUpDown className="h-4 w-4" />
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {filteredTasks.length === 0 ? (
        <EmptyState
          title="没有找到符合条件的任务"
          description="尝试调整筛选条件，或者创建新的手动任务"
          actionText="创建手动任务"
          onAction={() => setIsModalOpen(true)}
          icon={<ClipboardList className="h-10 w-10 text-primary-400" />}
        />
      ) : (
        <DataTable
          columns={columns}
          data={filteredTasks}
          emptyText="暂无任务"
        />
      )}

      <Modal
        open={isModalOpen}
        onClose={handleCloseModal}
        title="创建手动任务"
        footer={
          <>
            <button
              onClick={handleCloseModal}
              className="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-5 py-2.5 text-sm font-medium text-stone-600 transition-colors hover:bg-stone-50"
            >
              <X className="h-4 w-4" />
              取消
            </button>
            <button
              onClick={handleSubmit}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary-500 to-primary-600 px-5 py-2.5 text-sm font-medium text-white shadow-md shadow-primary-500/25 transition-all hover:shadow-lg hover:shadow-primary-500/30 active:scale-[0.98]"
            >
              <CheckCircle2 className="h-4 w-4" />
              创建任务
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-stone-700">
              任务标题 <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              placeholder="请输入任务标题"
              value={formData.title}
              onChange={(e) => {
                setFormData({ ...formData, title: e.target.value });
                if (formErrors.title) setFormErrors({ ...formErrors, title: undefined });
              }}
              className={cn(
                'w-full rounded-xl border bg-stone-50 px-4 py-2.5 text-sm text-stone-700 placeholder:text-stone-400 focus:bg-white focus:outline-none focus:ring-2',
                formErrors.title
                  ? 'border-red-300 focus:border-red-400 focus:ring-red-100'
                  : 'border-stone-200 focus:border-primary-400 focus:ring-primary-100'
              )}
            />
            {formErrors.title && (
              <p className="mt-1 text-xs text-red-500">{formErrors.title}</p>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-stone-700">
              任务描述 <span className="text-red-500">*</span>
            </label>
            <textarea
              placeholder="请输入任务详细描述"
              rows={3}
              value={formData.description}
              onChange={(e) => {
                setFormData({ ...formData, description: e.target.value });
                if (formErrors.description) setFormErrors({ ...formErrors, description: undefined });
              }}
              className={cn(
                'w-full resize-none rounded-xl border bg-stone-50 px-4 py-2.5 text-sm text-stone-700 placeholder:text-stone-400 focus:bg-white focus:outline-none focus:ring-2',
                formErrors.description
                  ? 'border-red-300 focus:border-red-400 focus:ring-red-100'
                  : 'border-stone-200 focus:border-primary-400 focus:ring-primary-100'
              )}
            />
            {formErrors.description && (
              <p className="mt-1 text-xs text-red-500">{formErrors.description}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-stone-700">
                任务类型
              </label>
              <select
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value as TaskType })}
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-4 py-2.5 text-sm text-stone-700 focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
              >
                {TASK_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {TASK_TYPE_LABELS[type]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-stone-700">
                优先级
              </label>
              <select
                value={formData.priority}
                onChange={(e) => setFormData({ ...formData, priority: e.target.value as TaskPriority })}
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-4 py-2.5 text-sm text-stone-700 focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
              >
                {TASK_PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {TASK_PRIORITY_LABELS[p]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-stone-700">
                负责人
              </label>
              <select
                value={formData.assignee_id}
                onChange={(e) => setFormData({ ...formData, assignee_id: e.target.value })}
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-4 py-2.5 text-sm text-stone-700 focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
              >
                <option value="">未分配</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-stone-700">
                截止时间
              </label>
              <input
                type="date"
                value={formData.deadline}
                onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-4 py-2.5 text-sm text-stone-700 focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-stone-700">
              关联记录
            </label>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <select
                value={formData.related_type}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    related_type: e.target.value as RelatedRecordOption,
                    related_id: '',
                  })
                }
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-4 py-2.5 text-sm text-stone-700 focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
              >
                {RELATED_RECORD_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>

              {formData.related_type !== 'none' && (
                <select
                  value={formData.related_id}
                  onChange={(e) => setFormData({ ...formData, related_id: e.target.value })}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 px-4 py-2.5 text-sm text-stone-700 focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
                >
                  <option value="">请选择</option>
                  {formData.related_type === 'cat' &&
                    cats.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  {formData.related_type === 'colony' &&
                    colonies.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                </select>
              )}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-stone-700">
              处理备注
            </label>
            <textarea
              placeholder="填写处理备注信息（可选）"
              rows={2}
              value={formData.processing_notes}
              onChange={(e) => setFormData({ ...formData, processing_notes: e.target.value })}
              className="w-full resize-none rounded-xl border border-stone-200 bg-stone-50 px-4 py-2.5 text-sm text-stone-700 placeholder:text-stone-400 focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}
