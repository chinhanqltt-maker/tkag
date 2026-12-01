import * as XLSX from 'xlsx';
import { Facility, IndustryRow, WeeklyRow } from '../types';
import industrySummaryData from '../data/industrySummary.json';
import weeklySummaryData from '../data/weeklySummary.json';
import facilitiesAllData from '../data/facilitiesAll.json';
import { buildIndustrySummary, STANDARD_INDUSTRIES } from './dataAggregator';
import { hashCccd, obfuscateLocalCccd, encryptCccd } from '../utils/cccdCrypto';
import { getValidSessionAdminPassword } from '../contexts/AdminAuthContext';

const SPREADSHEET_ID = '1p9hd2pd_X85W76bLyj6iNifzTTQ7OXCV8bHAwCKbSEs';
const STORAGE_KEY = 'TKAG_QLTT_DATA_V4';

export interface AppDataStore {
  facilities: Facility[];
  industrySummary: IndustryRow[];
  weeklySummary: WeeklyRow[];
  lastUpdated: string;
  source: 'BUILTIN' | 'GOOGLE_SHEETS' | 'UPLOADED_FILE';
}

export function loadInitialData(): AppDataStore {
  try {
    localStorage.removeItem('TKAG_QLTT_DATA_V1');
    localStorage.removeItem('TKAG_QLTT_DATA_V2');
    localStorage.removeItem('TKAG_QLTT_DATA_V3');
  } catch {}
  const cached = localStorage.getItem(STORAGE_KEY);
  if (cached) {
    try {
      const parsed = JSON.parse(cached);
      if (parsed.facilities && parsed.facilities.length > 0) {
        // Automatically ensure industrySummary is built from facility records
        const dynamicSummary = buildIndustrySummary(parsed.facilities);
        return {
          ...parsed,
          industrySummary: dynamicSummary
        };
      }
    } catch (e) {
      console.warn('Failed to parse cached data, falling back to embedded', e);
    }
  }

  const facilities = facilitiesAllData as Facility[];
  const dynamicSummary = buildIndustrySummary(facilities);

  return {
    facilities,
    industrySummary: dynamicSummary.length > 0 ? dynamicSummary : (industrySummaryData as IndustryRow[]),
    weeklySummary: weeklySummaryData as WeeklyRow[],
    lastUpdated: new Date().toLocaleString('vi-VN'),
    source: 'BUILTIN'
  };
}

export function saveToCache(store: AppDataStore) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch (e) {
    console.warn('LocalStorage full, skipped caching entire payload', e);
  }
}

export function resetCache(): AppDataStore {
  localStorage.removeItem(STORAGE_KEY);
  const facilities = facilitiesAllData as Facility[];
  return {
    facilities,
    industrySummary: buildIndustrySummary(facilities),
    weeklySummary: weeklySummaryData as WeeklyRow[],
    lastUpdated: new Date().toLocaleString('vi-VN'),
    source: 'BUILTIN'
  };
}

export async function syncFromGoogleSheets(
  sheetId: string = SPREADSHEET_ID,
  onProgress?: (msg: string) => void
): Promise<AppDataStore> {
  if (onProgress) onProgress('Đang kết nối đến máy chủ Google Sheets...');

  const exportUrl = `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=xlsx`;
  
  let buffer: ArrayBuffer;
  try {
    const res = await fetch(exportUrl);
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
    buffer = await res.arrayBuffer();
  } catch (err: any) {
    if (onProgress) onProgress('Thử kết nối qua cổng dự phòng CORS proxy...');
    const proxyUrl = `https://api.allorigins.win/raw?url=${encodeURIComponent(exportUrl)}`;
    const res = await fetch(proxyUrl);
    if (!res.ok) throw new Error('Không thể tải file từ Google Sheets qua mạng. Vui lòng thử tải file .xlsx lên trực tiếp.');
    buffer = await res.arrayBuffer();
  }

  if (onProgress) onProgress('Đang quét và đồng bộ dữ liệu từng Đội QLTT...');
  const store = parseWorkbookArrayBuffer(buffer, 'GOOGLE_SHEETS');
  saveToCache(store);
  return store;
}

