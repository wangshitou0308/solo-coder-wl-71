import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  users as mockUsers,
  colonies as mockColonies,
  cats as mockCats,
  tnrRecords as mockTnrRecords,
  healthRecords as mockHealthRecords,
  observationPlans as mockObservationPlans,
  observationRecords as mockObservationRecords,
  hospitals as mockHospitals,
  supplyItems as mockSupplyItems,
  supplyLoans as mockSupplyLoans,
  tasks as mockTasks,
  tnrPlans as mockTnrPlans,
} from '@/data/mockData';
import { generateId } from '@/utils/helpers';
import type {
  User,
  Colony,
  Cat,
  TnrRecord,
  HealthRecord,
  ObservationPlan,
  ObservationRecord,
  Hospital,
  SupplyItem,
  SupplyLoan,
  TnrStatus,
  Task,
  TaskStatus,
  TaskPriority,
  TaskType,
  TnrPlan,
  TnrPlanStatus,
  TnrPlanTargetCat,
} from '@/types';

type ColonyInput = Omit<Colony, 'id' | 'is_focus' | 'created_at'>;
type ColonyUpdate = Partial<Omit<Colony, 'id'>>;

type CatInput = Omit<Cat, 'id'>;
type CatUpdate = Partial<Omit<Cat, 'id'>>;

type TnrRecordInput = Omit<TnrRecord, 'id'>;
type TnrRecordUpdate = Partial<Omit<TnrRecord, 'id'>>;

type HealthRecordInput = Omit<HealthRecord, 'id' | 'is_resolved'>;
type HealthRecordUpdate = Partial<Omit<HealthRecord, 'id'>>;

type TaskInput = Omit<Task, 'id' | 'created_at' | 'updated_at' | 'status_changed_at'>;
type TaskUpdate = Partial<Omit<Task, 'id' | 'created_at'>>;
type ObservationPlanInput = Omit<ObservationPlan, 'id' | 'created_at'>;
type ObservationPlanUpdate = Partial<Omit<ObservationPlan, 'id'>>;
type ObservationRecordInput = Omit<ObservationRecord, 'id' | 'created_at'>;
type TnrPlanInput = Omit<TnrPlan, 'id' | 'created_at'>;
type TnrPlanUpdate = Partial<Omit<TnrPlan, 'id'>>;

type HospitalInput = Omit<Hospital, 'id'>;
type HospitalUpdate = Partial<Omit<Hospital, 'id'>>;

type SupplyItemInput = Omit<SupplyItem, 'id'>;
type SupplyItemUpdate = Partial<Omit<SupplyItem, 'id'>>;

type SupplyLoanInput = Omit<SupplyLoan, 'id' | 'actual_return_date' | 'status'>;

export interface AppStoreState {
  users: User[];
  colonies: Colony[];
  cats: Cat[];
  tnrRecords: TnrRecord[];
  healthRecords: HealthRecord[];
  observationPlans: ObservationPlan[];
  observationRecords: ObservationRecord[];
  hospitals: Hospital[];
  supplyItems: SupplyItem[];
  supplyLoans: SupplyLoan[];
  tasks: Task[];
  tnrPlans: TnrPlan[];
  currentUserId: string | null;
  sidebarOpen: boolean;
}

export interface AppStoreActions {
  setCurrentUser: (userId: string | null) => void;

  addColony: (colony: ColonyInput) => void;
  updateColony: (id: string, updates: ColonyUpdate) => void;
  deleteColony: (id: string) => void;
  toggleColonyFocus: (id: string) => void;

  addCat: (cat: CatInput) => void;
  updateCat: (id: string, updates: CatUpdate) => void;
  deleteCat: (id: string) => void;

  addTnrRecord: (record: TnrRecordInput) => void;
  updateTnrRecord: (id: string, updates: TnrRecordUpdate) => void;
  updateTnrStatus: (id: string, status: TnrStatus) => void;

