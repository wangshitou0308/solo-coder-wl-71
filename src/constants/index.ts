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
