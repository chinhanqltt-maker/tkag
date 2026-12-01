import { Facility, FilterState, TeamStats, OfficerStats, DuplicateGroup, IndustryRow } from '../types';
import { decryptCccd, hashCccd } from '../utils/cccdCrypto';

export const TEAM_LIST = [
  'Đội 2', 'Đội 3', 'Đội 4', 'Đội 5', 'Đội 6',
  'Đội 7', 'Đội 8', 'Đội 9', 'Đội 10', 'Đội 11', 'Đội 12'
];

export const STANDARD_INDUSTRIES = [
  { code: '1', name: 'LPG', match: ['lpg', 'khí dầu mỏ hóa lỏng', 'gas'] },
  { code: '2', name: 'Xăng dầu', match: ['xăng dầu', 'dầu mỏ', 'xăng'] },
  { code: '3', name: 'Phân bón', match: ['phân bón'] },
  { code: '4', name: 'Thuốc BVTV', match: ['thuốc bvtv', 'bảo vệ thực vật'] },
  { code: '5', name: 'Vật tư nông nghiệp', match: ['vật tư nông nghiệp'] },
  { code: '8', name: 'Thực phẩm Công Thương', match: ['thực phẩm công thương', 'thực phẩm công thương quản lý'] },
  { code: '6.1', name: 'Rượu', match: ['rượu'] },
  { code: '6.2', name: 'Bia, nước giải khát.', match: ['bia, nước giải khát', 'bia, nướt giải khát', 'bia', 'nước giải khát'] },
  { code: '7', name: 'Thuốc lá', match: ['thuốc lá'] },
  { code: '8.1', name: 'Sữa', match: ['sữa'] },
  { code: '8.2', name: 'Dầu thực vật', match: ['dầu thực vật'] },
  { code: '8.3', name: 'Bột, tinh bột', match: ['bột, tinh bột', 'bột'] },
  { code: '8.4', name: 'Bánh, mứt, kẹo', match: ['bánh, mứt, kẹo'] },
  { code: '', name: 'Sản xuất bánh kẹo', match: ['sản xuất bánh kẹo'] },
  { code: '', name: 'Sản xuất bánh phở, bún', match: ['sản xuất bánh phở, bún', 'bánh phở, bún'] },
  { code: '9', name: 'Tân dược', match: ['tân dược', 'thuốc tây', 'dược phẩm'] },
  { code: '10', name: 'Đông y', match: ['đông y', 'thuốc bắc', 'thuốc nam'] },
  { code: '11', name: 'Thuốc thú y gia súc', match: ['thuốc thú y gia súc'] },
  { code: '12', name: 'Thức ăn gia súc, gia cầm', match: ['thức ăn gia súc, gia cầm'] },
  { code: '13', name: 'Thuốc thú y thủy sản', match: ['thuốc thú y thủy sản'] },
  { code: '14', name: 'Thức ăn thủy sản', match: ['thức ăn thủy sản'] },
  { code: '15', name: 'Mỹ phẩm', match: ['mỹ phẩm', 'mỹ phẫm'] },
  { code: '16', name: 'Đồng hồ', match: ['đồng hồ'] },
  { code: '17', name: 'Mắt kính', match: ['mắt kính'] },
  { code: '18', name: 'Quần áo', match: ['quần áo', 'may mặc'] },
  { code: '19', name: 'Điện thoại', match: ['điện thoại'] },
  { code: '20', name: 'Điện gia dụng', match: ['điện gia dụng'] },
  { code: '21', name: 'Vật liệu xây dựng', match: ['vật liệu xây dựng'] },
  { code: '22', name: 'Dịch vụ lưu trú (Khách sạn)', match: ['khách sạn'] },
  { code: '23', name: 'Dịch vụ lưu trú (Nhà trọ)', match: ['nhà trọ', 'nhà nghỉ'] },
  { code: '24', name: 'Dịch vụ ăn uống', match: ['ăn uống', 'nhà hàng', 'quán ăn'] },
  { code: '25', name: 'Vật tư đồ sắt', match: ['vật tư đồ sắt', 'đồ sắt'] },
  { code: '26', name: 'Điện máy', match: ['điện máy'] },
  { code: '27', name: 'Trang trí nội thất', match: ['trang trí nội thất', 'nội thất'] },
  { code: '28', name: 'Phụ tùng ô tô', match: ['phụ tùng oto', 'phụ tùng ô tô'] },
  { code: '29', name: 'Phụ tùng xe máy', match: ['phụ tùng honda', 'phụ tùng xe máy', 'phụ tùng mô tô'] },
  { code: '30', name: 'Xe máy', match: ['xe máy', 'xe mô tô'] },
  { code: '31', name: 'Xe ô tô', match: ['xe oto', 'xe ô tô'] },
  { code: '32', name: 'Vàng, bạc', match: ['vàng, bạc', 'vàng bạc', 'vàng'] },
  { code: '33', name: 'Vi tính', match: ['vi tính', 'máy tính'] },
];

