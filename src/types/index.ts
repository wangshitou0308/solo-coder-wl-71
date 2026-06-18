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
}

export interface ObservationPlan {
  id: string;
  colony_id: string;
  plan_name: string;
  cycle_days: number;
  next_due_date: string;
  observer_id: string;
  tasks: string;
  is_active: boolean;
}

export interface ObservationRecord {
  id: string;
  colony_id: string;
  observer_id: string;
  observation_date: string;
  cat_count_seen: number;
  weather: string;
  notes: string;
  photos: string[];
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
