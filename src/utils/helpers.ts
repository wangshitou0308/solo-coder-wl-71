import { format, parseISO, isBefore, isAfter, differenceInDays, differenceInMonths, differenceInYears } from 'date-fns';
import { BCS_LEVELS, TNR_STATUSES, CAT_STATUSES, LOAN_STATUSES, SEVERITY_LEVELS, USER_ROLE_LABELS } from '../constants';
import type { BcsLevel, Cat, HealthRecord, Colony, TnrStatus, CatStatus, LoanStatus, Severity, UserRole } from '../types';

export function generateId(prefix = 'id'): string {
  const random = Math.random().toString(36).substring(2, 10);
  const timestamp = Date.now().toString(36);
  return `${prefix}-${timestamp}-${random}`;
}

export function formatDate(date: string | Date | null | undefined): string {
  if (!date) return '-';
  try {
    const d = typeof date === 'string' ? parseISO(date) : date;
    return format(d, 'yyyy-MM-dd');
  } catch {
    return '-';
  }
}

export function formatDateTime(date: string | Date | null | undefined): string {
  if (!date) return '-';
  try {
    const d = typeof date === 'string' ? parseISO(date) : date;
    return format(d, 'yyyy-MM-dd HH:mm');
  } catch {
    return '-';
  }
}

