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
} from '@/types';

type ColonyInput = Omit<Colony, 'id' | 'is_focus' | 'created_at'>;
type ColonyUpdate = Partial<Omit<Colony, 'id'>>;

type CatInput = Omit<Cat, 'id'>;
type CatUpdate = Partial<Omit<Cat, 'id'>>;

type TnrRecordInput = Omit<TnrRecord, 'id'>;
type TnrRecordUpdate = Partial<Omit<TnrRecord, 'id'>>;

type HealthRecordInput = Omit<HealthRecord, 'id' | 'is_resolved'>;
type HealthRecordUpdate = Partial<Omit<HealthRecord, 'id'>>;

type ObservationPlanInput = Omit<ObservationPlan, 'id'>;

type ObservationRecordInput = Omit<ObservationRecord, 'id'>;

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
  addObservationRecord: (record: ObservationRecordInput) => void;

  addHospital: (hospital: HospitalInput) => void;
  updateHospital: (id: string, updates: HospitalUpdate) => void;

  addSupplyItem: (item: SupplyItemInput) => void;
  updateSupplyItem: (id: string, updates: SupplyItemUpdate) => void;
  addSupplyLoan: (loan: SupplyLoanInput) => void;
  returnSupplyLoan: (id: string, returnDate: string) => void;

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
            { ...plan, id: generateId('plan') },
          ],
        })),

      addObservationRecord: (record) =>
        set((state) => ({
          observationRecords: [
            ...state.observationRecords,
            { ...record, id: generateId('obs') },
          ],
        })),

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

      toggleSidebar: () =>
        set((state) => ({ sidebarOpen: !state.sidebarOpen })),
    }),
    {
      name: 'tnr-management-store',
    }
  )
);