  addHealthRecord: (record: HealthRecordInput) => void;
  updateHealthRecord: (id: string, updates: HealthRecordUpdate) => void;
  resolveHealthRecord: (id: string) => void;

  addObservationPlan: (plan: ObservationPlanInput) => void;
  updateObservationPlan: (id: string, updates: ObservationPlanUpdate) => void;
  deleteObservationPlan: (id: string) => void;
  toggleObservationPlan: (id: string) => void;
  addObservationRecord: (record: ObservationRecordInput) => void;
  executeObservationPlan: (planId: string, record: ObservationRecordInput) => void;

  addHospital: (hospital: HospitalInput) => void;
  updateHospital: (id: string, updates: HospitalUpdate) => void;

  addSupplyItem: (item: SupplyItemInput) => void;
  updateSupplyItem: (id: string, updates: SupplyItemUpdate) => void;
  addSupplyLoan: (loan: SupplyLoanInput) => void;
  returnSupplyLoan: (id: string, returnDate: string) => void;

  addTask: (task: TaskInput) => void;
  updateTask: (id: string, updates: TaskUpdate) => void;
  updateTaskStatus: (id: string, status: TaskStatus) => void;
  deleteTask: (id: string) => void;
  generateAutoTasks: () => void;

  addTnrPlan: (plan: TnrPlanInput) => void;
  updateTnrPlan: (id: string, updates: TnrPlanUpdate) => void;
  updateTnrPlanStatus: (id: string, status: TnrPlanStatus, cancelReason?: string) => void;
  updateTnrPlanTargetCat: (planId: string, catId: string, updates: Partial<TnrPlanTargetCat>) => void;
  deleteTnrPlan: (id: string) => void;

  toggleSidebar: () => void;
}

export type AppStore = AppStoreState & AppStoreActions;

