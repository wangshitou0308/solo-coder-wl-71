import { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Package,
  ArrowRightLeft,
  AlertTriangle,
  Clock,
  CheckCircle,
  Edit3,
  Trash2,
  X,
  Save,
  AlertCircle,
  Filter,
  CalendarDays,
  User,
  RotateCcw,
  HandCoins,
} from 'lucide-react';
import { useAppStore } from '@/store';
import { SUPPLY_CATEGORIES } from '@/constants';
import { formatDate, isLoanOverdue, round } from '@/utils/helpers';
import { cn } from '@/lib/utils';
import { Modal } from '@/components/ui/Modal';
import { StatCard } from '@/components/ui/StatCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { DataTable } from '@/components/ui/DataTable';
import type { SupplyItem, SupplyCategory, SupplyLoan } from '@/types';
import { format, addDays } from 'date-fns';

type CategoryTab = 'all' | SupplyCategory;
type LoanTab = 'borrowing' | 'returned' | 'all';

interface SupplyFormData {
  name: string;
  category: SupplyCategory;
  model: string;
  total_quantity: number;
  available_quantity: number;
  location: string;
  notes: string;
}

interface LoanFormData {
  supply_item_id: string;
  borrower_id: string;
  quantity: number;
  loan_date: string;
  expected_return_date: string;
  purpose: string;
}

const DEFAULT_SUPPLY_FORM: SupplyFormData = {
  name: '',
  category: '诱捕笼',
  model: '',
  total_quantity: 0,
  available_quantity: 0,
  location: '',
  notes: '',
};