export function buildIndustrySummary(facilities: Facility[]): IndustryRow[] {
  const result: IndustryRow[] = [];

  // 1. Tổ chức
  const toChucRow: IndustryRow = { row: 7, code: '', name: 'Tổ chức', isCategoryHeader: true, teams: {}, total: 0 };
  // 2. Cá nhân
  const caNhanRow: IndustryRow = { row: 8, code: '', name: 'Cá nhân', isCategoryHeader: true, teams: {}, total: 0 };
  // 3. TCCN (Tổng cơ sở)
  const tccnRow: IndustryRow = { row: 9, code: '', name: 'TCCN', isCategoryHeader: true, teams: {}, total: 0 };

  TEAM_LIST.forEach(t => {
    toChucRow.teams[t] = 0;
    caNhanRow.teams[t] = 0;
    tccnRow.teams[t] = 0;
  });

  facilities.forEach(f => {
    const t = f.team;
    if (f.facilityType === 'Tổ chức') {
      toChucRow.teams[t] = (toChucRow.teams[t] || 0) + 1;
      toChucRow.total++;
    } else {
      caNhanRow.teams[t] = (caNhanRow.teams[t] || 0) + 1;
      caNhanRow.total++;
    }
    tccnRow.teams[t] = (tccnRow.teams[t] || 0) + 1;
    tccnRow.total++;
  });

  result.push(toChucRow);
  result.push(caNhanRow);
  result.push(tccnRow);

  // 4. Các ngành nghề
  STANDARD_INDUSTRIES.forEach((ind, idx) => {
    const rowObj: IndustryRow = {
      row: 10 + idx,
      code: ind.code,
      name: ind.name,
      isCategoryHeader: false,
      teams: {},
      total: 0
    };

    TEAM_LIST.forEach(t => { rowObj.teams[t] = 0; });

    facilities.forEach(f => {
      const hasInd = (f.industries || []).some(item => {
        const iLower = item.toLowerCase();
        return ind.match.some(m => iLower.includes(m)) || iLower.includes(ind.name.toLowerCase());
      });

      if (hasInd) {
        rowObj.teams[f.team] = (rowObj.teams[f.team] || 0) + 1;
        rowObj.total++;
      }
    });

    result.push(rowObj);
  });

  return result;
}

