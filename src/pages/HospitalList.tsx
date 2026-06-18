import { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Building2,
  Phone,
  MapPin,
  Scissors,
  Percent,
  Edit3,
  Eye,
  X,
  Save,
  AlertCircle,
  CheckCircle2,
  Filter,
  History,
} from 'lucide-react';
import { useAppStore } from '@/store';
import { formatDate, round } from '@/utils/helpers';
import { cn } from '@/lib/utils';
import { Modal } from '@/components/ui/Modal';
import { StatCard } from '@/components/ui/StatCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { DataTable } from '@/components/ui/DataTable';
import type { Hospital, TnrRecord, Cat } from '@/types';
import { startOfMonth, endOfMonth, isWithinInterval, parseISO } from 'date-fns';

interface HospitalTnrRow extends TnrRecord {
  cat: Cat | undefined;
}

interface FormData {
  name: string;
  contact_person: string;
  phone: string;
  address: string;
  cooperation_scope: string;
  discount_rate: string;
  notes: string;
  is_active: boolean;
}

const DEFAULT_FORM: FormData = {
  name: '',
  contact_person: '',
  phone: '',
  address: '',
  cooperation_scope: '',
  discount_rate: '',
  notes: '',
  is_active: true,
};

export default function HospitalList() {
  const { hospitals, tnrRecords, cats, addHospital, updateHospital } = useAppStore();

  const [searchText, setSearchText] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingHospital, setEditingHospital] = useState<Hospital | null>(null);
  const [formData, setFormData] = useState<FormData>(DEFAULT_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [detailHospital, setDetailHospital] = useState<Hospital | null>(null);

  const today = new Date();
  const thisMonthStart = startOfMonth(today);
  const thisMonthEnd = endOfMonth(today);

  const stats = useMemo(() => {
    const total = hospitals.length;
    const active = hospitals.filter((h) => h.is_active).length;

    const thisMonthSurgeries = tnrRecords.filter((r) => {
      if (!r.surgery_date) return false;
      const d = parseISO(r.surgery_date);
      return isWithinInterval(d, { start: thisMonthStart, end: thisMonthEnd });
    }).length;

    const discountRates = hospitals
      .filter((h) => h.is_active && h.discount_rate)
      .map((h) => {
        const match = h.discount_rate.match(/([\d.]+)/);
        if (match) {
          const val = parseFloat(match[1]);
          return val > 10 ? 10 - val / 10 : val;
        }
        return 0;
      });

    const avgDiscount =
      discountRates.length > 0
        ? round(
            discountRates.reduce((a, b) => a + b, 0) / discountRates.length,
            1
          )
        : 0;

    return { total, active, thisMonthSurgeries, avgDiscount };
  }, [hospitals, tnrRecords, thisMonthStart, thisMonthEnd]);

  const filteredHospitals = useMemo(() => {
    return hospitals.filter((h) => {
      if (searchText) {
        const searchLower = searchText.toLowerCase();
        const matchName = h.name.toLowerCase().includes(searchLower);
        const matchContact = h.contact_person.toLowerCase().includes(searchLower);
        const matchPhone = h.phone.includes(searchText);
        const matchAddress = h.address.toLowerCase().includes(searchLower);
        if (!matchName && !matchContact && !matchPhone && !matchAddress) {
          return false;
        }
      }
      if (activeFilter === 'active' && !h.is_active) return false;
      if (activeFilter === 'inactive' && h.is_active) return false;
      return true;
    });
  }, [hospitals, searchText, activeFilter]);

  const getHospitalTnrCount = (hospitalId: string) => {
    return tnrRecords.filter((r) => r.hospital_id === hospitalId).length;
  };

  const getHospitalTnrRecords = (hospitalId: string): HospitalTnrRow[] => {
    return tnrRecords
      .filter((r) => r.hospital_id === hospitalId)
      .map((r) => {
        const cat = cats.find((c) => c.id === r.cat_id);
        return { ...r, cat };
      });
  };

  const openAddModal = () => {
    setEditingHospital(null);
    setFormData(DEFAULT_FORM);
    setErrors({});
    setModalOpen(true);
  };

  const openEditModal = (hospital: Hospital) => {
    setEditingHospital(hospital);
    setFormData({
      name: hospital.name,
      contact_person: hospital.contact_person,
      phone: hospital.phone,
      address: hospital.address,
      cooperation_scope: hospital.cooperation_scope,
      discount_rate: hospital.discount_rate,
      notes: hospital.notes,
      is_active: hospital.is_active,
    });
    setErrors({});
    setModalOpen(true);
  };

  const openDetailModal = (hospital: Hospital) => {
    setDetailHospital(hospital);
    setDetailModalOpen(true);
  };

  const setField = <K extends keyof FormData>(key: K, value: FormData[K]) => {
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
    if (!formData.name.trim()) newErrors.name = '请输入医院名称';
    if (!formData.contact_person.trim()) newErrors.contact_person = '请输入联系人';
    if (!formData.phone.trim()) newErrors.phone = '请输入联系电话';
    if (!formData.address.trim()) newErrors.address = '请输入地址';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = () => {
    if (!validateForm()) return;

    const payload = {
      name: formData.name.trim(),
      contact_person: formData.contact_person.trim(),
      phone: formData.phone.trim(),
      address: formData.address.trim(),
      cooperation_scope: formData.cooperation_scope.trim(),
      discount_rate: formData.discount_rate.trim(),
      notes: formData.notes.trim(),
      is_active: formData.is_active,
    };

    if (editingHospital) {
      updateHospital(editingHospital.id, payload);
    } else {
      addHospital(payload);
    }
    setModalOpen(false);
  };

  const historyColumns: {
    key: string;
    title: string;
    render: (row: HospitalTnrRow) => React.ReactNode;
  }[] = [
    {
      key: 'cat',
      title: '猫咪',
      render: (row: HospitalTnrRow) => (
        <div className="flex items-center gap-2">
          <img
            src={row.cat?.photo_url}
            alt={row.cat?.name}
            className="h-8 w-8 rounded-lg object-cover"
          />
          <span className="font-medium text-stone-700">{row.cat?.name || '-'}</span>
        </div>
      ),
    },
    {
      key: 'surgery_date',
      title: '手术日期',
      render: (row: HospitalTnrRow) => formatDate(row.surgery_date),
    },
    {
      key: 'surgery_method',
      title: '手术方式',
      render: (row: HospitalTnrRow) => row.surgery_method || '-',
    },
    {
      key: 'status',
      title: '状态',
      render: (row: HospitalTnrRow) => {
        const typeMap: Record<string, 'success' | 'warning' | 'info' | 'neutral'> = {
          已放归: 'success',
          恢复中: 'warning',
          手术中: 'info',
        };
        return (
          <StatusBadge
            status={row.status}
            type={typeMap[row.status] || 'neutral'}
          />
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-stone-800">合作医院</h1>
          <p className="mt-1 text-sm text-stone-500">
            共 {hospitals.length} 家合作医院，当前筛选 {filteredHospitals.length} 家
          </p>
        </div>
        <button
          onClick={openAddModal}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary-500 to-primary-600 px-5 py-2.5 text-sm font-medium text-white shadow-md shadow-primary-500/25 transition-all hover:shadow-lg hover:shadow-primary-500/30 active:scale-[0.98]"
        >
          <Plus className="h-4 w-4" />
          添加医院
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="合作医院总数"
          value={stats.total}
          icon={<Building2 className="h-6 w-6" />}
          gradient="from-primary-500 to-primary-700"
        />
        <StatCard
          title="活跃医院"
          value={stats.active}
          icon={<CheckCircle2 className="h-6 w-6" />}
          gradient="from-emerald-500 to-green-600"
        />
        <StatCard
          title="本月手术数"
          value={stats.thisMonthSurgeries}
          icon={<Scissors className="h-6 w-6" />}
          gradient="from-accent-500 to-primary-600"
        />
        <StatCard
          title="平均折扣"
          value={stats.avgDiscount > 0 ? `${stats.avgDiscount}折` : '-'}
          icon={<Percent className="h-6 w-6" />}
          gradient="from-primary-400 to-primary-600"
        />
      </div>

      <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-soft">
        <div className="mb-4 flex items-center gap-2 text-sm font-medium text-stone-600">
          <Filter className="h-4 w-4" />
          筛选条件
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              placeholder="按名称、联系人、电话、地址搜索..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 py-2.5 pl-10 pr-4 text-sm text-stone-700 placeholder:text-stone-400 focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
            />
          </div>
          <select
            value={activeFilter}
            onChange={(e) =>
              setActiveFilter(e.target.value as 'all' | 'active' | 'inactive')
            }
            className="w-full rounded-xl border border-stone-200 bg-stone-50 px-4 py-2.5 text-sm text-stone-700 focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
          >
            <option value="all">活跃状态: 全部</option>
            <option value="active">仅活跃</option>
            <option value="inactive">仅停用</option>
          </select>
          {(searchText || activeFilter !== 'all') && (
            <button
              onClick={() => {
                setSearchText('');
                setActiveFilter('all');
              }}
              className="flex items-center justify-center gap-2 rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-sm text-stone-600 hover:bg-stone-50"
            >
              <X className="h-4 w-4" />
              重置筛选
            </button>
          )}
        </div>
      </div>

      {filteredHospitals.length === 0 ? (
        <EmptyState
          title="没有找到符合条件的医院"
          description="尝试调整筛选条件，或者添加新的合作医院"
          actionText="添加医院"
          onAction={openAddModal}
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredHospitals.map((hospital) => {
            const tnrCount = getHospitalTnrCount(hospital.id);

            return (
              <div
                key={hospital.id}
                className="group relative overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-soft transition-all duration-300 hover:-translate-y-0.5 hover:border-primary-200 hover:shadow-hover"
              >
                <div className="p-5">
                  <div className="mb-4 flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="truncate text-lg font-bold text-stone-800">
                          {hospital.name}
                        </h3>
                        {hospital.is_active ? (
                          <StatusBadge status="活跃" type="success" />
                        ) : (
                          <StatusBadge status="停用" type="neutral" />
                        )}
                      </div>
                    </div>
                    <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary-100 to-primary-200 text-primary-600">
                      <Building2 className="h-5 w-5" />
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-start gap-2 text-sm">
                      <div className="mt-0.5 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-500">
                        <Phone className="h-3.5 w-3.5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-stone-700">
                          {hospital.contact_person}
                        </p>
                        <a
                          href={`tel:${hospital.phone}`}
                          className="text-primary-600 hover:text-primary-700 hover:underline"
                        >
                          {hospital.phone}
                        </a>
                      </div>
                    </div>

                    <div className="flex items-start gap-2 text-sm">
                      <div className="mt-0.5 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-500">
                        <MapPin className="h-3.5 w-3.5" />
                      </div>
                      <p className="flex-1 text-stone-600 line-clamp-2">
                        {hospital.address}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 rounded-xl bg-stone-50 p-3">
                      {hospital.cooperation_scope && (
                        <span className="inline-flex items-center rounded-full bg-primary-50 px-2.5 py-1 text-xs font-medium text-primary-700">
                          {hospital.cooperation_scope}
                        </span>
                      )}
                      {hospital.discount_rate && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-accent-50 px-2.5 py-1 text-xs font-medium text-accent-700">
                          <Percent className="h-3 w-3" />
                          {hospital.discount_rate}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between rounded-xl border border-stone-100 bg-gradient-to-r from-white to-stone-50 px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
                          <Scissors className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="text-xs text-stone-500">TNR手术总数</p>
                          <p className="text-lg font-bold text-stone-800">{tnrCount}</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 flex items-center gap-2 border-t border-stone-100 pt-4">
                    <button
                      onClick={() => openDetailModal(hospital)}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm font-medium text-stone-600 transition-colors hover:border-primary-300 hover:bg-primary-50 hover:text-primary-600"
                    >
                      <Eye className="h-4 w-4" />
                      详情
                    </button>
                    <button
                      onClick={() => openEditModal(hospital)}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-primary-200 bg-primary-50 px-3 py-2 text-sm font-medium text-primary-600 transition-colors hover:bg-primary-100"
                    >
                      <Edit3 className="h-4 w-4" />
                      编辑
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingHospital ? '编辑医院信息' : '添加合作医院'}
        className="max-w-xl"
        footer={
          <>
            <button
              onClick={() => setModalOpen(false)}
              className="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-5 py-2.5 text-sm font-medium text-stone-600 transition-colors hover:bg-stone-50"
            >
              <X className="h-4 w-4" />
              取消
            </button>
            <button
              onClick={handleSubmit}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary-500 to-primary-600 px-5 py-2.5 text-sm font-medium text-white shadow-md shadow-primary-500/25 transition-all hover:shadow-lg hover:shadow-primary-500/30 active:scale-[0.98]"
            >
              <Save className="h-4 w-4" />
              {editingHospital ? '保存修改' : '添加医院'}
            </button>
          </>
        }
      >
        <div className="space-y-5">
          <div>
            <label className="mb-2 block text-sm font-medium text-stone-700">
              医院名称 <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setField('name', e.target.value)}
              placeholder="请输入医院名称"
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

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-2 block text-sm font-medium text-stone-700">
                联系人 <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.contact_person}
                onChange={(e) => setField('contact_person', e.target.value)}
                placeholder="联系人姓名"
                className={cn(
                  'w-full rounded-xl border bg-stone-50 px-4 py-2.5 text-sm text-stone-700 placeholder:text-stone-400 focus:bg-white focus:outline-none focus:ring-2',
                  errors.contact_person
                    ? 'border-red-300 focus:border-red-400 focus:ring-red-100'
                    : 'border-stone-200 focus:border-primary-400 focus:ring-primary-100'
                )}
              />
              {errors.contact_person && (
                <p className="mt-1 flex items-center gap-1 text-xs text-red-500">
                  <AlertCircle className="h-3 w-3" />
                  {errors.contact_person}
                </p>
              )}
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-stone-700">
                联系电话 <span className="text-red-500">*</span>
              </label>
              <input
                type="tel"
                value={formData.phone}
                onChange={(e) => setField('phone', e.target.value)}
                placeholder="座机或手机号"
                className={cn(
                  'w-full rounded-xl border bg-stone-50 px-4 py-2.5 text-sm text-stone-700 placeholder:text-stone-400 focus:bg-white focus:outline-none focus:ring-2',
                  errors.phone
                    ? 'border-red-300 focus:border-red-400 focus:ring-red-100'
                    : 'border-stone-200 focus:border-primary-400 focus:ring-primary-100'
                )}
              />
              {errors.phone && (
                <p className="mt-1 flex items-center gap-1 text-xs text-red-500">
                  <AlertCircle className="h-3 w-3" />
                  {errors.phone}
                </p>
              )}
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-stone-700">
              地址 <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={formData.address}
              onChange={(e) => setField('address', e.target.value)}
              placeholder="详细地址"
              className={cn(
                'w-full rounded-xl border bg-stone-50 px-4 py-2.5 text-sm text-stone-700 placeholder:text-stone-400 focus:bg-white focus:outline-none focus:ring-2',
                errors.address
                  ? 'border-red-300 focus:border-red-400 focus:ring-red-100'
                  : 'border-stone-200 focus:border-primary-400 focus:ring-primary-100'
              )}
            />
            {errors.address && (
              <p className="mt-1 flex items-center gap-1 text-xs text-red-500">
                <AlertCircle className="h-3 w-3" />
                {errors.address}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-2 block text-sm font-medium text-stone-700">
                合作范围
              </label>
              <input
                type="text"
                value={formData.cooperation_scope}
                onChange={(e) => setField('cooperation_scope', e.target.value)}
                placeholder="如：绝育手术、疫苗接种等"
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-4 py-2.5 text-sm text-stone-700 placeholder:text-stone-400 focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
              />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-stone-700">
                折扣率
              </label>
              <input
                type="text"
                value={formData.discount_rate}
                onChange={(e) => setField('discount_rate', e.target.value)}
                placeholder="如：8折、7.5折"
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-4 py-2.5 text-sm text-stone-700 placeholder:text-stone-400 focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-stone-700">
              备注
            </label>
            <textarea
              rows={3}
              value={formData.notes}
              onChange={(e) => setField('notes', e.target.value)}
              placeholder="其他补充信息..."
              className="w-full resize-none rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-sm text-stone-700 placeholder:text-stone-400 focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
            />
          </div>

          <div className="flex items-center justify-between rounded-xl border border-stone-200 bg-stone-50 p-4">
            <div>
              <p className="text-sm font-medium text-stone-700">是否活跃</p>
              <p className="text-xs text-stone-500">
                停用后将不再出现在手术医院选择列表中
              </p>
            </div>
            <button
              type="button"
              onClick={() => setField('is_active', !formData.is_active)}
              className={cn(
                'relative h-6 w-11 rounded-full transition-colors',
                formData.is_active ? 'bg-emerald-500' : 'bg-stone-300'
              )}
            >
              <span
                className={cn(
                  'absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-all',
                  formData.is_active ? 'left-[1.375rem]' : 'left-0.5'
                )}
              />
            </button>
          </div>
        </div>
      </Modal>

      <Modal
        open={detailModalOpen}
        onClose={() => setDetailModalOpen(false)}
        title={`${detailHospital?.name || ''} - 医院详情`}
        className="max-w-3xl"
      >
        {detailHospital && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-4 rounded-xl bg-stone-50 p-4">
              <div>
                <p className="text-xs text-stone-500">联系人</p>
                <p className="font-medium text-stone-700">
                  {detailHospital.contact_person}
                </p>
              </div>
              <div>
                <p className="text-xs text-stone-500">联系电话</p>
                <a
                  href={`tel:${detailHospital.phone}`}
                  className="font-medium text-primary-600 hover:underline"
                >
                  {detailHospital.phone}
                </a>
              </div>
              <div className="col-span-2">
                <p className="text-xs text-stone-500">地址</p>
                <p className="font-medium text-stone-700">
                  {detailHospital.address}
                </p>
              </div>
              <div>
                <p className="text-xs text-stone-500">合作范围</p>
                <p className="font-medium text-stone-700">
                  {detailHospital.cooperation_scope || '-'}
                </p>
              </div>
              <div>
                <p className="text-xs text-stone-500">折扣率</p>
                <p className="font-medium text-accent-600">
                  {detailHospital.discount_rate || '-'}
                </p>
              </div>
            </div>

            {detailHospital.notes && (
              <div className="rounded-xl border border-amber-100 bg-amber-50/50 p-4">
                <p className="text-xs font-medium text-amber-700">备注</p>
                <p className="mt-1 text-sm text-amber-800">
                  {detailHospital.notes}
                </p>
              </div>
            )}

            <div>
              <div className="mb-3 flex items-center gap-2">
                <History className="h-4 w-4 text-primary-500" />
                <h4 className="font-bold text-stone-800">历史手术记录</h4>
                <span className="rounded-full bg-primary-100 px-2 py-0.5 text-xs font-semibold text-primary-700">
                  共 {getHospitalTnrRecords(detailHospital.id).length} 条
                </span>
              </div>
              <DataTable
                columns={historyColumns}
                data={getHospitalTnrRecords(detailHospital.id)}
                emptyText="暂无手术记录"
                className="border-0 shadow-none"
              />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
