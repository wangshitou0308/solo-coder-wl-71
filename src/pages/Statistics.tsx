import { useMemo, useState } from 'react';
import {
  Cat,
  Scissors,
  CalendarCheck,
  Baby,
  BarChart as BarChartIcon,
  LineChart as LineChartIcon,
  PieChart as PieChartIcon,
  TrendingUp,
  Building2,
  Stethoscope,
  CalendarRange,
  ChevronDown,
  Check,
  Flag,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Cell,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import { format, subMonths, startOfMonth, endOfMonth, isWithinInterval, parseISO, startOfYear, endOfYear } from 'date-fns';
import { useAppStore } from '@/store';
import {
  calculateOverallSterilizationRate,
  getColonyStats,
  isHealthAbnormal,
  round,
} from '@/utils/helpers';
import { cn } from '@/lib/utils';
import { StatCard } from '@/components/ui/StatCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { DataTable } from '@/components/ui/DataTable';
import type { Colony } from '@/types';

type TimeRange = '6m' | '12m' | 'year' | 'custom';

const PIE_COLORS = ['#2D5A3D', '#5E9077', '#8DB59E', '#FF8833', '#FFA566', '#FFC799', '#A65614', '#7F410F', '#B8D3C2', '#E67E22'];

const HEALTH_TYPE_COLORS: Record<string, string> = {
  口炎: '#EF4444',
  外伤: '#F97316',
  寄生虫: '#EAB308',
  呼吸道: '#3B82F6',
  其他: '#8B5CF6',
};

export default function Statistics() {
  const { colonies, cats, tnrRecords, healthRecords, hospitals } = useAppStore();

  const [timeRange, setTimeRange] = useState<TimeRange>('12m');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const today = new Date();

  const { rangeStart, rangeEnd, monthCount } = useMemo(() => {
    switch (timeRange) {
      case '6m':
        return {
          rangeStart: startOfMonth(subMonths(today, 5)),
          rangeEnd: endOfMonth(today),
          monthCount: 6,
        };
      case '12m':
        return {
          rangeStart: startOfMonth(subMonths(today, 11)),
          rangeEnd: endOfMonth(today),
          monthCount: 12,
        };
      case 'year':
        return {
          rangeStart: startOfYear(today),
          rangeEnd: endOfYear(today),
          monthCount: 12,
        };
      case 'custom':
        return {
          rangeStart: customStart ? parseISO(customStart) : startOfMonth(subMonths(today, 5)),
          rangeEnd: customEnd ? parseISO(customEnd) : endOfMonth(today),
          monthCount: 6,
        };
      default:
        return {
          rangeStart: startOfMonth(subMonths(today, 11)),
          rangeEnd: endOfMonth(today),
          monthCount: 12,
        };
    }
  }, [timeRange, customStart, customEnd, today]);

  const totalCats = cats.length;
  const overallSterilizationRate = round(calculateOverallSterilizationRate(cats), 1);
  const totalTnr = tnrRecords.filter((r) => r.status === '已放归').length;
  const totalKittens = cats.filter((c) => c.is_kitten).length;

  const tnrTrendData = useMemo(() => {
    const data = [];
    let currentMonth = startOfMonth(rangeStart);
    const rangeEndMonth = endOfMonth(rangeEnd);

    while (currentMonth <= rangeEndMonth) {
      const mStart = startOfMonth(currentMonth);
      const mEnd = endOfMonth(currentMonth);

      const monthRecords = tnrRecords.filter((r) => {
        const d = parseISO(r.trap_date);
        return isWithinInterval(d, { start: mStart, end: mEnd });
      });

      let maleCount = 0;
      let femaleCount = 0;
      monthRecords.forEach((r) => {
        const cat = cats.find((c) => c.id === r.cat_id);
        if (cat?.gender === '公') maleCount++;
        else if (cat?.gender === '母') femaleCount++;
      });

      data.push({
        name: format(currentMonth, 'MM月'),
        公猫: maleCount,
        母猫: femaleCount,
        合计: monthRecords.length,
      });

      currentMonth = subMonths(currentMonth, -1);
    }
    return data;
  }, [tnrRecords, cats, rangeStart, rangeEnd]);

  const sterilizationTrendData = useMemo(() => {
    const data = [];
    let currentMonth = startOfMonth(rangeStart);
    const rangeEndMonth = endOfMonth(rangeEnd);

    while (currentMonth <= rangeEndMonth) {
      const mEnd = endOfMonth(currentMonth);
      const catsBefore = cats.filter((c) => {
        const d = parseISO(c.first_seen);
        return d <= mEnd;
      });
      const neuteredBefore = catsBefore.filter((c) => {
        if (c.is_neutered) return true;
        const tnrs = tnrRecords.filter(
          (r) => r.cat_id === c.id && r.status === '已放归' && r.release_date
        );
        return tnrs.some((r) => parseISO(r.release_date!) <= mEnd);
      });
      const rate = catsBefore.length === 0 ? 0 : round((neuteredBefore.length / catsBefore.length) * 100, 1);
      data.push({
        name: format(currentMonth, 'MM月'),
        绝育率: rate,
        目标线: 80,
      });

      currentMonth = subMonths(currentMonth, -1);
    }
    return data;
  }, [cats, tnrRecords, rangeStart, rangeEnd]);

  const colonySterilizationData = useMemo(() => {
    return colonies
      .map((colony) => {
        const stats = getColonyStats(colony.id, cats, healthRecords);
        let color: string;
        if (stats.sterilizationRate >= 70) color = '#22C55E';
        else if (stats.sterilizationRate >= 50) color = '#EAB308';
        else color = '#EF4444';
        return {
          name: colony.name,
          绝育率: round(stats.sterilizationRate, 0),
          color,
        };
      })
      .sort((a, b) => a.绝育率 - b.绝育率);
  }, [colonies, cats, healthRecords]);

  const colorPatternData = useMemo(() => {
    const patternMap = new Map<string, number>();
    cats.forEach((c) => {
      patternMap.set(c.color_pattern, (patternMap.get(c.color_pattern) || 0) + 1);
    });
    return Array.from(patternMap.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [cats]);

  const healthAbnormalData = useMemo(() => {
    interface HealthAbnormalRow {
      name: string;
      口炎: number;
      外伤: number;
      寄生虫: number;
      呼吸道: number;
      其他: number;
    }
    const dataMap = new Map<string, HealthAbnormalRow>();
    let currentMonth = startOfMonth(rangeStart);
    const rangeEndMonth = endOfMonth(rangeEnd);

    while (currentMonth <= rangeEndMonth) {
      const monthKey = format(currentMonth, 'MM月');
      dataMap.set(monthKey, {
        name: monthKey,
        口炎: 0,
        外伤: 0,
        寄生虫: 0,
        呼吸道: 0,
        其他: 0,
      });
      currentMonth = subMonths(currentMonth, -1);
    }

    healthRecords.forEach((h) => {
      try {
        const d = parseISO(h.record_date);
        if (!isWithinInterval(d, { start: rangeStart, end: rangeEnd })) return;

        const monthKey = format(d, 'MM月');
        const monthData = dataMap.get(monthKey);
        if (!monthData) return;

        if (h.has_stomatitis && !h.is_resolved) monthData.口炎++;
        if (h.has_injury && !h.is_resolved) monthData.外伤++;
        if (h.has_parasites && !h.is_resolved) monthData.寄生虫++;
        if (h.has_respiratory && !h.is_resolved) monthData.呼吸道++;

        const hasOther =
          (!h.has_stomatitis &&
            !h.has_injury &&
            !h.has_parasites &&
            !h.has_respiratory &&
            !h.is_resolved &&
            h.other_symptoms) ||
          (h.has_diarrhea && !h.is_resolved);
        if (hasOther) monthData.其他++;
      } catch {
        // skip
      }
    });

    return Array.from(dataMap.values());
  }, [healthRecords, rangeStart, rangeEnd]);

  const hospitalTnrData = useMemo(() => {
    const hospitalMap = new Map<string, number>();
    tnrRecords
      .filter((r) => r.hospital_id)
      .forEach((r) => {
        hospitalMap.set(r.hospital_id!, (hospitalMap.get(r.hospital_id!) || 0) + 1);
      });

    return hospitals
      .map((h) => ({
        name: h.name.replace(/宠物医院|动物医院|诊疗中心/g, '').slice(0, 8),
        fullName: h.name,
        手术量: hospitalMap.get(h.id) || 0,
      }))
      .sort((a, b) => b.手术量 - a.手术量);
  }, [tnrRecords, hospitals]);

  const getColonyRating = (stats: {
    sterilizationRate: number;
    kittenCount: number;
    abnormalCount: number;
    totalCats: number;
  }): { rating: 'S' | 'A' | 'B' | 'C'; color: string; bgColor: string } => {
    let score = 0;
    if (stats.sterilizationRate >= 80) score += 3;
    else if (stats.sterilizationRate >= 70) score += 2;
    else if (stats.sterilizationRate >= 50) score += 1;

    if (stats.totalCats > 0) {
      const kittenRatio = stats.kittenCount / stats.totalCats;
      if (kittenRatio <= 0.1) score += 2;
      else if (kittenRatio <= 0.2) score += 1;
    }

    if (stats.abnormalCount === 0) score += 2;
    else if (stats.abnormalCount <= 2) score += 1;

    if (score >= 6) return { rating: 'S', color: 'text-amber-600', bgColor: 'bg-amber-100' };
    if (score >= 4) return { rating: 'A', color: 'text-emerald-600', bgColor: 'bg-emerald-100' };
    if (score >= 2) return { rating: 'B', color: 'text-blue-600', bgColor: 'bg-blue-100' };
    return { rating: 'C', color: 'text-red-600', bgColor: 'bg-red-100' };
  };

  const colonyTableData = useMemo(() => {
    return colonies.map((colony) => {
      const stats = getColonyStats(colony.id, cats, healthRecords);
      const rating = getColonyRating(stats);
      const progressColor =
        stats.sterilizationRate >= 70
          ? 'from-emerald-500 to-green-600'
          : stats.sterilizationRate >= 50
          ? 'from-amber-500 to-orange-600'
          : 'from-red-500 to-rose-600';

      const marks: string[] = [];
      if (colony.is_focus) marks.push('重点关注');
      if (stats.sterilizationRate < 50) marks.push('低绝育率');
      if (stats.abnormalCount > 3) marks.push('健康异常多');
      if (stats.kittenCount > 5) marks.push('幼猫过多');

      return {
        ...colony,
        stats,
        rating,
        progressColor,
        marks,
      };
    });
  }, [colonies, cats, healthRecords]);

  type ColonyTableRow = (typeof colonyTableData)[number];

  const colonyColumns = [
    {
      key: 'name',
      title: '群落名称',
      render: (row: ColonyTableRow) => (
        <div className="flex items-center gap-2">
          <Flag className={cn('h-4 w-4', row.is_focus ? 'text-amber-500' : 'text-stone-400')} />
          <span className="font-medium text-stone-800">{row.name}</span>
        </div>
      ),
    },
    {
      key: 'totalCats',
      title: '猫只数',
      align: 'center' as const,
      render: (row: ColonyTableRow) => (
        <span className="font-semibold text-stone-700">{row.stats.totalCats}</span>
      ),
    },
    {
      key: 'neuteredCount',
      title: '绝育数',
      align: 'center' as const,
      render: (row: ColonyTableRow) => (
        <span className="font-semibold text-primary-600">{row.stats.neuteredCount}</span>
      ),
    },
    {
      key: 'sterilizationRate',
      title: '绝育率',
      width: '180px',
      render: (row: ColonyTableRow) => (
        <ProgressBar
          value={round(row.stats.sterilizationRate, 0)}
          color={row.progressColor}
          showLabel
          label="绝育率"
        />
      ),
    },
    {
      key: 'kittenCount',
      title: '幼猫数',
      align: 'center' as const,
      render: (row: ColonyTableRow) => (
        <span
          className={cn(
            'font-semibold',
            row.stats.kittenCount > 5 ? 'text-red-600' : 'text-stone-700'
          )}
        >
          {row.stats.kittenCount}
        </span>
      ),
    },
    {
      key: 'abnormalCount',
      title: '异常健康数',
      align: 'center' as const,
      render: (row: ColonyTableRow) => (
        <span
          className={cn(
            'font-semibold',
            row.stats.abnormalCount > 3 ? 'text-red-600' : 'text-stone-700'
          )}
        >
          {row.stats.abnormalCount}
        </span>
      ),
    },
    {
      key: 'rating',
      title: '综合评级',
      align: 'center' as const,
      render: (row: ColonyTableRow) => (
        <span
          className={cn(
            'inline-flex h-8 w-8 items-center justify-center rounded-full text-lg font-bold',
            row.rating.bgColor,
            row.rating.color
          )}
        >
          {row.rating.rating}
        </span>
      ),
    },
    {
      key: 'marks',
      title: '标记',
      render: (row: ColonyTableRow) =>
        row.marks.length === 0 ? (
          <span className="text-xs text-stone-400">-</span>
        ) : (
          <div className="flex flex-wrap gap-1">
            {row.marks.map((m, idx) => (
              <StatusBadge
                key={idx}
                status={m}
                type={
                  m === '重点关注'
                    ? 'accent'
                    : m === '低绝育率' || m === '健康异常多' || m === '幼猫过多'
                    ? 'danger'
                    : 'warning'
                }
                className="text-[10px] px-2 py-0.5"
              />
            ))}
          </div>
        ),
    },
  ];

  const timeRangeOptions: { key: TimeRange; label: string }[] = [
    { key: '6m', label: '近6个月' },
    { key: '12m', label: '近12个月' },
    { key: 'year', label: '今年' },
    { key: 'custom', label: '自定义' },
  ];

  const ChartCard = ({
    title,
    icon,
    gradient,
    children,
  }: {
    title: string;
    icon: React.ReactNode;
    gradient: string;
    children: React.ReactNode;
  }) => (
    <div className="rounded-2xl bg-white p-6 shadow-card border border-warm-200/50">
      <div className="flex items-center gap-2 mb-5">
        <div
          className={cn(
            'flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br text-white',
            gradient
          )}
        >
          {icon}
        </div>
        <h2 className="text-lg font-bold text-stone-800">{title}</h2>
      </div>
      <div className="h-64">{children}</div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-stone-800">统计分析</h1>
          <p className="mt-1 text-sm text-stone-500">
            多维度数据洞察，助力TNR项目科学决策
          </p>
        </div>

        <div className="flex items-center gap-3">
          {timeRange === 'custom' && (
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-700 focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
              />
              <span className="text-stone-400">~</span>
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-700 focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
              />
            </div>
          )}

          <div className="relative">
            <button
              onClick={() => setDropdownOpen(!dropdownOpen)}
              className="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-sm font-medium text-stone-700 hover:bg-stone-50"
            >
              <CalendarRange className="h-4 w-4 text-primary-500" />
              {timeRangeOptions.find((o) => o.key === timeRange)?.label || '时间范围'}
              <ChevronDown
                className={cn(
                  'h-4 w-4 text-stone-400 transition-transform',
                  dropdownOpen && 'rotate-180'
                )}
              />
            </button>
            {dropdownOpen && (
              <div className="absolute right-0 z-20 mt-2 w-40 rounded-xl border border-stone-200 bg-white p-2 shadow-lg">
                {timeRangeOptions.map((opt) => (
                  <button
                    key={opt.key}
                    onClick={() => {
                      setTimeRange(opt.key);
                      setDropdownOpen(false);
                    }}
                    className={cn(
                      'flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors',
                      timeRange === opt.key
                        ? 'bg-primary-50 text-primary-700'
                        : 'text-stone-600 hover:bg-stone-50'
                    )}
                  >
                    <span
                      className={cn(
                        'flex h-4 w-4 items-center justify-center rounded border',
                        timeRange === opt.key
                          ? 'border-primary-500 bg-primary-500 text-white'
                          : 'border-stone-300 bg-white'
                      )}
                    >
                      {timeRange === opt.key && <Check className="h-3 w-3" />}
                    </span>
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="猫只总数"
          value={totalCats}
          change={round((totalCats / Math.max(totalCats - 5, 1) - 1) * 100, 1)}
          icon={<Cat className="h-6 w-6" />}
          gradient="from-primary-500 to-primary-700"
        />
        <StatCard
          title="整体绝育率"
          value={`${overallSterilizationRate}%`}
          icon={<Scissors className="h-6 w-6" />}
          gradient="from-accent-500 to-primary-600"
        />
        <StatCard
          title="累计TNR数"
          value={totalTnr}
          icon={<CalendarCheck className="h-6 w-6" />}
          gradient="from-primary-700 to-primary-900"
        />
        <StatCard
          title="幼猫总数"
          value={totalKittens}
          change={-5.2}
          icon={<Baby className="h-6 w-6" />}
          gradient="from-primary-400 to-primary-600"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ChartCard
          title="TNR月度趋势"
          icon={<BarChartIcon className="h-4.5 w-4.5" />}
          gradient="from-primary-500 to-primary-600"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={tnrTrendData}
              margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" vertical={false} />
              <XAxis
                dataKey="name"
                tick={{ fill: '#78716C', fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: '#78716C', fontSize: 12 }}
                axisLine={false}
                tickLine={false}
                allowDecimals={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#fff',
                  border: '1px solid #E7E5E4',
                  borderRadius: '12px',
                  boxShadow: '0 4px 16px rgba(45, 90, 61, 0.08)',
                }}
              />
              <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: '12px' }} />
              <Bar dataKey="公猫" stackId="a" fill="#3B82F6" radius={[0, 0, 0, 0]} />
              <Bar
                dataKey="母猫"
                stackId="a"
                fill="#EC4899"
                radius={[6, 6, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="绝育率趋势"
          icon={<LineChartIcon className="h-4.5 w-4.5" />}
          gradient="from-accent-500 to-primary-500"
        >
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={sterilizationTrendData}
              margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" vertical={false} />
              <XAxis
                dataKey="name"
                tick={{ fill: '#78716C', fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: '#78716C', fontSize: 12 }}
                axisLine={false}
                tickLine={false}
                domain={[0, 100]}
                unit="%"
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#fff',
                  border: '1px solid #E7E5E4',
                  borderRadius: '12px',
                  boxShadow: '0 4px 16px rgba(45, 90, 61, 0.08)',
                }}
                formatter={(value: number) => [`${value}%`, '绝育率']}
              />
              <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: '12px' }} />
              <ReferenceLine
                y={80}
                stroke="#EF4444"
                strokeDasharray="5 5"
                label={{ value: '目标 80%', fill: '#EF4444', fontSize: 11, position: 'right' }}
              />
              <Line
                type="monotone"
                dataKey="绝育率"
                stroke="#E67E22"
                strokeWidth={3}
                dot={{ fill: '#fff', stroke: '#E67E22', strokeWidth: 2, r: 5 }}
                activeDot={{ r: 7, fill: '#E67E22' }}
              />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="群落绝育率对比"
          icon={<TrendingUp className="h-4.5 w-4.5" />}
          gradient="from-primary-400 to-primary-600"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={colonySterilizationData}
              layout="vertical"
              margin={{ top: 5, right: 20, left: 5, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" horizontal={false} />
              <XAxis
                type="number"
                domain={[0, 100]}
                unit="%"
                tick={{ fill: '#78716C', fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                type="category"
                dataKey="name"
                tick={{ fill: '#78716C', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                width={90}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#fff',
                  border: '1px solid #E7E5E4',
                  borderRadius: '12px',
                  boxShadow: '0 4px 16px rgba(45, 90, 61, 0.08)',
                }}
                formatter={(value: number) => [`${value}%`, '绝育率']}
              />
              <Bar dataKey="绝育率" radius={[0, 6, 6, 0]} barSize={20}>
                {colonySterilizationData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="花色分布"
          icon={<PieChartIcon className="h-4.5 w-4.5" />}
          gradient="from-accent-400 to-primary-600"
        >
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={colorPatternData}
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={85}
                paddingAngle={3}
                dataKey="value"
                stroke="#fff"
                strokeWidth={2}
                label={({ name, percent }) =>
                  `${name} ${(percent * 100).toFixed(0)}%`
                }
                labelLine={{ stroke: '#A8A29E', strokeWidth: 1 }}
              >
                {colorPatternData.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={PIE_COLORS[index % PIE_COLORS.length]}
                  />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: '#fff',
                  border: '1px solid #E7E5E4',
                  borderRadius: '12px',
                  boxShadow: '0 4px 16px rgba(45, 90, 61, 0.08)',
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="健康异常类型分布"
          icon={<Stethoscope className="h-4.5 w-4.5" />}
          gradient="from-red-400 to-red-600"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={healthAbnormalData}
              margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" vertical={false} />
              <XAxis
                dataKey="name"
                tick={{ fill: '#78716C', fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: '#78716C', fontSize: 12 }}
                axisLine={false}
                tickLine={false}
                allowDecimals={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#fff',
                  border: '1px solid #E7E5E4',
                  borderRadius: '12px',
                  boxShadow: '0 4px 16px rgba(45, 90, 61, 0.08)',
                }}
              />
              <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: '12px' }} />
              <Bar
                dataKey="口炎"
                stackId="a"
                fill={HEALTH_TYPE_COLORS.口炎}
              />
              <Bar
                dataKey="外伤"
                stackId="a"
                fill={HEALTH_TYPE_COLORS.外伤}
              />
              <Bar
                dataKey="寄生虫"
                stackId="a"
                fill={HEALTH_TYPE_COLORS.寄生虫}
              />
              <Bar
                dataKey="呼吸道"
                stackId="a"
                fill={HEALTH_TYPE_COLORS.呼吸道}
              />
              <Bar
                dataKey="其他"
                stackId="a"
                fill={HEALTH_TYPE_COLORS.其他}
                radius={[6, 6, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="医院TNR手术量排行"
          icon={<Building2 className="h-4.5 w-4.5" />}
          gradient="from-primary-500 to-primary-700"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={hospitalTnrData}
              margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" vertical={false} />
              <XAxis
                dataKey="name"
                tick={{ fill: '#78716C', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                interval={0}
              />
              <YAxis
                tick={{ fill: '#78716C', fontSize: 12 }}
                axisLine={false}
                tickLine={false}
                allowDecimals={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#fff',
                  border: '1px solid #E7E5E4',
                  borderRadius: '12px',
                  boxShadow: '0 4px 16px rgba(45, 90, 61, 0.08)',
                }}
                formatter={(value: number, _name, props) => [
                  value,
                  props.payload?.fullName || '手术量',
                ]}
              />
              <Bar dataKey="手术量" radius={[6, 6, 0, 0]} barSize={40}>
                {hospitalTnrData.map((_entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={index === 0 ? '#2D5A3D' : index === 1 ? '#5E9077' : '#8DB59E'}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-soft">
        <div className="mb-5 flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary-500 to-accent-500 text-white">
            <TrendingUp className="h-4.5 w-4.5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-stone-800">群落综合评分表</h2>
            <p className="text-xs text-stone-500 mt-0.5">
              基于绝育率、幼猫比例、健康状况等多维度综合评估（S/A/B/C 四级）
            </p>
          </div>
          <div className="ml-auto flex items-center gap-3 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-full bg-amber-400"></span>
              <span className="text-stone-500">S级 优秀</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-full bg-emerald-500"></span>
              <span className="text-stone-500">A级 良好</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-full bg-blue-500"></span>
              <span className="text-stone-500">B级 一般</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-full bg-red-500"></span>
              <span className="text-stone-500">C级 待改善</span>
            </div>
          </div>
        </div>
        <DataTable columns={colonyColumns} data={colonyTableData} emptyText="暂无群落数据" />
      </div>
    </div>
  );
}