export function removeVietnameseAccents(str: string): string {
  if (!str) return '';
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

export function filterFacilities(
  facilities: Facility[],
  filter: FilterState,
  adminPassword: string | null = null
): Facility[] {
  const searchLower = filter.search.trim().toLowerCase();
  const searchTokens = searchLower ? searchLower.split(/\s+/).filter(Boolean) : [];
  const tokenHashes = searchTokens.map(t => {
    const cleanDigits = t.replace(/\D/g, '');
    return cleanDigits.length >= 8 ? hashCccd(cleanDigits) : '';
  });

  return facilities.filter(item => {
    // 1. Team filter
    if (filter.team !== 'ALL' && item.team !== filter.team) {
      return false;
    }

    // 2. Type filter
    if (filter.facilityType !== 'ALL' && item.facilityType !== filter.facilityType) {
      return false;
    }

    // 3. Industry filter
    if (filter.industry !== 'ALL') {
      const targetLower = filter.industry.toLowerCase();
      const std = STANDARD_INDUSTRIES.find(
        s => s.name.toLowerCase() === targetLower || s.match.some(m => m === targetLower)
      );
      const matchInd = item.industries.some(ind => {
        const iLower = ind.toLowerCase();
        if (iLower.includes(targetLower)) return true;
        if (std) {
          return std.match.some(m => iLower.includes(m)) || iLower.includes(std.name.toLowerCase());
        }
        return false;
      });
      if (!matchInd) return false;
    }

    // 4. Ward / Administrative unit
    if (filter.ward !== 'ALL') {
      const w = (item.ward || '').toLowerCase();
      if (!w.includes(filter.ward.toLowerCase())) return false;
    }

    // 5. Survey week
    if (filter.surveyWeek !== 'ALL') {
      const wNum = parseInt(filter.surveyWeek, 10);
      if (item.surveyWeek !== wNum) return false;
    }

    // 6. Survey type (Mới / Lại)
    if (filter.surveyType !== 'ALL') {
      const st = (item.surveyType || '').toLowerCase();
      if (filter.surveyType === 'Mới' && !st.includes('mới')) return false;
      if (filter.surveyType === 'Lại' && !st.includes('lại')) return false;
    }

    // 7. Status
    if (filter.status !== 'ALL') {
      if (item.status !== filter.status) return false;
    }

    // 8. Officer
    if (filter.officer !== 'ALL') {
      const offArea = (item.officerArea || '').toLowerCase();
      const offInput = (item.officerInput || '').toLowerCase();
      const targetOff = filter.officer.toLowerCase();
      if (!offArea.includes(targetOff) && !offInput.includes(targetOff)) return false;
    }

    // 9. Smart Multi-token & Unaccented Search
    if (searchTokens.length > 0) {
      const decryptedCccd = adminPassword ? decryptCccd(item.cccd, adminPassword) : '';
      const rawText = [
        item.registeredName || '',
        item.signboardName || '',
        item.representative || '',
        item.mst || '',
        decryptedCccd,
        item.phone || '',
        item.fullAddress || '',
        item.ward || '',
        item.team || '',
        item.bLicenseNo || '',
        item.businessLines || '',
        item.officerArea || '',
        item.officerInput || '',
        (item.industries || []).join(' ')
      ].join(' ').toLowerCase();

      const normalizedText = removeVietnameseAccents(rawText);

      const allTokensMatch = searchTokens.every((token, idx) => {
        const tokenNormalized = removeVietnameseAccents(token);
        const hashMatch = Boolean(tokenHashes[idx] && item.cccdHash && item.cccdHash === tokenHashes[idx]);
        return hashMatch || rawText.includes(token) || normalizedText.includes(tokenNormalized);
      });

      if (!allTokensMatch) return false;
    }

    return true;
  });
}

export function calculateOverviewKPIs(facilities: Facility[]) {
  const total = facilities.length;
  let toChuc = 0;
  let caNhan = 0;
  let active = 0;
  let hasMST = 0;
  let hasCCCD = 0;
  let hasPhone = 0;

  const teamDistribution: Record<string, number> = {};
  const industryCounts: Record<string, number> = {};
  const wardCounts: Record<string, number> = {};

  TEAM_LIST.forEach(t => { teamDistribution[t] = 0; });

  for (let i = 0; i < total; i++) {
    const f = facilities[i];
    if (f.facilityType === 'Tổ chức') toChuc++;
    else caNhan++;

    if (f.status === 'Đang hoạt động' || !f.status) active++;
    if (f.mst) hasMST++;
    if (f.cccd) hasCCCD++;
    if (f.phone) hasPhone++;

    if (f.team) {
      teamDistribution[f.team] = (teamDistribution[f.team] || 0) + 1;
    }

    if (f.ward) {
      const cleanWard = f.ward.replace(/^(phường|xã|thị trấn)\s+/i, '').trim();
      if (cleanWard) wardCounts[cleanWard] = (wardCounts[cleanWard] || 0) + 1;
    }

    if (f.industries && f.industries.length > 0) {
      f.industries.forEach(ind => {
        const cleanInd = ind.replace(/^[0-9\.\s]+/, '').trim();
        industryCounts[cleanInd] = (industryCounts[cleanInd] || 0) + 1;
      });
    }
  }

  // Top 10 industries
  const topIndustries = Object.entries(industryCounts)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  // Top 10 wards
  const topWards = Object.entries(wardCounts)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  // Team comparison array
  const teamComparison = TEAM_LIST.map(teamName => ({
    team: teamName,
    count: teamDistribution[teamName] || 0
  }));

  return {
    total,
    toChuc,
    caNhan,
    active,
    inactive: total - active,
    hasMST,
    hasCCCD,
    hasPhone,
    teamComparison,
    topIndustries,
    topWards
  };
}

export function calculateTeamStats(facilities: Facility[]): TeamStats[] {
  const result: Record<string, TeamStats> = {};

  TEAM_LIST.forEach(t => {
    result[t] = {
      teamName: t,
      totalFacilities: 0,
      toChuc: 0,
      caNhan: 0,
      activeFacilities: 0,
      totalSurveys: 0,
      newSurveys: 0,
      reSurveys: 0,
      topIndustries: [],
      officers: []
    };
  });

  const indByTeam: Record<string, Record<string, number>> = {};
  const offByTeam: Record<string, Set<string>> = {};

  TEAM_LIST.forEach(t => {
    indByTeam[t] = {};
    offByTeam[t] = new Set();
  });

  facilities.forEach(f => {
    const t = f.team;
    if (!result[t]) return;

    result[t].totalFacilities++;
    if (f.facilityType === 'Tổ chức') result[t].toChuc++;
    else result[t].caNhan++;

    if (f.status === 'Đang hoạt động' || !f.status) result[t].activeFacilities++;

    if (f.surveyType) {
      result[t].totalSurveys++;
      if (f.surveyType.toLowerCase().includes('mới')) result[t].newSurveys++;
      if (f.surveyType.toLowerCase().includes('lại')) result[t].reSurveys++;
    }

    if (f.officerArea) {
      f.officerArea.split(/[\n,;]+/).forEach(name => {
        const clean = name.trim();
        if (clean) offByTeam[t].add(clean);
      });
    }

    f.industries.forEach(ind => {
      indByTeam[t][ind] = (indByTeam[t][ind] || 0) + 1;
    });
  });

  return TEAM_LIST.map(t => {
    const item = result[t];
    item.officers = Array.from(offByTeam[t]);
    item.topIndustries = Object.entries(indByTeam[t])
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
    return item;
  });
}

export function calculateOfficerStats(facilities: Facility[]): OfficerStats[] {
  const map: Record<string, OfficerStats> = {};

  facilities.forEach(f => {
    // Officer Area
    if (f.officerArea) {
      f.officerArea.split(/[\n,;]+/).forEach(rawName => {
        const name = rawName.trim();
        if (!name) return;
        const key = `${name}_${f.team}`;
        if (!map[key]) {
          map[key] = {
            name,
            team: f.team,
            role: 'Quản lý địa bàn',
            facilityCount: 0,
            wards: [],
            surveyCount: 0
          };
        }
        map[key].facilityCount++;
        if (f.ward && !map[key].wards.includes(f.ward)) {
          map[key].wards.push(f.ward);
        }
        if (f.surveyType) map[key].surveyCount++;
      });
    }

    // Officer Input
    if (f.officerInput) {
      f.officerInput.split(/[\n,;]+/).forEach(rawName => {
        const name = rawName.trim();
        if (!name) return;
        const key = `${name}_${f.team}`;
        if (!map[key]) {
          map[key] = {
            name,
            team: f.team,
            role: 'Nhập liệu',
            facilityCount: 0,
            wards: [],
            surveyCount: 0
          };
        } else if (map[key].role === 'Quản lý địa bàn') {
          map[key].role = 'Cả hai';
        }
      });
    }
  });

  return Object.values(map).sort((a, b) => b.facilityCount - a.facilityCount);
}

export function findDuplicates(facilities: Facility[]): DuplicateGroup[] {
  const mstMap: Record<string, Facility[]> = {};
  const cccdMap: Record<string, Facility[]> = {};
  const phoneMap: Record<string, Facility[]> = {};

  facilities.forEach(f => {
    if (f.mst && f.mst.length > 5) {
      mstMap[f.mst] = mstMap[f.mst] || [];
      mstMap[f.mst].push(f);
    }
    const cccdKey = f.cccdHash || (f.cccd && !f.cccd.startsWith('ENC') && f.cccd.length > 7 ? hashCccd(f.cccd) : '');
    if (f.cccd && cccdKey) {
      cccdMap[cccdKey] = cccdMap[cccdKey] || [];
      cccdMap[cccdKey].push(f);
    }
    if (f.phone && f.phone.length >= 9) {
      const cleanPhone = f.phone.replace(/\D/g, '');
      if (cleanPhone.length >= 9) {
        phoneMap[cleanPhone] = phoneMap[cleanPhone] || [];
        phoneMap[cleanPhone].push(f);
      }
    }
  });

  const duplicates: DuplicateGroup[] = [];

  // Duplicates by MST
  Object.entries(mstMap).forEach(([mst, list]) => {
    if (list.length > 1) {
      duplicates.push({ type: 'MST', key: mst, facilities: list });
    }
  });

  // Duplicates by CCCD
  Object.entries(cccdMap).forEach(([cccd, list]) => {
    if (list.length > 1) {
      duplicates.push({ type: 'CCCD', key: cccd, facilities: list });
    }
  });

  // Duplicates by Phone
  Object.entries(phoneMap).forEach(([phone, list]) => {
    if (list.length > 1) {
      duplicates.push({ type: 'PHONE', key: phone, facilities: list });
    }
  });

  return duplicates;
}

export function getDistinctWards(facilities: Facility[]): string[] {
  const set = new Set<string>();
  facilities.forEach(f => {
    if (f.ward) set.add(f.ward.trim());
  });
  return Array.from(set).sort((a, b) => a.localeCompare(b, 'vi'));
}

export function getDistinctOfficers(facilities: Facility[]): string[] {
  const set = new Set<string>();
  facilities.forEach(f => {
    if (f.officerArea) {
      f.officerArea.split(/[\n,;]+/).forEach(n => {
        const c = n.trim();
        if (c) set.add(c);
      });
    }
  });
  return Array.from(set).sort((a, b) => a.localeCompare(b, 'vi'));
}
