import XLSX from 'xlsx';
import fs from 'fs';
import { encryptCccd, hashCccd, verifyAdminPassword } from './src/utils/cccdCrypto.ts';

const ADMIN_KEY = process.env.CCCD_ADMIN_KEY || process.argv[2];
if (!ADMIN_KEY || !verifyAdminPassword(ADMIN_KEY)) {
  console.error('LỖI: Cần cung cấp đúng mật khẩu quản trị để mã hóa CCCD!');
  console.error('Cách chạy: node extract_data.js <mat_khau_quan_tri>');
  process.exit(1);
}

console.log('Loading data.xlsx...');
const wb = XLSX.readFile('data.xlsx');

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

const STANDARD_INDUSTRIES = [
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

const allFacilities = [];
let idCounter = 1;

teamSheets.forEach(({ sheet, team }) => {
  const ws = wb.Sheets[sheet];
  if (!ws) {
    console.warn(`Sheet ${sheet} not found!`);
    return;
  }
  const data = XLSX.utils.sheet_to_json(ws, { header: 1 });
  if (data.length < 2) return;

  const row0 = data[0] || [];
  const row1 = data[1] || [];

  const findCol = (keywords, minC = 0, maxC = 85) => {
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

  const industryColMap = [];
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

    const col0Str = String(row[0] || '').trim();
    if (col0Str.includes('ANH EM') || col0Str.includes('NHẬP') || col0Str.includes('THỐNG KÊ')) {
      continue;
    }

    if (!registeredName && !signboardName && !representative && !fullAddress && !mst) continue;

    const typeStr = (facilityTypeRaw + ' ' + registeredName).toLowerCase();
    const facilityType = typeStr.includes('tổ chức') || typeStr.includes('doanh nghiệp') || typeStr.includes('công ty') || typeStr.includes('cty') || typeStr.includes('chi nhánh')
      ? 'Tổ chức'
      : 'Cá nhân';

    const activeIndustries = [];
    industryColMap.forEach(({ col, name }) => {
      const val = row[col];
      if (val && (String(val).toLowerCase() === 'x' || String(val) === '1' || val === true || typeof val === 'number')) {
        activeIndustries.push(name);
      }
    });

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
    const encryptedCccd = rawCccd ? encryptCccd(rawCccd, ADMIN_KEY) : '';
    const cccdHash = rawCccd ? hashCccd(rawCccd) : '';

    allFacilities.push({
      id: idCounter++,
      stt: row[0] || (countForTeam + 1),
      facilityType,
      rawType: facilityTypeRaw || facilityType,
      signboardName,
      registeredName: registeredName || signboardName || '(Chưa có tên)',
      representative,
      position: colPosition >= 0 ? String(row[colPosition] || '').trim() : '',
      birthDate: colBirth >= 0 ? String(row[colBirth] || '').trim() : '',
      cccd: encryptedCccd,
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
  console.log(`[+] ${team} (${sheet}): extracted ${countForTeam} facilities`);
});

console.log(`Total facilities: ${allFacilities.length}`);

// TỔNG HỢP TRỰC TIẾP TỪ FACILITIES (KHÔNG DÙNG BẢNG TH CŨ)
const teamNames = ['Đội 2', 'Đội 3', 'Đội 4', 'Đội 5', 'Đội 6', 'Đội 7', 'Đội 8', 'Đội 9', 'Đội 10', 'Đội 11', 'Đội 12'];
const dynamicIndustrySummary = [];

const toChucRow = { row: 7, code: '', name: 'Tổ chức', isCategoryHeader: true, teams: {}, total: 0 };
const caNhanRow = { row: 8, code: '', name: 'Cá nhân', isCategoryHeader: true, teams: {}, total: 0 };
const tccnRow = { row: 9, code: '', name: 'TCCN', isCategoryHeader: true, teams: {}, total: 0 };

teamNames.forEach(t => {
  toChucRow.teams[t] = 0;
  caNhanRow.teams[t] = 0;
  tccnRow.teams[t] = 0;
});

allFacilities.forEach(f => {
  if (f.facilityType === 'Tổ chức') {
    toChucRow.teams[f.team] = (toChucRow.teams[f.team] || 0) + 1;
    toChucRow.total++;
  } else {
    caNhanRow.teams[f.team] = (caNhanRow.teams[f.team] || 0) + 1;
    caNhanRow.total++;
  }
  tccnRow.teams[f.team] = (tccnRow.teams[f.team] || 0) + 1;
  tccnRow.total++;
});

dynamicIndustrySummary.push(toChucRow);
dynamicIndustrySummary.push(caNhanRow);
dynamicIndustrySummary.push(tccnRow);

STANDARD_INDUSTRIES.forEach((ind, idx) => {
  const rowObj = {
    row: 10 + idx,
    code: ind.code,
    name: ind.name,
    isCategoryHeader: false,
    teams: {},
    total: 0
  };

  teamNames.forEach(t => { rowObj.teams[t] = 0; });

  allFacilities.forEach(f => {
    const hasInd = f.industries.some(item => {
      const iLower = item.toLowerCase();
      return ind.match.some(m => iLower.includes(m)) || iLower.includes(ind.name.toLowerCase());
    });

    if (hasInd) {
      rowObj.teams[f.team] = (rowObj.teams[f.team] || 0) + 1;
      rowObj.total++;
    }
  });

  dynamicIndustrySummary.push(rowObj);
});

// Weekly Summary
const stWs = wb.Sheets['Số liệu thống kê'];
const weeklySummary = [];
if (stWs) {
  const stData = XLSX.utils.sheet_to_json(stWs, { header: 1 });
  for (let r = 2; r < stData.length; r++) {
    const row = stData[r];
    if (!row || !row[0]) continue;
    const weekLabel = String(row[0]).trim();
    if (!weekLabel.startsWith('Tuần')) continue;
    const weekNum = parseInt(weekLabel.replace(/\D/g, ''), 10) || 0;

    const totalByTeam = {};
    for (let c = 1; c <= 11; c++) totalByTeam[teamNames[c - 1]] = parseInt(row[c], 10) || 0;
    const totalAll = parseInt(row[12], 10) || 0;

    const newByTeam = {};
    for (let c = 13; c <= 23; c++) newByTeam[teamNames[c - 13]] = parseInt(row[c], 10) || 0;
    const newAll = parseInt(row[24], 10) || 0;

    const reByTeam = {};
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

if (!fs.existsSync('src/data')) {
  fs.mkdirSync('src/data', { recursive: true });
}

fs.writeFileSync('src/data/industrySummary.json', JSON.stringify(dynamicIndustrySummary, null, 2), 'utf8');
fs.writeFileSync('src/data/weeklySummary.json', JSON.stringify(weeklySummary, null, 2), 'utf8');
fs.writeFileSync('src/data/facilitiesSample.json', JSON.stringify(allFacilities.slice(0, 500), null, 2), 'utf8');
fs.writeFileSync('src/data/facilitiesAll.json', JSON.stringify(allFacilities), 'utf8');

console.log('Successfully generated JSON datasets in src/data/ !');