export function formatRelative(date: string | Date | null | undefined): string {
  if (!date) return '-';
  try {
    const d = typeof date === 'string' ? parseISO(date) : date;
    const now = new Date();
    const diffDays = differenceInDays(now, d);
    if (diffDays === 0) return '今天';
    if (diffDays === 1) return '昨天';
    if (diffDays < 7) return `${diffDays}天前`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)}周前`;
    const diffMonths = differenceInMonths(now, d);
    if (diffMonths < 12) return `${diffMonths}个月前`;
    const diffYears = differenceInYears(now, d);
    return `${diffYears}年前`;
  } catch {
    return '-';
  }
}

export function calculateAge(months: number | null | undefined): string {
  if (!months || months <= 0) return '未知';
  if (months < 12) {
    if (months < 6) {
      const weeks = Math.round(months * 4.3);
      return `${weeks}周龄（幼猫）`;
    }
    return `${months}月龄`;
  }
  const years = Math.floor(months / 12);
  const remainMonths = months % 12;
  if (remainMonths === 0) {
    return `${years}岁`;
  }
  return `${years}岁${remainMonths}个月`;
}

export function monthsToAgeCategory(months: number): Cat['age_category'] {
  if (months < 6) return '幼猫(<6月)';
  if (months < 12) return '亚成体(6-12月)';
  if (months < 84) return '成体(1-7岁)';
  return '老年(>7岁)';
}

export function getBcsLevel(score: number): BcsLevel {
  const clamped = Math.max(1, Math.min(9, Math.round(score)));
  return BCS_LEVELS[clamped - 1] || BCS_LEVELS[4];
}

export function getStatusColor(status: TnrStatus | CatStatus | LoanStatus | Severity | UserRole | string): string {
  const colorMap: Record<string, string> = {
    '待诱捕': 'bg-slate-100 text-slate-700 border-slate-200',
    '已诱捕': 'bg-blue-100 text-blue-700 border-blue-200',
    '手术中': 'bg-purple-100 text-purple-700 border-purple-200',
    '恢复中': 'bg-amber-100 text-amber-700 border-amber-200',
    '已放归': 'bg-green-100 text-green-700 border-green-200',
    '取消': 'bg-gray-100 text-gray-500 border-gray-200',
    '健康': 'bg-green-100 text-green-700 border-green-200',
    '观察中': 'bg-blue-100 text-blue-700 border-blue-200',
    '治疗中': 'bg-amber-100 text-amber-700 border-amber-200',
    '失踪': 'bg-red-100 text-red-700 border-red-200',
    '已领养': 'bg-purple-100 text-purple-700 border-purple-200',
    '借出中': 'bg-blue-100 text-blue-700 border-blue-200',
    '已归还': 'bg-green-100 text-green-700 border-green-200',
    '逾期': 'bg-red-100 text-red-700 border-red-200',
    '轻微': 'bg-green-100 text-green-700 border-green-200',
    '中等': 'bg-amber-100 text-amber-700 border-amber-200',
    '严重': 'bg-orange-100 text-orange-700 border-orange-200',
    '危急': 'bg-red-100 text-red-700 border-red-200',
    'admin': 'bg-red-100 text-red-700 border-red-200',
    'volunteer': 'bg-blue-100 text-blue-700 border-blue-200',
    'project_manager': 'bg-purple-100 text-purple-700 border-purple-200',
    'hospital': 'bg-teal-100 text-teal-700 border-teal-200',
  };
  return colorMap[status] || 'bg-gray-100 text-gray-700 border-gray-200';
}

export function getStatusBgColor(status: TnrStatus | CatStatus | LoanStatus | Severity | string): string {
  const colorMap: Record<string, string> = {
    '待诱捕': '#64748b',
    '已诱捕': '#3b82f6',
    '手术中': '#8b5cf6',
    '恢复中': '#f59e0b',
    '已放归': '#22c55e',
    '取消': '#9ca3af',
    '健康': '#22c55e',
    '观察中': '#3b82f6',
    '治疗中': '#f59e0b',
    '失踪': '#ef4444',
    '已领养': '#8b5cf6',
    '借出中': '#3b82f6',
    '已归还': '#22c55e',
    '逾期': '#ef4444',
    '轻微': '#22c55e',
    '中等': '#f59e0b',
    '严重': '#f97316',
    '危急': '#ef4444',
  };
  return colorMap[status] || '#9ca3af';
}

export function isHealthAbnormal(record: HealthRecord): boolean {
  if (record.body_condition_score <= 2 || record.body_condition_score >= 8) return true;
  if (record.severity === '危急') return true;
  if (record.severity === '严重' && !record.is_resolved) return true;
  if (record.has_stomatitis && !record.is_resolved) return true;
  if (record.has_injury && !record.is_resolved && record.severity === '严重') return true;
  if (record.has_respiratory && !record.is_resolved) return true;
  return false;
}

export function isFocusColony(
  colonyId: string,
  cats: Cat[],
  healthRecords: HealthRecord[]
): { is_focus: boolean; reasons: string[] } {
  const reasons: string[] = [];
  const colonyCats = cats.filter(c => c.colony_id === colonyId);
  if (colonyCats.length === 0) return { is_focus: false, reasons };

  const total = colonyCats.length;
  const neutered = colonyCats.filter(c => c.is_neutered).length;
  const rate = total > 0 ? (neutered / total) * 100 : 0;

  if (rate < 50) {
    reasons.push(`绝育率仅${rate.toFixed(0)}%，低于50%警戒线`);
  }

  const colonyHealthRecords = healthRecords.filter(h =>
    colonyCats.some(c => c.id === h.cat_id)
  );
  const abnormalRecords = colonyHealthRecords.filter(h => isHealthAbnormal(h) && !h.is_resolved);
  if (abnormalRecords.length > 3) {
    reasons.push(`异常健康记录${abnormalRecords.length}条，超过3条`);
  }

  const kittenCount = colonyCats.filter(c => c.is_kitten).length;
  if (kittenCount > 5) {
    reasons.push(`幼猫数量${kittenCount}只，超过5只`);
  }

  return {
    is_focus: reasons.length > 0,
    reasons,
  };
}

export function calculateSterilizationRate(cats: Cat[]): number {
  if (cats.length === 0) return 0;
  const adultCats = cats.filter(c => !c.is_kitten);
  if (adultCats.length === 0) return 0;
  const neutered = adultCats.filter(c => c.is_neutered).length;
  return (neutered / adultCats.length) * 100;
}

export function calculateOverallSterilizationRate(cats: Cat[]): number {
  if (cats.length === 0) return 0;
  const neutered = cats.filter(c => c.is_neutered).length;
  return (neutered / cats.length) * 100;
}

export function isLoanOverdue(expectedReturnDate: string | null, actualReturnDate: string | null): boolean {
  if (actualReturnDate) return false;
  if (!expectedReturnDate) return false;
  try {
    return isBefore(parseISO(expectedReturnDate), new Date());
  } catch {
    return false;
  }
}

export function isObservationDue(nextDueDate: string | null): boolean {
  if (!nextDueDate) return false;
  try {
    return !isAfter(parseISO(nextDueDate), new Date());
  } catch {
    return false;
  }
}

export function isKittenNeuterReady(weeks: number | null, isNeutered: boolean): boolean {
  if (isNeutered) return false;
  if (!weeks) return false;
  return weeks >= 12;
}

export function getUserRoleLabel(role: UserRole): string {
  return USER_ROLE_LABELS[role] || role;
}

export function getColonyStats(colonyId: string, cats: Cat[], healthRecords: HealthRecord[]) {
  const colonyCats = cats.filter(c => c.colony_id === colonyId);
  const totalCats = colonyCats.length;
  const neuteredCount = colonyCats.filter(c => c.is_neutered).length;
  const kittenCount = colonyCats.filter(c => c.is_kitten).length;
  const sterilizationRate = calculateSterilizationRate(colonyCats);

  const catIds = colonyCats.map(c => c.id);
  const colonyHealth = healthRecords.filter(h => catIds.includes(h.cat_id));
  const abnormalCount = colonyHealth.filter(h => isHealthAbnormal(h) && !h.is_resolved).length;

  return {
    totalCats,
    neuteredCount,
    kittenCount,
    sterilizationRate,
    abnormalCount,
  };
}

export function getCatTnrStatus(catId: string, tnrRecords: { cat_id: string; status: TnrStatus }[]): TnrStatus | null {
  const records = tnrRecords.filter(r => r.cat_id === catId);
  if (records.length === 0) return null;
  return records[records.length - 1].status;
}

export function filterByStatus<T extends { status: string }>(items: T[], status: string | 'all'): T[] {
  if (status === 'all') return items;
  return items.filter(item => item.status === status);
}

export function sortByDate<T>(items: T[], dateKey: keyof T, order: 'asc' | 'desc' = 'desc'): T[] {
  return [...items].sort((a, b) => {
    const dateA = new Date(String(a[dateKey])).getTime();
    const dateB = new Date(String(b[dateKey])).getTime();
    return order === 'desc' ? dateB - dateA : dateA - dateB;
  });
}

export function getSeverityRank(severity: Severity): number {
  return SEVERITY_LEVELS.indexOf(severity);
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function round(value: number, decimals: number = 2): number {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

export function getDaysUntil(dateStr: string | null): number {
  if (!dateStr) return 0;
  try {
    return differenceInDays(parseISO(dateStr), new Date());
  } catch {
    return 0;
  }
}

export function getDaysSince(dateStr: string | null): number {
  if (!dateStr) return 0;
  try {
    return differenceInDays(new Date(), parseISO(dateStr));
  } catch {
    return 0;
  }
}

export {
  TNR_STATUSES,
  CAT_STATUSES,
  LOAN_STATUSES,
  SEVERITY_LEVELS,
};
