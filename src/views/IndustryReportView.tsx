import React, { useState, useMemo, useEffect } from 'react';
import { IndustryRow } from '../types';
import { TEAM_LIST } from '../services/dataAggregator';
import { exportIndustryMatrixToExcel } from '../services/excelExporter';
import { SearchableSelect } from '../components/SearchableSelect';
import {
  Download,
  Search,
  ChevronRight,
  BarChart3
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';

interface IndustryReportViewProps {
  industrySummary: IndustryRow[];
  onDrillDownIndustry: (industryName: string) => void;
}

const CATEGORY_GROUPS = [
  { id: 'ALL', label: 'Tất Cả Ngành Nghề' },
  { id: 'FUEL', label: 'Xăng Dầu & LPG', match: ['lpg', 'xăng dầu'] },
  { id: 'AGRI', label: 'Nông Nghiệp & BVTV', match: ['phân bón', 'bvtv', 'vật tư nông nghiệp', 'thú y', 'thức ăn'] },
  { id: 'FOOD', label: 'Thực Phẩm & Đồ Uống', match: ['thực phẩm', 'rượu', 'bia', 'thuốc lá', 'sữa', 'dầu thực vật', 'bánh', 'bột', 'bún'] },
  { id: 'MED', label: 'Y Dược & Mỹ Phẩm', match: ['tân dược', 'đông y', 'mỹ phẫm', 'mỹ phẩm'] },
  { id: 'CONSUMER', label: 'Hàng Tiêu Dùng & Dịch Vụ', match: ['đồng hồ', 'mắt kính', 'quần áo', 'điện thoại', 'điện gia dụng', 'lưu trú', 'ăn uống', 'vàng', 'vi tính'] },
  { id: 'AUTO', label: 'Cơ Khí & Phương Tiện', match: ['vật tư đồ sắt', 'vật liệu xây dựng', 'điện máy', 'nội thất', 'phụ tùng', 'xe'] }
];

export const IndustryReportView: React.FC<IndustryReportViewProps> = ({
  industrySummary,
  onDrillDownIndustry
}) => {
  const [search, setSearch] = useState('');
  const [selectedGroup, setSelectedGroup] = useState('ALL');
  const [selectedIndustryName, setSelectedIndustryName] = useState<string>('ALL');

  // Keep selected industry synchronized with industrySummary
  const tccnRow = useMemo(
    () => industrySummary.find(i => i.name === 'TCCN') || industrySummary[2] || industrySummary[0] || null,
    [industrySummary]
  );

  const selectedIndustry = useMemo<IndustryRow | null>(() => {
    if (selectedIndustryName === 'ALL') return tccnRow;
    return industrySummary.find(i => i.name === selectedIndustryName) || tccnRow;
  }, [industrySummary, selectedIndustryName, tccnRow]);

  // Reset if selected name disappears after new Excel load
  useEffect(() => {
    if (selectedIndustryName !== 'ALL' && !industrySummary.some(i => i.name === selectedIndustryName)) {
      setSelectedIndustryName('ALL');
    }
  }, [industrySummary, selectedIndustryName]);

  // Options for SearchableSelect dropdown
  const industryOptions = useMemo(() => {
    return industrySummary
      .filter(item => item.name !== 'TCCN')
      .map(item => ({
        value: item.name,
        label: `${item.code ? `[${item.code}] ` : ''}${item.name.trim()} (${item.total.toLocaleString('vi-VN')} cơ sở)`
      }));
  }, [industrySummary]);

  // Filter items for matrix table
  const filteredRows = industrySummary.filter(item => {
    if (item.isCategoryHeader) return true;

    if (search.trim()) {
      const q = search.toLowerCase();
      const matchName = item.name.toLowerCase().includes(q);
      const matchCode = item.code.toLowerCase().includes(q);
      if (!matchName && !matchCode) return false;
    }

    if (selectedGroup !== 'ALL') {
      const group = CATEGORY_GROUPS.find(g => g.id === selectedGroup);
      if (group && group.match) {
        const itemLower = item.name.toLowerCase();
        const match = group.match.some(keyword => itemLower.includes(keyword));
        if (!match) return false;
      }
    }

    return true;
  });

  // Selected industry chart data
  const chartData = selectedIndustry
    ? TEAM_LIST.map(t => ({
        team: t,
        count: selectedIndustry.teams[t] || 0
      }))
    : [];

  const isTotalAll = !selectedIndustry || selectedIndustry.name === 'TCCN';

  const handleSelectGroup = (groupId: string) => {
    setSelectedGroup(groupId);
    if (groupId === 'ALL') {
      setSelectedIndustryName('ALL');
      return;
    }
    const group = CATEGORY_GROUPS.find(g => g.id === groupId);
    if (group && group.match) {
      const matchingIndustries = industrySummary.filter(item => {
        if (item.isCategoryHeader) return false;
        const itemLower = item.name.toLowerCase();
        return group.match!.some(keyword => itemLower.includes(keyword));
      });
      if (matchingIndustries.length > 0) {
        const currentStillMatches = matchingIndustries.some(i => i.name === selectedIndustryName);
        if (!currentStillMatches) {
          // Pick the top industry in that group so the chart updates immediately
          const topInGroup = [...matchingIndustries].sort((a, b) => b.total - a.total)[0];
          setSelectedIndustryName(topInGroup.name);
        }
      }
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Top Banner & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-300">
              Tổng Hợp Động Theo Từng Đội (D2 - D12)
            </span>
            <span className="text-xs text-slate-500">Phân loại theo ngành nghề & Đội QLTT</span>
          </div>
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white mt-1">
            Báo Cáo Tổng Hợp Cơ Sở Kinh Doanh Theo Ngành Nghề
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => exportIndustryMatrixToExcel(industrySummary)}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition-all"
          >
            <Download className="h-4 w-4" />
            <span>Xuất Excel Biểu Mẫu BC</span>
          </button>
        </div>
      </div>

      {/* Selected Industry Chart Spotlight */}
      {selectedIndustry && (
        <div className="rounded-xl border border-blue-200 dark:border-blue-900/50 bg-gradient-to-r from-blue-50/70 via-indigo-50/40 to-white dark:from-slate-900 dark:to-slate-850 p-5 shadow-sm">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-4">
            <div className="space-y-2 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-extrabold px-2 py-0.5 rounded bg-blue-600 text-white">
                  {selectedIndustry.code ? `Mã ${selectedIndustry.code}` : isTotalAll ? 'Tổng hợp' : 'Phân loại'}
                </span>
                <h3 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <BarChart3 className="h-4 w-4 text-blue-600" />
                  <span>
                    {isTotalAll ? 'Tất cả cơ sở kinh doanh (Toàn tỉnh)' : `Ngành: ${selectedIndustry.name.trim()}`}
                  </span>
                </h3>
              </div>
              <p className="text-xs text-slate-500">
                Tổng cộng toàn tỉnh:{' '}
                <span className="font-extrabold text-blue-600 dark:text-blue-400 text-sm">
                  {selectedIndustry.total.toLocaleString('vi-VN')}
                </span>{' '}
                cơ sở
              </p>
            </div>

            {/* Prominent Searchable Industry Selector */}
            <div className="flex flex-col sm:flex-row sm:items-end gap-3 w-full lg:w-auto">
              <SearchableSelect
                label="Chọn ngành nghề xem biểu đồ:"
                options={industryOptions}
                value={selectedIndustryName}
                onChange={val => setSelectedIndustryName(val)}
                allLabel={`Tất cả ngành nghề (${(tccnRow?.total || 0).toLocaleString('vi-VN')} cơ sở)`}
                placeholder="Gõ tên ngành (Xăng dầu, LPG, Sữa...)"
                className="w-full sm:w-72"
              />

              {selectedIndustry.name !== 'Tổ chức' && selectedIndustry.name !== 'Cá nhân' && (
                <button
                  onClick={() => onDrillDownIndustry(isTotalAll ? 'ALL' : selectedIndustry.name.trim())}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-blue-600 hover:bg-blue-700 text-white shadow-sm transition-colors shrink-0 cursor-pointer"
                >
                  <span>
                    {isTotalAll
                      ? `Xem danh bạ (${selectedIndustry.total.toLocaleString('vi-VN')} cơ sở)`
                      : `Xem danh sách ${selectedIndustry.total.toLocaleString('vi-VN')} cơ sở`}
                  </span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart key={selectedIndustry.name} data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                <XAxis dataKey="team" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip
                  formatter={(val: any) => [`${val} cơ sở`, isTotalAll ? 'Tổng cơ sở' : selectedIndustry.name]}
                  contentStyle={{ backgroundColor: '#1e293b', color: '#fff', borderRadius: '8px', border: 'none' }}
                />
                <Bar dataKey="count" fill="#2563eb" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="flex flex-col md:flex-row gap-3 items-center justify-between bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
        {/* Search */}
        <div className="relative w-full md:w-72">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Tìm kiếm ngành nghề trong bảng..."
            className="w-full pl-9 pr-4 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
          />
        </div>

        {/* Category Group Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto pb-1 md:pb-0 scrollbar-none">
          {CATEGORY_GROUPS.map(g => (
            <button
              key={g.id}
              onClick={() => handleSelectGroup(g.id)}
              className={`whitespace-nowrap px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                selectedGroup === g.id
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>
      </div>

      {/* Matrix Table */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
        <div className="px-4 py-2 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 flex items-center justify-between">
          <span>Nhấp vào một dòng ngành nghề bất kỳ để xem biểu đồ phân bổ theo Đội ở phía trên</span>
          <span className="font-semibold text-blue-600 dark:text-blue-400">{filteredRows.length} mục</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-b border-slate-200 dark:border-slate-700">
                <th className="py-3 px-3 font-bold w-12 text-center">STT</th>
                <th className="py-3 px-4 font-bold min-w-[220px]">Ngành Nghề Kinh Doanh</th>
                {TEAM_LIST.map(t => (
                  <th key={t} className="py-3 px-2.5 font-bold text-center w-16">
                    {t}
                  </th>
                ))}
                <th className="py-3 px-3 font-extrabold text-right w-20 bg-blue-50 dark:bg-blue-950/40 text-blue-900 dark:text-blue-200">
                  Tổng
                </th>
                <th className="py-3 px-2 text-center w-16">Xem</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredRows.map((row, idx) => {
                const isSelected = selectedIndustry?.name === row.name;
                const isHeader = row.isCategoryHeader;

                return (
                  <tr
                    key={idx}
                    onClick={() => setSelectedIndustryName(row.name === 'TCCN' ? 'ALL' : row.name)}
                    className={`transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-blue-50/90 dark:bg-blue-950/50 ring-1 ring-inset ring-blue-300 dark:ring-blue-700'
                        : isHeader
                        ? 'bg-slate-50 dark:bg-slate-850 font-bold text-slate-900 dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <td className="py-2.5 px-3 text-center text-slate-500 font-mono">
                      {row.code || (isHeader ? '' : idx + 1)}
                    </td>
                    <td className="py-2.5 px-4 font-medium text-slate-900 dark:text-white">
                      <span className={isHeader ? 'font-extrabold text-blue-600 dark:text-blue-400' : ''}>
                        {row.name}
                      </span>
                    </td>
                    {TEAM_LIST.map(t => {
                      const count = row.teams[t] || 0;
                      return (
                        <td
                          key={t}
                          className={`py-2.5 px-2 text-center font-mono ${
                            count > 0 ? 'text-slate-800 dark:text-slate-200 font-semibold' : 'text-slate-300 dark:text-slate-700'
                          }`}
                        >
                          {count > 0 ? count.toLocaleString('vi-VN') : '-'}
                        </td>
                      );
                    })}
                    <td className="py-2.5 px-3 text-right font-extrabold font-mono text-blue-600 dark:text-blue-400 bg-blue-50/30 dark:bg-blue-950/20">
                      {row.total.toLocaleString('vi-VN')}
                    </td>
                    <td className="py-2.5 px-2 text-center">
                      {!isHeader && row.total > 0 && (
                        <button
                          onClick={e => {
                            e.stopPropagation();
                            onDrillDownIndustry(row.name.trim());
                          }}
                          className="p-1 rounded text-blue-600 hover:bg-blue-100 dark:hover:bg-blue-900/50"
                          title="Xem danh sách cơ sở"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
