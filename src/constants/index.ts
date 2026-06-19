import type {
  ColorPattern,
  Gender,
  AgeCategory,
  TnrStatus,
  BcsLevel,
  Severity,
  SupplyCategory,
  LoanStatus,
  CatStatus,
  SurgeryMethod,
  UserRole,
  TaskType,
  TaskStatus,
  TaskPriority,
  ObservationCycleType,
  TnrPlanStatus,
} from '../types';

export const COLOR_PATTERNS: readonly ColorPattern[] = [
  '橘猫',
  '三花',
  '狸花',
  '奶牛',
  '纯黑',
  '纯白',
  '玳瑁',
  '蓝猫',
  '银渐层',
  '其他',
] as const;

export const GENDERS: readonly Gender[] = ['公', '母', '未知'] as const;

export const AGE_CATEGORIES: readonly AgeCategory[] = [
  '幼猫(<6月)',
  '亚成体(6-12月)',
  '成体(1-7岁)',
  '老年(>7岁)',
] as const;

export const CAT_STATUSES: readonly CatStatus[] = [
  '健康',
  '观察中',
  '治疗中',
  '失踪',
  '已领养',
] as const;

export const TNR_STATUSES: readonly TnrStatus[] = [
  '待诱捕',
  '已诱捕',
  '手术中',
  '恢复中',
  '已放归',
  '取消',
] as const;

export const SURGERY_METHODS: readonly SurgeryMethod[] = [
  '母猫侧切',
  '母猫正切',
  '公猫常规',
  '其他',
] as const;

export const BCS_LEVELS: readonly BcsLevel[] = [
  { score: 1, label: '极瘦', color: '#EF4444' },
  { score: 2, label: '过瘦', color: '#F97316' },
  { score: 3, label: '偏瘦', color: '#EAB308' },
  { score: 4, label: '略瘦', color: '#84CC16' },
  { score: 5, label: '理想', color: '#22C55E' },
  { score: 6, label: '略胖', color: '#84CC16' },
  { score: 7, label: '偏胖', color: '#EAB308' },
  { score: 8, label: '过胖', color: '#F97316' },
  { score: 9, label: '肥胖', color: '#EF4444' },
] as const;

export const SEVERITY_LEVELS: readonly Severity[] = [
  '轻微',
  '中等',
  '严重',
  '危急',
] as const;

export const SUPPLY_CATEGORIES: readonly SupplyCategory[] = [
  '诱捕笼',
  '医疗物资',
  '猫粮',
  '其他',
] as const;

export const LOAN_STATUSES: readonly LoanStatus[] = [
  '借出中',
  '已归还',
  '逾期',
] as const;

export const USER_ROLES: readonly UserRole[] = [
  'admin',
  'volunteer',
  'project_manager',
  'hospital',
] as const;

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  admin: '系统管理员',
  volunteer: '救助志愿者',
  project_manager: '项目管理员',
  hospital: '合作医院',
};

export const BAIT_TYPES = ['猫粮', '罐头', '小鱼干', '鸡肉', '其他'] as const;

export const WEATHER_TYPES = ['晴', '多云', '阴', '小雨', '中雨', '大雨', '雪'] as const;

export const VACCINE_TYPES = ['猫三联', '狂犬疫苗', '猫瘟', '猫鼻支'] as const;

export const DEWORMING_TYPES = ['体内驱虫', '体外驱虫', '体内外同驱'] as const;

export const TASK_TYPES: readonly TaskType[] = [
  'release',
  'health',
  'observation',
  'supply',
  'custom',
] as const;

export const TASK_TYPE_LABELS: Record<TaskType, string> = {
  release: '待放归',
  health: '健康异常',
  observation: '观察计划到期',
  supply: '物资逾期',
  custom: '手动任务',
};

export const TASK_STATUSES: readonly TaskStatus[] = [
  'pending',
  'processing',
  'completed',
  'ignored',
] as const;

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  pending: '待处理',
  processing: '处理中',
  completed: '已完成',
  ignored: '已忽略',
};

export const TASK_PRIORITIES: readonly TaskPriority[] = [
  'high',
  'medium',
  'low',
] as const;

export const TASK_PRIORITY_LABELS: Record<TaskPriority, string> = {
  high: '高',
  medium: '中',
  low: '低',
};

export const OBSERVATION_CYCLE_TYPES: readonly ObservationCycleType[] = [
  'daily',
  'weekly',
  'biweekly',
  'custom',
] as const;

export const OBSERVATION_CYCLE_LABELS: Record<ObservationCycleType, string> = {
  daily: '每日',
  weekly: '每周',
  biweekly: '每两周',
  custom: '自定义天数',
};

export const OBSERVATION_CYCLE_DAYS: Record<ObservationCycleType, number> = {
  daily: 1,
  weekly: 7,
  biweekly: 14,
  custom: 7,
};

export const TNR_PLAN_STATUSES: readonly TnrPlanStatus[] = [
  'planned',
  'in_progress',
  'completed',
  'cancelled',
] as const;

export const TNR_PLAN_STATUS_LABELS: Record<TnrPlanStatus, string> = {
  planned: '计划中',
  in_progress: '执行中',
  completed: '已完成',
  cancelled: '已取消',
};

export const WEATHER_OPTIONS = [
  '晴',
  '多云',
  '阴',
  '小雨',
  '中雨',
  '大雨',
  '雷阵雨',
  '小雪',
  '中雪',
  '大雪',
  '雾',
  '霾',
] as const;