export default function SupplyList() {
  const {
    supplyItems,
    supplyLoans,
    users,
    addSupplyItem,
    updateSupplyItem,
    addSupplyLoan,
    returnSupplyLoan,
  } = useAppStore();

  const [categoryTab, setCategoryTab] = useState<CategoryTab>('all');
  const [loanTab, setLoanTab] = useState<LoanTab>('borrowing');
  const [searchText, setSearchText] = useState('');

  const [supplyModalOpen, setSupplyModalOpen] = useState(false);
  const [editingSupply, setEditingSupply] = useState<SupplyItem | null>(null);
  const [supplyForm, setSupplyForm] = useState<SupplyFormData>(DEFAULT_SUPPLY_FORM);
  const [supplyErrors, setSupplyErrors] = useState<Record<string, string>>({});

  const [loanModalOpen, setLoanModalOpen] = useState(false);
  const [loanForm, setLoanForm] = useState<LoanFormData>({
    supply_item_id: '',
    borrower_id: '',
    quantity: 1,
    loan_date: formatDate(new Date()),
    expected_return_date: formatDate(addDays(new Date(), 7)),
    purpose: '',
  });
  const [loanErrors, setLoanErrors] = useState<Record<string, string>>({});
  const [loanForItem, setLoanForItem] = useState<SupplyItem | null>(null);

  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deletingItem, setDeletingItem] = useState<SupplyItem | null>(null);

  const stats = useMemo(() => {
    const total = supplyItems.reduce((sum, s) => sum + s.total_quantity, 0);
    const borrowing = supplyLoans.filter((l) => l.status === '借出中').length;
    const overdue = supplyLoans.filter((l) =>
      isLoanOverdue(l.expected_return_date, l.actual_return_date)
    ).length;
    const warning = supplyItems.filter(
      (s) => s.available_quantity <= Math.max(1, Math.floor(s.total_quantity * 0.2))
    ).length;

    return { total, borrowing, overdue, warning };
  }, [supplyItems, supplyLoans]);

  const categoryTabs: { key: CategoryTab; label: string }[] = [
    { key: 'all', label: '全部' },
    ...SUPPLY_CATEGORIES.map((c) => ({ key: c as CategoryTab, label: c })),
  ];

  const loanTabs: { key: LoanTab; label: string }[] = [
    { key: 'borrowing', label: '借出中' },
    { key: 'returned', label: '已归还' },
    { key: 'all', label: '全部' },
  ];

  const filteredSupplyItems = useMemo(() => {
    return supplyItems.filter((item) => {
      if (categoryTab !== 'all' && item.category !== categoryTab) return false;
      if (searchText) {
        const searchLower = searchText.toLowerCase();
        const matchName = item.name.toLowerCase().includes(searchLower);
        const matchModel = item.model.toLowerCase().includes(searchLower);
        const matchLocation = item.location.toLowerCase().includes(searchLower);
        if (!matchName && !matchModel && !matchLocation) return false;
      }
      return true;
    });
  }, [supplyItems, categoryTab, searchText]);

  const getStockStatus = (
    available: number,
    total: number
  ): { label: string; type: 'success' | 'warning' | 'danger' } => {
    if (total === 0) return { label: '无库存', type: 'danger' };
    const ratio = available / total;
    if (ratio <= 0.2 || available <= 1) return { label: '不足', type: 'danger' };
    if (ratio <= 0.5) return { label: '紧张', type: 'warning' };
    return { label: '充足', type: 'success' };
  };

  const borrowerMap = useMemo(() => {
    const map = new Map<string, (typeof users)[0]>();
    users.forEach((u) => map.set(u.id, u));
    return map;
  }, [users]);

  const supplyItemMap = useMemo(() => {
    const map = new Map<string, SupplyItem>();
    supplyItems.forEach((s) => map.set(s.id, s));
    return map;
  }, [supplyItems]);

  const getLoanStatus = (loan: SupplyLoan): { label: string; type: 'success' | 'warning' | 'danger' | 'info' } => {
    if (loan.status === '已归还') return { label: '已归还', type: 'success' };
    if (isLoanOverdue(loan.expected_return_date, loan.actual_return_date)) {
      return { label: '逾期', type: 'danger' };
    }
    return { label: '借出中', type: 'info' };
  };

  const filteredLoans = useMemo(() => {
    return supplyLoans
      .map((loan) => ({
        ...loan,
        computedStatus: getLoanStatus(loan),
      }))
      .filter((loan) => {
        if (loanTab === 'borrowing') {
          return loan.status === '借出中';
        }
        if (loanTab === 'returned') {
          return loan.status === '已归还';
        }
        return true;
      })
      .sort((a, b) => new Date(b.loan_date).getTime() - new Date(a.loan_date).getTime());
  }, [supplyLoans, loanTab]);

  const openAddSupplyModal = () => {
    setEditingSupply(null);
    setSupplyForm(DEFAULT_SUPPLY_FORM);
    setSupplyErrors({});
    setSupplyModalOpen(true);
  };

  const openEditSupplyModal = (item: SupplyItem) => {
    setEditingSupply(item);
    setSupplyForm({
      name: item.name,
      category: item.category,
      model: item.model,
      total_quantity: item.total_quantity,
      available_quantity: item.available_quantity,
      location: item.location,
      notes: item.notes,
    });
    setSupplyErrors({});
    setSupplyModalOpen(true);
  };

  const openLoanModal = (item?: SupplyItem) => {
    setLoanForItem(item || null);
    setLoanForm({
      supply_item_id: item?.id || '',
      borrower_id: users[0]?.id || '',
      quantity: 1,
      loan_date: formatDate(new Date()),
      expected_return_date: formatDate(addDays(new Date(), 7)),
      purpose: '',
    });
    setLoanErrors({});
    setLoanModalOpen(true);
  };

  const openDeleteConfirm = (item: SupplyItem) => {
    setDeletingItem(item);
    setConfirmDeleteOpen(true);
  };

  const handleDeleteSupply = () => {
    if (deletingItem) {
      updateSupplyItem(deletingItem.id, { total_quantity: 0, available_quantity: 0 });
    }
    setConfirmDeleteOpen(false);
    setDeletingItem(null);
  };

  const setSupplyField = <K extends keyof SupplyFormData>(
    key: K,
    value: SupplyFormData[K]
  ) => {
    setSupplyForm((prev) => ({ ...prev, [key]: value }));
    if (supplyErrors[key as string]) {
      setSupplyErrors((prev) => {
        const next = { ...prev };
        delete next[key as string];
        return next;
      });
    }
  };

  const setLoanField = <K extends keyof LoanFormData>(key: K, value: LoanFormData[K]) => {
    setLoanForm((prev) => ({ ...prev, [key]: value }));
    if (loanErrors[key as string]) {
      setLoanErrors((prev) => {
        const next = { ...prev };
        delete next[key as string];
        return next;
      });
    }
  };

  const validateSupplyForm = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!supplyForm.name.trim()) newErrors.name = '请输入物资名称';
    if (supplyForm.total_quantity < 0) newErrors.total_quantity = '总数不能为负';
    if (supplyForm.available_quantity < 0) newErrors.available_quantity = '可用数不能为负';
    if (supplyForm.available_quantity > supplyForm.total_quantity) {
      newErrors.available_quantity = '可用数不能大于总数';
    }
    setSupplyErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateLoanForm = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!loanForm.supply_item_id) newErrors.supply_item_id = '请选择物资';
    if (!loanForm.borrower_id) newErrors.borrower_id = '请选择借用人';
    if (loanForm.quantity <= 0) newErrors.quantity = '数量必须大于0';
    const selectedItem = supplyItemMap.get(loanForm.supply_item_id);
    if (selectedItem && loanForm.quantity > selectedItem.available_quantity) {
      newErrors.quantity = `可用数量不足（当前可用：${selectedItem.available_quantity}）`;
    }
    if (!loanForm.loan_date) newErrors.loan_date = '请选择借出日期';
    if (!loanForm.expected_return_date) newErrors.expected_return_date = '请选择预计归还日期';
    if (
      loanForm.loan_date &&
      loanForm.expected_return_date &&
      new Date(loanForm.expected_return_date) < new Date(loanForm.loan_date)
    ) {
      newErrors.expected_return_date = '预计归还日期不能早于借出日期';
    }
    setLoanErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSupplySubmit = () => {
    if (!validateSupplyForm()) return;

    const payload = {
      name: supplyForm.name.trim(),
      category: supplyForm.category,
      model: supplyForm.model.trim(),
      total_quantity: supplyForm.total_quantity,
      available_quantity: supplyForm.available_quantity,
      location: supplyForm.location.trim(),
      notes: supplyForm.notes.trim(),
    };

    if (editingSupply) {
      updateSupplyItem(editingSupply.id, payload);
    } else {
      addSupplyItem(payload);
    }
    setSupplyModalOpen(false);
  };

  const handleLoanSubmit = () => {
    if (!validateLoanForm()) return;

    addSupplyLoan({
      supply_item_id: loanForm.supply_item_id,
      borrower_id: loanForm.borrower_id,
      quantity: loanForm.quantity,
      loan_date: loanForm.loan_date,
      expected_return_date: loanForm.expected_return_date,
      purpose: loanForm.purpose.trim(),
    });
    setLoanModalOpen(false);
  };

  const handleReturnLoan = (loanId: string) => {
    returnSupplyLoan(loanId, formatDate(new Date()));
  };

  const supplyColumns = [
    {
      key: 'name',
      title: '物资名称',
      render: (row: SupplyItem) => (
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
            <Package className="h-4 w-4" />
          </div>
          <div>
            <p className="font-semibold text-stone-800">{row.name}</p>
            <p className="text-xs text-stone-500">{row.model}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'category',
      title: '类别',
      render: (row: SupplyItem) => {
        const typeMap: Record<SupplyCategory, 'success' | 'info' | 'accent' | 'warning'> = {
          诱捕笼: 'info',
          医疗物资: 'accent',
          猫粮: 'success',
          其他: 'warning',
        };
        return <StatusBadge status={row.category} type={typeMap[row.category]} />;
      },
    },
    {
      key: 'total_quantity',
      title: '总数',
      align: 'center' as const,
      render: (row: SupplyItem) => (
        <span className="font-semibold text-stone-700">{row.total_quantity}</span>
      ),
    },
    {
      key: 'available_quantity',
      title: '可用数',
      align: 'center' as const,
      render: (row: SupplyItem) => {
        const stock = getStockStatus(row.available_quantity, row.total_quantity);
        const colorClass =
          stock.type === 'danger'
            ? 'text-red-600'
            : stock.type === 'warning'
            ? 'text-amber-600'
            : 'text-emerald-600';
        return <span className={cn('font-bold', colorClass)}>{row.available_quantity}</span>;
      },
    },
    {
      key: 'borrowed',
      title: '借出数',
      align: 'center' as const,
      render: (row: SupplyItem) => (
        <span className="text-stone-600">
          {row.total_quantity - row.available_quantity}
        </span>
      ),
    },
    {
      key: 'location',
      title: '存放位置',
      render: (row: SupplyItem) => (
        <span className="text-sm text-stone-600">{row.location || '-'}</span>
      ),
    },
    {
      key: 'status',
      title: '状态',
      align: 'center' as const,
      render: (row: SupplyItem) => {
        const stock = getStockStatus(row.available_quantity, row.total_quantity);
        return <StatusBadge status={stock.label} type={stock.type} />;
      },
    },
    {
      key: 'actions',
      title: '操作',
      width: '180px',
      render: (row: SupplyItem) => (
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => openLoanModal(row)}
            disabled={row.available_quantity === 0}
            className={cn(
              'inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors',
              row.available_quantity === 0
                ? 'cursor-not-allowed bg-stone-100 text-stone-400'
                : 'bg-primary-50 text-primary-600 hover:bg-primary-100'
            )}
          >
            <HandCoins className="h-3.5 w-3.5" />
            借出
          </button>
          <button
            onClick={() => openEditSupplyModal(row)}
            className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1.5 text-xs font-medium text-blue-600 transition-colors hover:bg-blue-100"
          >
            <Edit3 className="h-3.5 w-3.5" />
            编辑
          </button>
          <button
            onClick={() => openDeleteConfirm(row)}
            className="inline-flex items-center gap-1 rounded-lg bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-600 transition-colors hover:bg-red-100"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ),
    },
  ];

  type LoanWithStatus = (typeof filteredLoans)[number];

  const loanColumns = [
    {
      key: 'item',
      title: '物资',
      render: (row: LoanWithStatus) => {
        const item = supplyItemMap.get(row.supply_item_id);
        return (
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent-50 text-accent-600">
              <Package className="h-4 w-4" />
            </div>
            <div>
              <p className="font-semibold text-stone-800">{item?.name || '-'}</p>
              <p className="text-xs text-stone-500">{item?.model || ''}</p>
            </div>
          </div>
        );
      },
    },
    {
      key: 'borrower',
      title: '借用人',
      render: (row: LoanWithStatus) => {
        const user = borrowerMap.get(row.borrower_id);
        return (
          <div className="flex items-center gap-2">
            <img
              src={user?.avatar}
              alt={user?.name}
              className="h-7 w-7 rounded-full object-cover"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = 'none';
              }}
            />
            <span className="font-medium text-stone-700">{user?.name || '-'}</span>
          </div>
        );
      },
    },
    {
      key: 'quantity',
      title: '数量',
      align: 'center' as const,
      render: (row: LoanWithStatus) => (
        <span className="font-semibold text-stone-700">× {row.quantity}</span>
      ),
    },
    {
      key: 'loan_date',
      title: '借出日期',
      render: (row: LoanWithStatus) => (
        <span className="text-sm text-stone-600">{formatDate(row.loan_date)}</span>
      ),
    },
    {
      key: 'expected_return_date',
      title: '预计归还',
      render: (row: LoanWithStatus) => (
        <span className="text-sm text-stone-600">
          {formatDate(row.expected_return_date)}
        </span>
      ),
    },
    {
      key: 'actual_return_date',
      title: '实际归还',
      render: (row: LoanWithStatus) => (
        <span className="text-sm text-stone-600">
          {row.actual_return_date ? formatDate(row.actual_return_date) : '-'}
        </span>
      ),
    },
    {
      key: 'status',
      title: '状态',
      align: 'center' as const,
      render: (row: LoanWithStatus) => (
        <StatusBadge status={row.computedStatus.label} type={row.computedStatus.type} />
      ),
    },
    {
      key: 'actions',
      title: '操作',
      width: '120px',
      render: (row: LoanWithStatus) =>
        row.status === '借出中' ? (
          <button
            onClick={() => handleReturnLoan(row.id)}
            className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-600 transition-colors hover:bg-emerald-100"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            登记归还
          </button>
        ) : (
          <span className="text-xs text-stone-400">-</span>
        ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-stone-800">物资管理</h1>
          <p className="mt-1 text-sm text-stone-500">
            共 {supplyItems.length} 种物资，{stats.borrowing} 项借出中
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => openLoanModal()}
            className="inline-flex items-center gap-2 rounded-xl border border-primary-200 bg-primary-50 px-5 py-2.5 text-sm font-medium text-primary-600 transition-colors hover:bg-primary-100"
          >
            <ArrowRightLeft className="h-4 w-4" />
            借还登记
          </button>
          <button
            onClick={openAddSupplyModal}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary-500 to-primary-600 px-5 py-2.5 text-sm font-medium text-white shadow-md shadow-primary-500/25 transition-all hover:shadow-lg hover:shadow-primary-500/30 active:scale-[0.98]"
          >
            <Plus className="h-4 w-4" />
            添加物资
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="物资总数"
          value={stats.total}
          icon={<Package className="h-6 w-6" />}
          gradient="from-primary-500 to-primary-700"
        />
        <StatCard
          title="当前借出中"
          value={stats.borrowing}
          icon={<Clock className="h-6 w-6" />}
          gradient="from-blue-500 to-blue-600"
        />
        <StatCard
          title="逾期未还"
          value={stats.overdue}
          icon={<AlertTriangle className="h-6 w-6" />}
          gradient={stats.overdue > 0 ? 'from-red-500 to-rose-600' : 'from-stone-400 to-stone-500'}
        />
        <StatCard
          title="库存预警"
          value={stats.warning}
          icon={<AlertTriangle className="h-6 w-6" />}
          gradient={stats.warning > 0 ? 'from-amber-500 to-orange-600' : 'from-stone-400 to-stone-500'}
        />
      </div>

      <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-soft">
        <div className="mb-4 flex items-center gap-2 text-sm font-medium text-stone-600">
          <Filter className="h-4 w-4" />
          物资分类
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {categoryTabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setCategoryTab(tab.key)}
              className={cn(
                'rounded-xl px-4 py-2 text-sm font-medium transition-all',
                categoryTab === tab.key
                  ? 'bg-gradient-to-r from-primary-500 to-primary-600 text-white shadow-md'
                  : 'bg-stone-50 text-stone-600 hover:bg-stone-100'
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="mt-4 relative max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            placeholder="按名称、规格、存放位置搜索..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            className="w-full rounded-xl border border-stone-200 bg-stone-50 py-2.5 pl-10 pr-4 text-sm text-stone-700 placeholder:text-stone-400 focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
          />
        </div>
      </div>

      {filteredSupplyItems.length === 0 ? (
        <EmptyState
          title="没有找到符合条件的物资"
          description="尝试调整筛选条件，或者添加新的物资"
          actionText="添加物资"
          onAction={openAddSupplyModal}
        />
      ) : (
        <DataTable
          columns={supplyColumns}
          data={filteredSupplyItems}
          emptyText="暂无物资数据"
        />
      )}

      <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-soft">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ArrowRightLeft className="h-4 w-4 text-primary-500" />
            <h3 className="font-bold text-stone-800">借还记录</h3>
          </div>
          <div className="flex items-center gap-1 rounded-xl bg-stone-50 p-1">
            {loanTabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setLoanTab(tab.key)}
                className={cn(
                  'rounded-lg px-3 py-1.5 text-xs font-medium transition-all',
                  loanTab === tab.key
                    ? 'bg-white text-primary-600 shadow-sm'
                    : 'text-stone-500 hover:text-stone-700'
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <DataTable
          columns={loanColumns}
          data={filteredLoans}
          emptyText="暂无借还记录"
          className="border-0 shadow-none"
        />
      </div>

      <Modal
        open={supplyModalOpen}
        onClose={() => setSupplyModalOpen(false)}
        title={editingSupply ? '编辑物资' : '添加物资'}
        className="max-w-xl"
        footer={
          <>
            <button
              onClick={() => setSupplyModalOpen(false)}
              className="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-5 py-2.5 text-sm font-medium text-stone-600 transition-colors hover:bg-stone-50"
            >
              <X className="h-4 w-4" />
              取消
            </button>
            <button
              onClick={handleSupplySubmit}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary-500 to-primary-600 px-5 py-2.5 text-sm font-medium text-white shadow-md shadow-primary-500/25 transition-all hover:shadow-lg hover:shadow-primary-500/30 active:scale-[0.98]"
            >
              <Save className="h-4 w-4" />
              {editingSupply ? '保存修改' : '添加物资'}
            </button>
          </>
        }
      >
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="mb-2 block text-sm font-medium text-stone-700">
                物资名称 <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={supplyForm.name}
                onChange={(e) => setSupplyField('name', e.target.value)}
                placeholder="如：折叠诱捕笼、碘伏消毒液等"
                className={cn(
                  'w-full rounded-xl border bg-stone-50 px-4 py-2.5 text-sm text-stone-700 placeholder:text-stone-400 focus:bg-white focus:outline-none focus:ring-2',
                  supplyErrors.name
                    ? 'border-red-300 focus:border-red-400 focus:ring-red-100'
                    : 'border-stone-200 focus:border-primary-400 focus:ring-primary-100'
                )}
              />
              {supplyErrors.name && (
                <p className="mt-1 flex items-center gap-1 text-xs text-red-500">
                  <AlertCircle className="h-3 w-3" />
                  {supplyErrors.name}
                </p>
              )}
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-stone-700">
                类别
              </label>
              <select
                value={supplyForm.category}
                onChange={(e) =>
                  setSupplyField('category', e.target.value as SupplyCategory)
                }
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-4 py-2.5 text-sm text-stone-700 focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
              >
                {SUPPLY_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-stone-700">
                规格型号
              </label>
              <input
                type="text"
                value={supplyForm.model}
                onChange={(e) => setSupplyField('model', e.target.value)}
                placeholder="如：大号-80cm、500ml/瓶"
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-4 py-2.5 text-sm text-stone-700 placeholder:text-stone-400 focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-2 block text-sm font-medium text-stone-700">
                总数量 <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                min={0}
                value={supplyForm.total_quantity}
                onChange={(e) =>
                  setSupplyField('total_quantity', Number(e.target.value) || 0)
                }
                className={cn(
                  'w-full rounded-xl border bg-stone-50 px-4 py-2.5 text-sm text-stone-700 focus:bg-white focus:outline-none focus:ring-2',
                  supplyErrors.total_quantity
                    ? 'border-red-300 focus:border-red-400 focus:ring-red-100'
                    : 'border-stone-200 focus:border-primary-400 focus:ring-primary-100'
                )}
              />
              {supplyErrors.total_quantity && (
                <p className="mt-1 flex items-center gap-1 text-xs text-red-500">
                  <AlertCircle className="h-3 w-3" />
                  {supplyErrors.total_quantity}
                </p>
              )}
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-stone-700">
                可用数量 <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                min={0}
                value={supplyForm.available_quantity}
                onChange={(e) =>
                  setSupplyField('available_quantity', Number(e.target.value) || 0)
                }
                className={cn(
                  'w-full rounded-xl border bg-stone-50 px-4 py-2.5 text-sm text-stone-700 focus:bg-white focus:outline-none focus:ring-2',
                  supplyErrors.available_quantity
                    ? 'border-red-300 focus:border-red-400 focus:ring-red-100'
                    : 'border-stone-200 focus:border-primary-400 focus:ring-primary-100'
                )}
              />
              {supplyErrors.available_quantity && (
                <p className="mt-1 flex items-center gap-1 text-xs text-red-500">
                  <AlertCircle className="h-3 w-3" />
                  {supplyErrors.available_quantity}
                </p>
              )}
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-stone-700">
              存放位置
            </label>
            <input
              type="text"
              value={supplyForm.location}
              onChange={(e) => setSupplyField('location', e.target.value)}
              placeholder="如：仓库A区-1排"
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-4 py-2.5 text-sm text-stone-700 placeholder:text-stone-400 focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-stone-700">
              备注
            </label>
            <textarea
              rows={3}
              value={supplyForm.notes}
              onChange={(e) => setSupplyField('notes', e.target.value)}
              placeholder="使用说明、注意事项等..."
              className="w-full resize-none rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-sm text-stone-700 placeholder:text-stone-400 focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
            />
          </div>
        </div>
      </Modal>

      <Modal
        open={loanModalOpen}
        onClose={() => setLoanModalOpen(false)}
        title="物资借出登记"
        className="max-w-xl"
        footer={
          <>
            <button
              onClick={() => setLoanModalOpen(false)}
              className="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-5 py-2.5 text-sm font-medium text-stone-600 transition-colors hover:bg-stone-50"
            >
              <X className="h-4 w-4" />
              取消
            </button>
            <button
              onClick={handleLoanSubmit}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary-500 to-primary-600 px-5 py-2.5 text-sm font-medium text-white shadow-md shadow-primary-500/25 transition-all hover:shadow-lg hover:shadow-primary-500/30 active:scale-[0.98]"
            >
              <Save className="h-4 w-4" />
              确认借出
            </button>
          </>
        }
      >
        <div className="space-y-5">
          <div>
            <label className="mb-2 block text-sm font-medium text-stone-700">
              选择物资 <span className="text-red-500">*</span>
            </label>
            <select
              value={loanForm.supply_item_id}
              onChange={(e) => setLoanField('supply_item_id', e.target.value)}
              className={cn(
                'w-full rounded-xl border bg-stone-50 px-4 py-2.5 text-sm text-stone-700 focus:bg-white focus:outline-none focus:ring-2',
                loanErrors.supply_item_id
                  ? 'border-red-300 focus:border-red-400 focus:ring-red-100'
                  : 'border-stone-200 focus:border-primary-400 focus:ring-primary-100'
              )}
            >
              <option value="">请选择物资...</option>
              {supplyItems
                .filter((s) => s.available_quantity > 0)
                .map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.model}) - 可用: {s.available_quantity}
                  </option>
                ))}
            </select>
            {loanErrors.supply_item_id && (
              <p className="mt-1 flex items-center gap-1 text-xs text-red-500">
                <AlertCircle className="h-3 w-3" />
                {loanErrors.supply_item_id}
              </p>
            )}
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-stone-700">
              借用人 <span className="text-red-500">*</span>
            </label>
            <select
              value={loanForm.borrower_id}
              onChange={(e) => setLoanField('borrower_id', e.target.value)}
              className={cn(
                'w-full rounded-xl border bg-stone-50 px-4 py-2.5 text-sm text-stone-700 focus:bg-white focus:outline-none focus:ring-2',
                loanErrors.borrower_id
                  ? 'border-red-300 focus:border-red-400 focus:ring-red-100'
                  : 'border-stone-200 focus:border-primary-400 focus:ring-primary-100'
              )}
            >
              <option value="">请选择借用人...</option>
              {users
                .filter((u) => u.is_active)
                .map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
            </select>
            {loanErrors.borrower_id && (
              <p className="mt-1 flex items-center gap-1 text-xs text-red-500">
                <AlertCircle className="h-3 w-3" />
                {loanErrors.borrower_id}
              </p>
            )}
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-stone-700">
              借出数量 <span className="text-red-500">*</span>
              {loanForm.supply_item_id && (
                <span className="ml-2 text-xs text-stone-400">
                  （当前可用: {supplyItemMap.get(loanForm.supply_item_id)?.available_quantity || 0}）
                </span>
              )}
            </label>
            <input
              type="number"
              min={1}
              value={loanForm.quantity}
              onChange={(e) => setLoanField('quantity', Number(e.target.value) || 1)}
              className={cn(
                'w-full rounded-xl border bg-stone-50 px-4 py-2.5 text-sm text-stone-700 focus:bg-white focus:outline-none focus:ring-2',
                loanErrors.quantity
                  ? 'border-red-300 focus:border-red-400 focus:ring-red-100'
                  : 'border-stone-200 focus:border-primary-400 focus:ring-primary-100'
              )}
            />
            {loanErrors.quantity && (
              <p className="mt-1 flex items-center gap-1 text-xs text-red-500">
                <AlertCircle className="h-3 w-3" />
                {loanErrors.quantity}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-2 block text-sm font-medium text-stone-700">
                借出日期 <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <CalendarDays className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                <input
                  type="date"
                  value={loanForm.loan_date}
                  onChange={(e) => setLoanField('loan_date', e.target.value)}
                  className={cn(
                    'w-full rounded-xl border bg-stone-50 py-2.5 pl-10 pr-4 text-sm text-stone-700 focus:bg-white focus:outline-none focus:ring-2',
                    loanErrors.loan_date
                      ? 'border-red-300 focus:border-red-400 focus:ring-red-100'
                      : 'border-stone-200 focus:border-primary-400 focus:ring-primary-100'
                  )}
                />
              </div>
              {loanErrors.loan_date && (
                <p className="mt-1 flex items-center gap-1 text-xs text-red-500">
                  <AlertCircle className="h-3 w-3" />
                  {loanErrors.loan_date}
                </p>
              )}
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-stone-700">
                预计归还 <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <CalendarDays className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                <input
                  type="date"
                  value={loanForm.expected_return_date}
                  onChange={(e) => setLoanField('expected_return_date', e.target.value)}
                  className={cn(
                    'w-full rounded-xl border bg-stone-50 py-2.5 pl-10 pr-4 text-sm text-stone-700 focus:bg-white focus:outline-none focus:ring-2',
                    loanErrors.expected_return_date
                      ? 'border-red-300 focus:border-red-400 focus:ring-red-100'
                      : 'border-stone-200 focus:border-primary-400 focus:ring-primary-100'
                  )}
                />
              </div>
              {loanErrors.expected_return_date && (
                <p className="mt-1 flex items-center gap-1 text-xs text-red-500">
                  <AlertCircle className="h-3 w-3" />
                  {loanErrors.expected_return_date}
                </p>
              )}
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-stone-700">
              用途说明
            </label>
            <textarea
              rows={3}
              value={loanForm.purpose}
              onChange={(e) => setLoanField('purpose', e.target.value)}
              placeholder="借出物资的用途，如：樱花公园群落诱捕计划"
              className="w-full resize-none rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-sm text-stone-700 placeholder:text-stone-400 focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
            />
          </div>
        </div>
      </Modal>

      <Modal
        open={confirmDeleteOpen}
        onClose={() => setConfirmDeleteOpen(false)}
        title="确认处理"
        className="max-w-md"
        footer={
          <>
            <button
              onClick={() => setConfirmDeleteOpen(false)}
              className="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-5 py-2.5 text-sm font-medium text-stone-600 transition-colors hover:bg-stone-50"
            >
              <X className="h-4 w-4" />
              取消
            </button>
            <button
              onClick={handleDeleteSupply}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-red-500 to-rose-600 px-5 py-2.5 text-sm font-medium text-white shadow-md shadow-red-500/25 transition-all hover:shadow-lg hover:shadow-red-500/30 active:scale-[0.98]"
            >
              <CheckCircle className="h-4 w-4" />
              确认处理
            </button>
          </>
        }
      >
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-red-100 text-red-600">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <div>
            <p className="font-medium text-stone-800">
              确定要将「{deletingItem?.name}」清零处理吗？
            </p>
            <p className="mt-2 text-sm text-stone-500">
              此操作将该物资的总数和可用数置为0（软删除），历史借还记录仍保留。
            </p>
          </div>
        </div>
      </Modal>
    </div>
  );
}