export async function parseUploadedExcel(file: File): Promise<AppDataStore> {
  const buffer = await file.arrayBuffer();
  const store = parseWorkbookArrayBuffer(buffer, 'UPLOADED_FILE');
  saveToCache(store);
  return store;
}

export function parseWorkbookArrayBuffer(
  buffer: ArrayBuffer,
  source: 'GOOGLE_SHEETS' | 'UPLOADED_FILE'
): AppDataStore {
  const wb = XLSX.read(buffer, { type: 'array' });
  const teamNames = ['Đội 2', 'Đội 3', 'Đội 4', 'Đội 5', 'Đội 6', 'Đội 7', 'Đội 8', 'Đội 9', 'Đội 10', 'Đội 11', 'Đội 12'];

  // 1. Weekly summary (Từ sheet Số liệu thống kê)
  const weeklySummary: WeeklyRow[] = [];
  const stWs = wb.Sheets['Số liệu thống kê'];
  if (stWs) {
    const stData: any[][] = XLSX.utils.sheet_to_json(stWs, { header: 1 });
    for (let r = 2; r < stData.length; r++) {
      const row = stData[r];
      if (!row || !row[0]) continue;
      const weekLabel = String(row[0]).trim();
      if (!weekLabel.startsWith('Tuần')) continue;
      const weekNum = parseInt(weekLabel.replace(/\D/g, ''), 10) || 0;

      const totalByTeam: Record<string, number> = {};
      for (let c = 1; c <= 11; c++) totalByTeam[teamNames[c - 1]] = parseInt(row[c], 10) || 0;
      const totalAll = parseInt(row[12], 10) || 0;

      const newByTeam: Record<string, number> = {};
      for (let c = 13; c <= 23; c++) newByTeam[teamNames[c - 13]] = parseInt(row[c], 10) || 0;
      const newAll = parseInt(row[24], 10) || 0;

      const reByTeam: Record<string, number> = {};
      for (let c = 25; c <= 35; c++) reByTeam[teamNames[c - 25]] = parseInt(row[c], 10) || 0;
      const reAll = parseInt(row[36], 10) || 0;

      weeklySummary.push({
        weekLabel,
        weekNum,
        total: { byTeam: totalByTeam, all: totalAll },
        newSurvey: { byTeam: newByTeam, all: newAll },
        reSurvey: { byTeam: reByTeam, all: reAll }
      });
    }
  }

  // 2. Facilities: TRÍCH XUẤT TRỰC TIẾP TỪNG ĐỘI (D2..D12) VỚI CƠ CHẾ DYNAMIC HEADER MAPPING
  const facilities: Facility[] = [];
  const teamSheets = [
    { sheet: 'D2', team: 'Đội 2' },
    { sheet: 'D3', team: 'Đội 3' },
    { sheet: 'D4', team: 'Đội 4' },
    { sheet: 'D5', team: 'Đội 5' },
    { sheet: 'D6', team: 'Đội 6' },
    { sheet: 'D7', team: 'Đội 7' },
    { sheet: 'D8', team: 'Đội 8' },
    { sheet: 'D9', team: 'Đội 9' },
    { sheet: 'D10', team: 'Đội 10' },
    { sheet: 'D11', team: 'Đội 11' },
    { sheet: 'D12', team: 'Đội 12' },
  ];

  const hasTeamSheets = teamSheets.some(ts => !!wb.Sheets[ts.sheet]);
  let idCounter = 1;

  if (hasTeamSheets) {
    teamSheets.forEach(({ sheet, team }) => {
      const ws = wb.Sheets[sheet];
      if (!ws) return;
      const data: any[][] = XLSX.utils.sheet_to_json(ws, { header: 1 });
      if (data.length < 2) return;

      const row0 = data[0] || [];
      const row1 = data[1] || [];

      // Helper tìm cột linh hoạt theo từ khóa header
      const findCol = (keywords: string[], minC = 0, maxC = 85) => {
        for (let c = minC; c < Math.min(row0.length, maxC); c++) {
          const h0 = String(row0[c] || '').toLowerCase();
          const h1 = String(row1[c] || '').toLowerCase();
          for (const kw of keywords) {
            if (h0.includes(kw) || h1.includes(kw)) return c;
          }
        }
        return -1;
      };

      const colType = findCol(['tổ chức / cá nhân', 'tổ chức/cá nhân', 'tổ chức']);
      const colSignboard = findCol(['tên bảng hiệu']);
      const colRegName = findCol(['tên tổ chức/hkd', 'tên tổ chức/hộ kinh doanh', 'tên tổ chức']);
      const colRep = findCol(['người đại diện']);
      const colPosition = findCol(['chức vụ', 'chức danh']);
      const colBirth = findCol(['ngày tháng năm sinh', 'năm sinh']);
      const colCccd = findCol(['cmnd/cccd', 'cccd', 'cmnd']);
      const colPhone = findCol(['điện thoại']);
      const colBusinessLines = findCol(['ngành nghề']);
      const colMst = findCol(['mst', 'mã số thuế']);
      const colWard = findCol(['phường/xã', 'phường xã', 'địa bàn']);
      const colOffArea = findCol(['công chức quản lý địa bàn', 'quản lý địa bàn']);
      const colOffInput = findCol(['công chức nhập liệu', 'nhập liệu']);
      const colSurveyWeek = findCol(['tuần thống kê', 'tuần']);
      const colSurveyType = findCol(['thống kê']);
      const colNote = findCol(['ghi chú']);
      const colStatus = findCol(['tình trạng']);

      // Map cột ngành nghề động theo tên header
      const industryColMap: { col: number; name: string }[] = [];
      for (let c = 35; c < row0.length; c++) {
        const h = String(row0[c] || '').trim();
        if (!h) continue;
        const hLower = h.toLowerCase();
        if (hLower.includes('công chức') || hLower.includes('địa bàn') || hLower.includes('nhập liệu') ||
            hLower.includes('tuần') || hLower.includes('thống kê') || hLower.includes('ghi chú') ||
            hLower.includes('tình trạng') || hLower.includes('hàm') || hLower.includes('đội')) {
          continue;
        }
        industryColMap.push({ col: c, name: h });
      }

      let countForTeam = 0;
      for (let r = 2; r < data.length; r++) {
        const row = data[r];
        if (!row || row.length === 0) continue;

        const signboardName = colSignboard >= 0 ? String(row[colSignboard] || '').trim() : '';
        const registeredName = colRegName >= 0 ? String(row[colRegName] || '').trim() : (colSignboard >= 0 ? signboardName : '');
        const representative = colRep >= 0 ? String(row[colRep] || '').trim() : '';
        const fullAddress = row[32] ? String(row[32]).trim() : '';
        const mst = colMst >= 0 ? String(row[colMst] || '').trim() : '';
        const facilityTypeRaw = colType >= 0 ? String(row[colType] || '').trim() : '';

        // Bỏ qua dòng tiêu đề hoặc chú thích
        const col0Str = String(row[0] || '').trim();
        if (col0Str.includes('ANH EM') || col0Str.includes('NHẬP') || col0Str.includes('THỐNG KÊ')) {
          continue;
        }

        if (!registeredName && !signboardName && !representative && !fullAddress && !mst) continue;

        const typeStr = (facilityTypeRaw + ' ' + registeredName).toLowerCase();
        const facilityType = typeStr.includes('tổ chức') || typeStr.includes('doanh nghiệp') || typeStr.includes('công ty') || typeStr.includes('cty') || typeStr.includes('chi nhánh')
          ? 'Tổ chức'
          : 'Cá nhân';

        // Lấy ngành nghề từ các cột checkbox/tích dấu của đội
        const activeIndustries: string[] = [];
        industryColMap.forEach(({ col, name }) => {
          const val = row[col];
          if (val && (String(val).toLowerCase() === 'x' || String(val) === '1' || val === true || typeof val === 'number')) {
            activeIndustries.push(name);
          }
        });

        // Bổ sung ngành nghề từ cột text nếu chưa có
        const bLines = colBusinessLines >= 0 ? String(row[colBusinessLines] || '').trim() : '';
        if (bLines) {
          STANDARD_INDUSTRIES.forEach(std => {
            if (!activeIndustries.some(a => a.toLowerCase().includes(std.name.toLowerCase()))) {
              const match = std.match.some(m => bLines.toLowerCase().includes(m));
              if (match) {
                activeIndustries.push(std.name);
              }
            }
          });
        }

        const rawCccd = colCccd >= 0 ? String(row[colCccd] || '').trim() : '';
        const adminPwd = getValidSessionAdminPassword();
        const protectedCccd = rawCccd ? (adminPwd ? encryptCccd(rawCccd, adminPwd) : obfuscateLocalCccd(rawCccd)) : '';
        const cccdHash = rawCccd ? hashCccd(rawCccd) : '';

        facilities.push({
          id: idCounter++,
          stt: row[0] || (countForTeam + 1),
          facilityType,
          rawType: facilityTypeRaw || facilityType,
          signboardName,
          registeredName: registeredName || signboardName || '(Chưa có tên)',
          representative,
          position: colPosition >= 0 ? String(row[colPosition] || '').trim() : '',
          birthDate: colBirth >= 0 ? String(row[colBirth] || '').trim() : '',
          cccd: protectedCccd,
          cccdHash,
          cccdDate: row[8] ? String(row[8]).trim() : '',
          cccdPlace: row[9] ? String(row[9]).trim() : '',
          phone: colPhone >= 0 ? String(row[colPhone] || '').trim() : '',
          businessLines: bLines,
          mst,
          bLicenseNo: row[14] ? String(row[14]).trim() : '',
          bLicenseBranch: row[15] ? String(row[15]).trim() : '',
          bLicenseLoc: row[16] ? String(row[16]).trim() : '',
          bLicenseDate: row[17] ? String(row[17]).trim() : '',
          bLicensePlace: row[18] ? String(row[18]).trim() : '',
          condCertNo: row[19] ? String(row[19]).trim() : '',
          condCertDate: row[20] ? String(row[20]).trim() : '',
          condCertPlace: row[21] ? String(row[21]).trim() : '',
          condCertExp: row[22] ? String(row[22]).trim() : '',
          pracLicenseNo: row[23] ? String(row[23]).trim() : '',
          pracLicenseDate: row[24] ? String(row[24]).trim() : '',
          pracLicensePlace: row[25] ? String(row[25]).trim() : '',
          pracLicenseExp: row[26] ? String(row[26]).trim() : '',
          otherLicenseName: row[27] ? String(row[27]).trim() : '',
          otherLicenseNo: row[28] ? String(row[28]).trim() : '',
          otherLicenseDate: row[29] ? String(row[29]).trim() : '',
          otherLicensePlace: row[30] ? String(row[30]).trim() : '',
          otherLicenseExp: row[31] ? String(row[31]).trim() : '',
          fullAddress,
          streetNo: row[33] ? String(row[33]).trim() : '',
          hamlet: row[34] ? String(row[34]).trim() : '',
          ward: colWard >= 0 ? String(row[colWard] || '').trim() : (row[35] ? String(row[35]).trim() : ''),
          surveyWeek: colSurveyWeek >= 0 ? (parseInt(row[colSurveyWeek], 10) || null) : null,
          surveyType: colSurveyType >= 0 ? String(row[colSurveyType] || '').trim() : '',
          officerArea: colOffArea >= 0 ? String(row[colOffArea] || '').trim() : '',
          officerInput: colOffInput >= 0 ? String(row[colOffInput] || '').trim() : '',
          industries: activeIndustries,
          note: colNote >= 0 ? String(row[colNote] || '').trim() : '',
          status: colStatus >= 0 ? (String(row[colStatus] || '').trim() || 'Đang hoạt động') : 'Đang hoạt động',
          team
        });
        countForTeam++;
      }
    });
  }

  const finalFacilities = facilities.length > 0 ? facilities : (facilitiesAllData as Facility[]);
  
  // 3. TỰ ĐỘNG TỔNG HỢP BẢNG NGÀNH NGHỀ TRỰC TIẾP TỪ CƠ SỞ CỦA TỪNG ĐỘI (KHÔNG DÙNG BẢNG TH)
  const industrySummary = buildIndustrySummary(finalFacilities);

  const store: AppDataStore = {
    facilities: finalFacilities,
    industrySummary,
    weeklySummary: weeklySummary.length > 0 ? weeklySummary : (weeklySummaryData as WeeklyRow[]),
    lastUpdated: new Date().toLocaleString('vi-VN'),
    source
  };

  saveToCache(store);
  return store;
}
