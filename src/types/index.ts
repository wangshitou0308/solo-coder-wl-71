export type UserRole = 'admin' | 'volunteer' | 'project_manager' | 'hospital';

export interface User {
  id: string;
  name: string;
  role: UserRole;
  phone: string;
  email: string;
  avatar: string;
  is_active: boolean;
}

export interface Colony {
  id: string;
  name: string;
  location: string;
  address: string;
  lat: number;
  lng: number;
  manager_id: string;
  observation_cycle: string;
  description: string;
  cover_image: string;
  is_focus: boolean;
  created_at: string;
}

export type ColorPattern =
  | '橘猫'
  | '三花'
  | '狸花'
  | '奶牛'
  | '纯黑'
  | '纯白'
  | '玳瑁'
  | '蓝猫'
  | '银渐层'
  | '其他';

export type Gender = '公' | '母' | '未知';

export type AgeCategory = '幼猫(<6月)' | '亚成体(6-12月)' | '成体(1-7岁)' | '老年(>7岁)';

export type CatStatus = '健康' | '观察中' | '治疗中' | '失踪' | '已领养';

export interface Cat {
  id: string;
  colony_id: string;
  name: string;
  color_pattern: ColorPattern;
  gender: Gender;
  estimated_age_months: number;
  age_category: AgeCategory;
  is_neutered: boolean;
  is_ear_tipped: boolean;
  is_kitten: boolean;
  expected_neuter_age_weeks: number | null;
  identifying_features: string;
  photo_url: string;
  status: CatStatus;
  first_seen: string;
}

export type TnrStatus = '待诱捕' | '已诱捕' | '手术中' | '恢复中' | '已放归' | '取消';

export type SurgeryMethod = '母猫侧切' | '母猫正切' | '公猫常规' | '其他';

export type EarTipSide = '左耳' | '右耳' | null;

export interface TnrRecord {
  id: string;
  cat_id: string;
  colony_id: string;
  trapper_id: string;
  trap_cage_number: string;
  bait_type: string;
  trap_date: string;
  hospital_id: string | null;
  doctor_name: string | null;
  surgery_method: SurgeryMethod | null;
  surgery_date: string | null;
  has_ear_tip: boolean;
  ear_tip_side: EarTipSide;
  vaccines: string[];
  deworming: string | null;
  recovery_notes: string;
  recovery_days: number | null;
  release_date: string | null;
  releaser_id: string | null;
  release_notes: string;
  status: TnrStatus;
  tnr_plan_id?: string | null;
}

export type Severity = '轻微' | '中等' | '严重' | '危急';

export interface HealthRecord {
  id: string;
  cat_id: string;
  observer_id: string;
  record_date: string;
  body_condition_score: number;
  has_stomatitis: boolean;
  has_injury: boolean;
  injury_location: string | null;
  has_parasites: boolean;
  has_respiratory: boolean;
  has_diarrhea: boolean;
  other_symptoms: string;
  severity: Severity;
  is_resolved: boolean;
  treatment_plan: string;
  notes: string;
  source_observation_id?: string | null;
}

export type ObservationCycleType = 'daily' | 'weekly' | 'biweekly' | 'custom';

export interface ObservationPlan {
  id: string;
  colony_id: string;
  plan_name: string;
  cycle_type: ObservationCycleType;
  cycle_days: number;
  custom_days?: number | null;
  next_due_date: string;
  observer_id: string;
  backup_observer_id?: string | null;
  tasks: string;
  is_active: boolean;
  created_at: string;
}

export interface AbnormalCatNote {
  cat_id?: string | null;
  cat_name: string;
  description: string;
  photo_url?: string | null;
}

export interface ObservationRecord {
  id: string;
  colony_id: string;
  observer_id: string;
  observation_date: string;
  observation_plan_id?: string | null;
  weather: string;
  cat_count_seen: number;
  cat_count_expected?: number | null;
  abnormal_cats: AbnormalCatNote[];
  notes: string;
  photos: string[];
  created_at: string;
}

export interface Hospital {
  id: string;
  name: string;
  contact_person: string;
  phone: string;
  address: string;
  cooperation_scope: string;
  discount_rate: string;
  notes: string;
  is_active: boolean;
  daily_capacity?: number;
}

export type SupplyCategory = '诱捕笼' | '医疗物资' | '猫粮' | '其他';

export interface SupplyItem {
  id: string;
  name: string;
  category: SupplyCategory;
  model: string;
  total_quantity: number;
  available_quantity: number;
  location: string;
  notes: string;
}

export type LoanStatus = '借出中' | '已归还' | '逾期';

export interface SupplyLoan {
  id: string;
  supply_item_id: string;
  borrower_id: string;
  quantity: number;
  loan_date: string;
  expected_return_date: string;
  actual_return_date: string | null;
  purpose: string;
  status: LoanStatus;
}

export interface BcsLevel {
  score: number;
  label: string;
  color: string;
}

export type TaskType = 'release' | 'health' | 'observation' | 'supply' | 'custom';
export type TaskStatus = 'pending' | 'processing' | 'completed' | 'ignored';
export type TaskPriority = 'high' | 'medium' | 'low';

export interface Task {
  id: string;
  type: TaskType;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  assignee_id: string | null;
  creator_id: string;
  deadline: string | null;
  source_type: 'auto' | 'manual';
  related_record_type: 'cat' | 'colony' | 'tnr' | 'supply' | 'observation_plan' | null;
  related_record_id: string | null;
  processing_notes: string;
  created_at: string;
  updated_at: string;
  status_changed_at: string | null;
  custom_fields?: Record<string, string>;
}

export type TnrPlanStatus = 'planned' | 'in_progress' | 'completed' | 'cancelled';

export interface TnrPlanCageNeed {
  supply_item_id: string;
  quantity: number;
}

export interface TnrPlanTargetCat {
  cat_id: string;
  status: 'pending' | 'trapped' | 'surgery' | 'recovery' | 'released' | 'skipped';
  tnr_record_id?: string | null;
  notes?: string;
}

export interface ResourceConflict {
  type: 'cage' | 'hospital' | 'assignee';
  severity: 'warning' | 'error';
  message: string;
}

export interface TnrPlan {
  id: string;
  plan_name: string;
  colony_id: string;
  plan_date: string;
  trap_location: string;
  trapper_ids: string[];
  hospital_id: string | null;
  expected_surgery_date?: string | null;
  cage_needs: TnrPlanCageNeed[];
  target_cats: TnrPlanTargetCat[];
  status: TnrPlanStatus;
  cancel_reason?: string | null;
  cancelled_at?: string | null;
  notes: string;
  created_at: string;
  created_by: string;
}