export const useAppStore = create<AppStore>()(
  persist(
    (set) => ({
      users: mockUsers,
      colonies: mockColonies,
      cats: mockCats,
      tnrRecords: mockTnrRecords,
      healthRecords: mockHealthRecords,
      observationPlans: mockObservationPlans,
      observationRecords: mockObservationRecords,
      hospitals: mockHospitals,
      supplyItems: mockSupplyItems,
      supplyLoans: mockSupplyLoans,
      tasks: mockTasks,
      tnrPlans: mockTnrPlans,
      currentUserId: null,
      sidebarOpen: true,

      setCurrentUser: (userId) => set({ currentUserId: userId }),

      addColony: (colony) =>
        set((state) => ({
          colonies: [
            ...state.colonies,
            {
              ...colony,
              id: generateId('colony'),
              is_focus: false,
              created_at: new Date().toISOString(),
            },
          ],
        })),

      updateColony: (id, updates) =>
        set((state) => ({
          colonies: state.colonies.map((c) =>
            c.id === id ? { ...c, ...updates } : c
          ),
        })),

      deleteColony: (id) =>
        set((state) => ({
          colonies: state.colonies.filter((c) => c.id !== id),
          cats: state.cats.filter((c) => c.colony_id !== id),
          tnrRecords: state.tnrRecords.filter((r) => r.colony_id !== id),
          observationPlans: state.observationPlans.filter(
            (p) => p.colony_id !== id
          ),
          observationRecords: state.observationRecords.filter(
            (r) => r.colony_id !== id
          ),
        })),

      toggleColonyFocus: (id) =>
        set((state) => ({
          colonies: state.colonies.map((c) =>
            c.id === id ? { ...c, is_focus: !c.is_focus } : c
          ),
        })),

      addCat: (cat) =>
        set((state) => ({
          cats: [...state.cats, { ...cat, id: generateId('cat') }],
        })),

      updateCat: (id, updates) =>
        set((state) => ({
          cats: state.cats.map((c) => (c.id === id ? { ...c, ...updates } : c)),
        })),

      deleteCat: (id) =>
        set((state) => ({
          cats: state.cats.filter((c) => c.id !== id),
          tnrRecords: state.tnrRecords.filter((r) => r.cat_id !== id),
          healthRecords: state.healthRecords.filter((r) => r.cat_id !== id),
        })),

      addTnrRecord: (record) =>
        set((state) => {
          const newRecord: TnrRecord = {
            ...record,
            id: generateId('tnr'),
          };
          const newCats = state.cats.map((c) => {
            if (c.id !== record.cat_id) return c;
            if (record.status === '已放归') {
              return {
                ...c,
                is_neutered: true,
                is_ear_tipped: record.has_ear_tip || c.is_ear_tipped,
              };
            }
            if (record.status === '手术中' || record.status === '恢复中') {
              return {
                ...c,
                is_ear_tipped: record.has_ear_tip || c.is_ear_tipped,
              };
            }
            return c;
          });
          return {
            tnrRecords: [...state.tnrRecords, newRecord],
            cats: newCats,
          };
        }),

      updateTnrRecord: (id, updates) =>
        set((state) => {
          const record = state.tnrRecords.find((r) => r.id === id);
          if (!record) return state;

          const updatedRecord = { ...record, ...updates };
          let newCats = state.cats;

          if (updates.status || updates.has_ear_tip !== undefined) {
            const finalStatus = updatedRecord.status;
            newCats = state.cats.map((c) => {
              if (c.id !== record.cat_id) return c;
              if (finalStatus === '已放归') {
                return {
                  ...c,
                  is_neutered: true,
                  is_ear_tipped: updatedRecord.has_ear_tip || c.is_ear_tipped,
                };
              }
              if (finalStatus === '手术中' || finalStatus === '恢复中') {
                return {
                  ...c,
                  is_ear_tipped: updatedRecord.has_ear_tip || c.is_ear_tipped,
                };
              }
              return c;
            });
          }

          return {
            tnrRecords: state.tnrRecords.map((r) =>
              r.id === id ? updatedRecord : r
            ),
            cats: newCats,
          };
        }),

      updateTnrStatus: (id, status) =>
        set((state) => {
          const record = state.tnrRecords.find((r) => r.id === id);
          if (!record) return state;

          const updatedRecord = { ...record, status };
          const newCats = state.cats.map((c) => {
            if (c.id !== record.cat_id) return c;
            if (status === '已放归') {
              return {
                ...c,
                is_neutered: true,
                is_ear_tipped: record.has_ear_tip || c.is_ear_tipped,
              };
            }
            if (status === '手术中' || status === '恢复中') {
              return {
                ...c,
                is_ear_tipped: record.has_ear_tip || c.is_ear_tipped,
              };
            }
            return c;
          });

          return {
            tnrRecords: state.tnrRecords.map((r) =>
              r.id === id ? updatedRecord : r
            ),
            cats: newCats,
          };
        }),

      addHealthRecord: (record) =>
        set((state) => ({
          healthRecords: [
            ...state.healthRecords,
            { ...record, id: generateId('health'), is_resolved: false },
          ],
        })),

      updateHealthRecord: (id, updates) =>
        set((state) => ({
          healthRecords: state.healthRecords.map((r) =>
            r.id === id ? { ...r, ...updates } : r
          ),
        })),

      resolveHealthRecord: (id) =>
        set((state) => ({
          healthRecords: state.healthRecords.map((r) =>
            r.id === id ? { ...r, is_resolved: true } : r
          ),
        })),

      addObservationPlan: (plan) =>
        set((state) => ({
          observationPlans: [
            ...state.observationPlans,
            { ...plan, id: generateId('plan'), created_at: new Date().toISOString() },
          ],
        })),

      updateObservationPlan: (id, updates) =>
        set((state) => ({
          observationPlans: state.observationPlans.map((p) =>
            p.id === id ? { ...p, ...updates } : p
          ),
        })),

      deleteObservationPlan: (id) =>
        set((state) => ({
          observationPlans: state.observationPlans.filter((p) => p.id !== id),
        })),

      toggleObservationPlan: (id) =>
        set((state) => ({
          observationPlans: state.observationPlans.map((p) =>
            p.id === id ? { ...p, is_active: !p.is_active } : p
          ),
        })),

      addObservationRecord: (record) =>
        set((state) => ({
          observationRecords: [
            ...state.observationRecords,
            { ...record, id: generateId('obs'), created_at: new Date().toISOString() },
          ],
        })),

      executeObservationPlan: (planId, record) =>
        set((state) => {
          const plan = state.observationPlans.find((p) => p.id === planId);
          const newRecord: ObservationRecord = {
            ...record,
            id: generateId('obs'),
            created_at: new Date().toISOString(),
          };
          let newPlans = state.observationPlans;
          if (plan) {
            const now = new Date();
            const nextDue = new Date(now);
            nextDue.setDate(nextDue.getDate() + plan.cycle_days);
            newPlans = state.observationPlans.map((p) =>
              p.id === planId
                ? { ...p, next_due_date: nextDue.toISOString().split('T')[0] }
                : p
            );
          }
          return {
            observationRecords: [...state.observationRecords, newRecord],
            observationPlans: newPlans,
          };
        }),

      addHospital: (hospital) =>
        set((state) => ({
          hospitals: [
            ...state.hospitals,
            { ...hospital, id: generateId('hosp') },
          ],
        })),

      updateHospital: (id, updates) =>
        set((state) => ({
          hospitals: state.hospitals.map((h) =>
            h.id === id ? { ...h, ...updates } : h
          ),
        })),

      addSupplyItem: (item) =>
        set((state) => ({
          supplyItems: [
            ...state.supplyItems,
            { ...item, id: generateId('supply') },
          ],
        })),

      updateSupplyItem: (id, updates) =>
        set((state) => ({
          supplyItems: state.supplyItems.map((s) =>
            s.id === id ? { ...s, ...updates } : s
          ),
        })),

      addSupplyLoan: (loan) =>
        set((state) => {
          const newLoan: SupplyLoan = {
            ...loan,
            id: generateId('loan'),
            actual_return_date: null,
            status: '借出中',
          };
          const newSupplyItems = state.supplyItems.map((s) => {
            if (s.id !== loan.supply_item_id) return s;
            const newAvailable = Math.max(0, s.available_quantity - loan.quantity);
            return { ...s, available_quantity: newAvailable };
          });
          return {
            supplyLoans: [...state.supplyLoans, newLoan],
            supplyItems: newSupplyItems,
          };
        }),

      returnSupplyLoan: (id, returnDate) =>
        set((state) => {
          const loan = state.supplyLoans.find((l) => l.id === id);
          if (!loan) return state;

          const newSupplyItems = state.supplyItems.map((s) => {
            if (s.id !== loan.supply_item_id) return s;
            const newAvailable = Math.min(
              s.total_quantity,
              s.available_quantity + loan.quantity
            );
            return { ...s, available_quantity: newAvailable };
          });

          return {
            supplyLoans: state.supplyLoans.map((l) =>
              l.id === id
                ? { ...l, actual_return_date: returnDate, status: '已归还' }
                : l
            ),
            supplyItems: newSupplyItems,
          };
        }),

      addTask: (task) =>
        set((state) => {
          const now = new Date().toISOString();
          const newTask: Task = {
            ...task,
            id: generateId('task'),
            created_at: now,
            updated_at: now,
            status_changed_at: null,
          };
          return { tasks: [...state.tasks, newTask] };
        }),

      updateTask: (id, updates) =>
        set((state) => {
          const now = new Date().toISOString();
          return {
            tasks: state.tasks.map((t) => {
              if (t.id !== id) return t;
              const hasStatusChange = updates.status !== undefined && updates.status !== t.status;
              return {
                ...t,
                ...updates,
                updated_at: now,
                status_changed_at: hasStatusChange ? now : t.status_changed_at,
              };
            }),
          };
        }),

      updateTaskStatus: (id, status) =>
        set((state) => {
          const now = new Date().toISOString();
          return {
            tasks: state.tasks.map((t) =>
              t.id === id
                ? { ...t, status, updated_at: now, status_changed_at: now }
                : t
            ),
          };
        }),

      deleteTask: (id) =>
        set((state) => ({
          tasks: state.tasks.filter((t) => t.id !== id),
        })),

      generateAutoTasks: () =>
        set((state) => {
          const newTasks: Task[] = [];
          const now = new Date().toISOString();
          const today = new Date();
          today.setHours(0, 0, 0, 0);

          const hasTask = (type: TaskType, relatedRecordId: string | null): boolean => {
            return state.tasks.some(
              (t) =>
                t.type === type &&
                t.related_record_id === relatedRecordId &&
                (t.status === 'pending' || t.status === 'processing')
            );
          };

          const getDefaultCreator = (): string => 'user-001';

          state.tnrRecords.forEach((record) => {
            if (record.status === '恢复中') {
              const cat = state.cats.find((c) => c.id === record.cat_id);
              const catName = cat?.name || '猫';
              if (!hasTask('release', record.id)) {
                const deadline = record.recovery_days
                  ? new Date(record.surgery_date || record.trap_date)
                  : null;
                if (deadline) {
                  deadline.setDate(deadline.getDate() + (record.recovery_days || 5));
                }
                newTasks.push({
                  id: generateId('task'),
                  type: 'release',
                  title: `${catName}术后放归`,
                  description: `${catName}绝育术后恢复完成，请检查状态并安排放归。`,
                  status: 'pending',
                  priority: 'high',
                  assignee_id: record.releaser_id || null,
                  creator_id: getDefaultCreator(),
                  deadline: deadline ? deadline.toISOString().split('T')[0] : null,
                  source_type: 'auto',
                  related_record_type: 'tnr',
                  related_record_id: record.id,
                  processing_notes: '',
                  created_at: now,
                  updated_at: now,
                  status_changed_at: null,
                });
              }
            }
          });

          state.healthRecords.forEach((record) => {
            if (!record.is_resolved) {
              const cat = state.cats.find((c) => c.id === record.cat_id);
              const catName = cat?.name || '猫';
              if (!hasTask('health', record.cat_id)) {
                let priority: TaskPriority = 'medium';
                if (record.severity === '严重' || record.severity === '危急') priority = 'high';
                if (record.severity === '轻微') priority = 'low';
                newTasks.push({
                  id: generateId('task'),
                  type: 'health',
                  title: `${catName}健康问题跟进`,
                  description: `${catName}有未解决的健康问题：${record.other_symptoms || record.treatment_plan || '需要跟进'}。请按治疗计划执行。`,
                  status: 'pending',
                  priority,
                  assignee_id: record.observer_id || null,
                  creator_id: getDefaultCreator(),
                  deadline: null,
                  source_type: 'auto',
                  related_record_type: 'cat',
                  related_record_id: record.cat_id,
                  processing_notes: '',
                  created_at: now,
                  updated_at: now,
                  status_changed_at: null,
                });
              }
            }
          });

          state.observationPlans.forEach((plan) => {
            if (!plan.is_active) return;
            const dueDate = new Date(plan.next_due_date);
            dueDate.setHours(0, 0, 0, 0);
            const diffDays = Math.ceil((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
            if (diffDays <= 2) {
              if (!hasTask('observation', plan.id)) {
                const colony = state.colonies.find((c) => c.id === plan.colony_id);
                const colonyName = colony?.name || '群落';
                let priority: TaskPriority = 'medium';
                if (diffDays <= 0) priority = 'high';
                if (diffDays === 2) priority = 'low';
                const prefix = diffDays < 0 ? `已逾期${Math.abs(diffDays)}天` : diffDays === 0 ? '今日' : `${diffDays}天后`;
                newTasks.push({
                  id: generateId('task'),
                  type: 'observation',
                  title: `${colonyName}-${plan.plan_name}`,
                  description: `${prefix}到期，请按计划前往观察。任务：${plan.tasks}`,
                  status: 'pending',
                  priority,
                  assignee_id: plan.observer_id,
                  creator_id: getDefaultCreator(),
                  deadline: plan.next_due_date,
                  source_type: 'auto',
                  related_record_type: 'observation_plan',
                  related_record_id: plan.id,
                  processing_notes: '',
                  created_at: now,
                  updated_at: now,
                  status_changed_at: null,
                });
              }
            }
          });

          state.supplyLoans.forEach((loan) => {
            if (loan.status === '逾期' || (loan.status === '借出中' && !loan.actual_return_date)) {
              const expectedReturn = new Date(loan.expected_return_date);
              expectedReturn.setHours(0, 0, 0, 0);
              const diffDays = Math.ceil((expectedReturn.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
              if (diffDays <= 1) {
                if (!hasTask('supply', loan.id)) {
                  const item = state.supplyItems.find((s) => s.id === loan.supply_item_id);
                  const itemName = item?.name || '物资';
                  const borrower = state.users.find((u) => u.id === loan.borrower_id);
                  const borrowerName = borrower?.name || '借用人';
                  let priority: TaskPriority = 'medium';
                  if (diffDays < 0) priority = 'high';
                  if (diffDays === 1) priority = 'low';
                  const prefix = diffDays < 0 ? `已逾期${Math.abs(diffDays)}天` : diffDays === 0 ? '今日到期' : '明日到期';
                  newTasks.push({
                    id: generateId('task'),
                    type: 'supply',
                    title: `${itemName}归还提醒`,
                    description: `${borrowerName}借用的${itemName}${prefix}，请催促归还并确认物资状态。数量：${loan.quantity}，用途：${loan.purpose}`,
                    status: 'pending',
                    priority,
                    assignee_id: null,
                    creator_id: getDefaultCreator(),
                    deadline: loan.expected_return_date,
                    source_type: 'auto',
                    related_record_type: 'supply',
                    related_record_id: loan.id,
                    processing_notes: '',
                    created_at: now,
                    updated_at: now,
                    status_changed_at: null,
                  });
                }
              }
            }
          });

          return { tasks: [...state.tasks, ...newTasks] };
        }),

      addTnrPlan: (plan) =>
        set((state) => {
          const newPlan: TnrPlan = {
            ...plan,
            id: generateId('tnr-plan'),
            created_at: new Date().toISOString(),
          };
          return { tnrPlans: [...state.tnrPlans, newPlan] };
        }),

      updateTnrPlan: (id, updates) =>
        set((state) => ({
          tnrPlans: state.tnrPlans.map((p) =>
            p.id === id ? { ...p, ...updates } : p
          ),
        })),

      updateTnrPlanStatus: (id, status, cancelReason) =>
        set((state) => ({
          tnrPlans: state.tnrPlans.map((p) => {
            if (p.id !== id) return p;
            const updates: Partial<TnrPlan> = { status };
            if (status === 'cancelled') {
              updates.cancel_reason = cancelReason || null;
              updates.cancelled_at = new Date().toISOString();
            } else {
              updates.cancel_reason = null;
              updates.cancelled_at = null;
            }
            return { ...p, ...updates };
          }),
        })),

      updateTnrPlanTargetCat: (planId, catId, updates) =>
        set((state) => ({
          tnrPlans: state.tnrPlans.map((p) => {
            if (p.id !== planId) return p;
            return {
              ...p,
              target_cats: p.target_cats.map((tc) =>
                tc.cat_id === catId ? { ...tc, ...updates } : tc
              ),
            };
          }),
        })),

      deleteTnrPlan: (id) =>
        set((state) => ({
          tnrPlans: state.tnrPlans.filter((p) => p.id !== id),
        })),

      toggleSidebar: () =>
        set((state) => ({ sidebarOpen: !state.sidebarOpen })),
    }),
    {
      name: 'tnr-management-store',
    }
  )
);
