/**
 * 의류수거함 CSV 일괄 import 스크립트
 *
 * 사용법:
 *   npm run import-bins              # 전체 import (지오코딩 포함)
 *   npm run import-bins-dry          # dry-run (삽입 안 함)
 *   npm run import-bins -- --no-geo  # 좌표없는 파일 건너뜀
 *
 * .env.local 필요 항목:
 *   VITE_SUPABASE_URL
 *   SUPABASE_SERVICE_ROLE_KEY  (또는 VITE_SUPABASE_ANON_KEY + clothing_bin RLS 비활성화)
 *   KAKAO_REST_API_KEY         (지오코딩용 — 카카오 개발자 콘솔 REST API 키)
 */

import { createClient } from '@supabase/supabase-js';
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'fs';
import { join, basename } from 'path';
import iconv from 'iconv-lite';

// ── 설정 ──────────────────────────────────────────────────────────────
const SUPABASE_URL      = process.env.VITE_SUPABASE_URL;
const SUPABASE_KEY      = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;
const KAKAO_REST_KEY    = process.env.KAKAO_REST_API_KEY;

const DRY_RUN   = process.argv.includes('--dry-run');
const NO_GEO    = process.argv.includes('--no-geo');
const userArgs  = process.argv.slice(2).filter(a => !a.startsWith('--'));
const CSV_DIR   = userArgs[0] || 'C:/Users/weons/Downloads';
// 지오코딩 결과 캐시 파일 (재실행 시 API 중복 호출 방지)
const GEO_CACHE_FILE = join(process.cwd(), 'scripts/.geocache.json');

if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error('❌ .env.local에 VITE_SUPABASE_URL과 SUPABASE_SERVICE_ROLE_KEY를 설정하세요.');
  process.exit(1);
}
if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
  console.warn('⚠️  SUPABASE_SERVICE_ROLE_KEY 없음 → anon key 사용 (RLS 오류 시 Supabase에서 clothing_bin RLS 비활성화 필요)');
}
if (!KAKAO_REST_KEY && !NO_GEO) {
  console.warn('⚠️  KAKAO_REST_API_KEY 없음 → 좌표 없는 주소는 건너뜁니다 (--no-geo 옵션과 동일)');
}

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

// ── 도시명 정규화 ──────────────────────────────────────────────────────
const CITY_MAP = {
  '서울특별시': '서울', '경기도': '경기', '부산광역시': '부산',
  '인천광역시': '인천', '대구광역시': '대구', '대전광역시': '대전',
  '광주광역시': '광주', '울산광역시': '울산', '세종특별자치시': '세종',
  '강원특별자치도': '강원', '강원도': '강원',
  '경상남도': '경남', '경상북도': '경북',
  '전라남도': '전남', '전북특별자치도': '전북', '전라북도': '전북',
  '충청남도': '충남', '충청북도': '충북',
  '제주특별자치도': '제주',
};

// ── 컬럼명 후보 ────────────────────────────────────────────────────────
const COL_LAT      = ['위도', 'lat', 'latitude', 'y좌표', 'y_좌표', 'wgs84위도', 'LATITUDE', 'Y좌표(위도)', '경위도(위도)'];
const COL_LNG      = ['경도', 'lng', 'longitude', 'x좌표', 'x_좌표', 'wgs84경도', 'LONGITUDE', 'X좌표(경도)', '경위도(경도)'];
const COL_ROAD     = ['도로명주소', '도로명 주소', '소재지도로명주소', '도로명_주소', '도로명', 'road_addr',
                      '설치도로명주소', '설치 도로명주소', '설치장소(도로명주소)', '설치장소(도로명)'];
const COL_JIBUN    = ['지번주소', '지번 주소', '소재지지번주소', '지번_주소', '지번', 'parcel_addr',
                      '설치주소', '설치장소', '설치위치', '설치위치(장소)', '위치주소', '장소',
                      '소재지', '소재지주소', '주소', '위치', '상세위치', '설치지점', '수거함위치'];
const COL_DONG     = ['행정동', '읍면동', '동', '법정동', '행정동명', '소재지동', '행정구역'];
const COL_ORG      = ['관리기관명', '관리부서', '담당기관', '운영기관', '위탁기관', '수거업체'];
const COL_CITY     = ['시도명', '광역자치단체명', '시도', '시·도명'];
const COL_DISTRICT = ['시군구명', '기초자치단체명', '시군구', '시·군·구명'];

// ── 지오코딩 캐시 로드 ─────────────────────────────────────────────────
let geoCache = {};
if (existsSync(GEO_CACHE_FILE)) {
  try { geoCache = JSON.parse(readFileSync(GEO_CACHE_FILE, 'utf-8')); } catch { /* noop */ }
}
let geoCacheDirty = false;

function saveGeoCache() {
  if (!geoCacheDirty) return;
  writeFileSync(GEO_CACHE_FILE, JSON.stringify(geoCache, null, 2), 'utf-8');
  geoCacheDirty = false;
}

// ── 카카오 지오코딩 ────────────────────────────────────────────────────
let geoApiCount = 0;
let geoLastCallMs = 0;

async function geocode(address) {
  if (!KAKAO_REST_KEY || NO_GEO) return null;

  // 캐시 확인
  if (geoCache[address]) return geoCache[address];

  // Rate limit: 카카오 최대 10 QPS → 120ms 간격
  const now = Date.now();
  const elapsed = now - geoLastCallMs;
  if (elapsed < 120) await sleep(120 - elapsed);
  geoLastCallMs = Date.now();

  try {
    const url = `https://dapi.kakao.com/v2/local/search/address.json?query=${encodeURIComponent(address)}&analyze_type=similar`;
    const res = await fetch(url, {
      headers: { Authorization: `KakaoAK ${KAKAO_REST_KEY}` },
    });
    if (!res.ok) return null;

    const json = await res.json();
    const doc = json.documents?.[0];
    if (!doc) return null;

    // road_address 우선, 없으면 address
    const x = parseFloat(doc.road_address?.x || doc.address?.x || '');
    const y = parseFloat(doc.road_address?.y || doc.address?.y || '');

    if (isNaN(x) || isNaN(y) || y < 33 || y > 39 || x < 124 || x > 132) return null;

    const result = { lat: y, lng: x };
    geoCache[address] = result;
    geoCacheDirty = true;
    geoApiCount++;

    // 100건마다 캐시 저장
    if (geoApiCount % 100 === 0) saveGeoCache();

    return result;
  } catch {
    return null;
  }
}

// ── 유틸 ───────────────────────────────────────────────────────────────
function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

function regionFromFilename(filename) {
  const m = filename.match(
    /^([가-힣]+(?:특별시|광역시|특별자치시|특별자치도|도))\s+([가-힣]+(?:구|시|군))/
  );
  if (m) return { city: CITY_MAP[m[1]] || m[1], district: m[2] };
  return null;
}

function regionFromAddress(addr) {
  if (!addr) return null;
  const parts = addr.trim().split(/\s+/);
  const cityFull = parts[0] || '';
  const districtRaw = parts[1] || '';
  const city = CITY_MAP[cityFull] || cityFull.replace(/특별시|광역시|특별자치시|특별자치도|도$/, '');
  const district = /[구시군]$/.test(districtRaw) ? districtRaw : '';
  return city && district ? { city, district } : null;
}

function findCol(headers, candidates) {
  // 괄호/괄호내용·공백·특수문자 제거 후 소문자 비교
  const norm = h => h
    .replace(/\([^)]*\)/g, '')   // (장소), (동명) 등 괄호 내용 제거
    .replace(/\[[^\]]*\]/g, '')   // [단위] 등 대괄호 내용 제거
    .replace(/[\s·\-_]/g, '')     // 공백·점·하이픈·밑줄 제거
    .replace(/^﻿/, '')            // BOM 제거
    .toLowerCase();
  for (const c of candidates) {
    const idx = headers.findIndex(h => norm(h) === norm(c));
    if (idx >= 0) return idx;
  }
  return -1;
}

// ── 인코딩 감지 ────────────────────────────────────────────────────────
function decodeBuffer(buf) {
  if (buf[0] === 0xEF && buf[1] === 0xBB && buf[2] === 0xBF)
    return buf.slice(3).toString('utf-8');

  let isUtf8 = true;
  for (let i = 0; i < Math.min(buf.length, 8192); i++) {
    const b = buf[i];
    if (b <= 0x7F) continue;
    let extra = 0;
    if ((b & 0xE0) === 0xC0)      extra = 1;
    else if ((b & 0xF0) === 0xE0) extra = 2;
    else if ((b & 0xF8) === 0xF0) extra = 3;
    else { isUtf8 = false; break; }
    for (let j = 1; j <= extra; j++) {
      if (i + j >= buf.length || (buf[i + j] & 0xC0) !== 0x80) { isUtf8 = false; break; }
    }
    if (!isUtf8) break;
    i += extra;
  }

  if (isUtf8) return buf.toString('utf-8');
  return iconv.decode(buf, 'euc-kr');
}

// ── CSV 파싱 ───────────────────────────────────────────────────────────
function splitCSVLine(line, delimiter) {
  const result = [];
  let cur = '', inQuote = false;
  for (const ch of line) {
    if (ch === '"') { inQuote = !inQuote; continue; }
    if (ch === delimiter && !inQuote) { result.push(cur); cur = ''; continue; }
    cur += ch;
  }
  result.push(cur);
  return result;
}

function parseCSV(text) {
  const lines = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
  const headers = [];
  const rows = [];
  let delimiter = ',';

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    if (headers.length === 0) {
      delimiter = line.includes('\t') ? '\t' : ',';
      headers.push(...splitCSVLine(line, delimiter).map(h => h.trim().replace(/^﻿/, '')));
    } else {
      const cells = splitCSVLine(line, delimiter);
      if (cells.length < 2) continue;
      const row = {};
      headers.forEach((h, idx) => { row[h] = (cells[idx] || '').trim(); });
      rows.push(row);
    }
  }
  return { headers, rows };
}

// ── 단일 파일 처리 ─────────────────────────────────────────────────────
async function processFile(filepath) {
  const filename = basename(filepath);
  const buf      = readFileSync(filepath);
  const text     = decodeBuffer(buf);
  const { headers, rows } = parseCSV(text);

  if (!headers.length || !rows.length) return { inserted: 0, skipped: 0, geocoded: 0, failed: 0 };

  const latIdx     = findCol(headers, COL_LAT);
  const lngIdx     = findCol(headers, COL_LNG);
  const roadIdx    = findCol(headers, COL_ROAD);
  const jibunIdx   = findCol(headers, COL_JIBUN);
  const dongIdx    = findCol(headers, COL_DONG);
  const orgIdx     = findCol(headers, COL_ORG);
  const cityColIdx = findCol(headers, COL_CITY);
  const distColIdx = findCol(headers, COL_DISTRICT);
  const hasCoords  = latIdx >= 0 && lngIdx >= 0;
  const filenameRegion = regionFromFilename(filename);

  const records = [];
  let geocoded = 0, geoFailed = 0;

  for (const row of rows) {
    // 주소 결정
    let address = (roadIdx >= 0 ? row[headers[roadIdx]] : '') || '';
    if (!address && jibunIdx >= 0) address = row[headers[jibunIdx]] || '';
    address = address.trim();
    if (!address) continue;

    // 상대 주소(시/구 없음)면 파일명 지역을 앞에 붙여 지오코딩 정확도 향상
    const hasFullAddr = /[가-힣]+(특별시|광역시|특별자치|도|시|구)\s/.test(address);
    if (!hasFullAddr && filenameRegion) {
      address = `${filenameRegion.city} ${filenameRegion.district} ${address}`;
    }

    // 좌표 결정
    let lat = NaN, lng = NaN;

    if (hasCoords) {
      lat = parseFloat(row[headers[latIdx]] || '');
      lng = parseFloat(row[headers[lngIdx]] || '');
    }

    if (!hasCoords || isNaN(lat) || isNaN(lng) || lat < 33 || lat > 39 || lng < 124 || lng > 132) {
      // 지오코딩 시도
      const geo = await geocode(address);
      if (!geo) { geoFailed++; continue; }
      lat = geo.lat;
      lng = geo.lng;
      geocoded++;
    }

    // 지역 결정
    let city     = filenameRegion?.city || '';
    let district = filenameRegion?.district || '';

    if (!city && cityColIdx >= 0) {
      const raw = row[headers[cityColIdx]] || '';
      city = CITY_MAP[raw] || raw;
    }
    if (!district && distColIdx >= 0) district = row[headers[distColIdx]] || '';

    if (!city || !district) {
      const r = regionFromAddress(address);
      if (r) { city = city || r.city; district = district || r.district; }
    }
    if (!city || !district) { geoFailed++; continue; }

    records.push({
      address, city, district,
      neighborhood: dongIdx >= 0 ? (row[headers[dongIdx]] || null) : null,
      lat, lng,
      org:    orgIdx >= 0 ? (row[headers[orgIdx]] || null) : null,
      status: 'NORMAL',
    });
  }

  if (!records.length) return { inserted: 0, skipped: rows.length, geocoded, failed: geoFailed };

  if (DRY_RUN) {
    process.stdout.write(`[DRY-RUN] ${records.length}건 예정`);
    if (geocoded) process.stdout.write(` (지오코딩 ${geocoded}건)`);
    return { inserted: records.length, skipped: rows.length - records.length, geocoded, failed: geoFailed };
  }

  let inserted = 0;
  for (let i = 0; i < records.length; i += 100) {
    const batch = records.slice(i, i + 100);
    const { error } = await supabase
      .from('clothing_bin')
      .upsert(batch, { onConflict: 'address,lat,lng', ignoreDuplicates: true });
    if (error) console.error(`\n  ⚠️  Insert 오류: ${error.message}`);
    else inserted += batch.length;
  }

  return { inserted, skipped: rows.length - records.length, geocoded, failed: geoFailed };
}

// ── 메인 ──────────────────────────────────────────────────────────────
const files = readdirSync(CSV_DIR)
  .filter(f => (f.endsWith('.csv') || f.endsWith('.CSV'))
    && (f.includes('의류수거함') || f.includes('헌옷수거함')))
  .sort();

console.log(`\n📦 클린수거함 데이터 Import`);
console.log(`   디렉토리 : ${CSV_DIR}`);
console.log(`   파일 수  : ${files.length}개`);
console.log(`   지오코딩 : ${KAKAO_REST_KEY && !NO_GEO ? '✅ 활성화 (캐시: ' + Object.keys(geoCache).length + '건)' : '❌ 비활성화'}`);
if (DRY_RUN) console.log(`   모드     : DRY-RUN`);
console.log('─'.repeat(65));

let totalInserted = 0, totalSkipped = 0, totalGeocoded = 0, totalFailed = 0;

for (const file of files) {
  const label = file.length > 48 ? file.slice(0, 45) + '...' : file;
  process.stdout.write(`▶ ${label.padEnd(50)} `);
  try {
    const r = await processFile(join(CSV_DIR, file));
    totalInserted  += r.inserted;
    totalSkipped   += r.skipped;
    totalGeocoded  += r.geocoded;
    totalFailed    += r.failed;

    const parts = [`✅ ${r.inserted}건 삽입`];
    if (r.geocoded) parts.push(`지오코딩 ${r.geocoded}건`);
    if (r.skipped)  parts.push(`스킵 ${r.skipped}건`);
    if (r.failed)   parts.push(`실패 ${r.failed}건`);
    console.log(parts.join(' | '));
  } catch (e) {
    console.log(`❌ ${e.message}`);
  }
}

saveGeoCache();

console.log('─'.repeat(65));
console.log(`\n결과 요약:`);
console.log(`  삽입    : ${totalInserted.toLocaleString()}건`);
console.log(`  지오코딩: ${totalGeocoded.toLocaleString()}건 (API 호출 ${geoApiCount}회)`);
console.log(`  실패    : ${totalFailed.toLocaleString()}건`);
console.log(`  스킵    : ${totalSkipped.toLocaleString()}건`);
console.log(`  캐시    : ${Object.keys(geoCache).length.toLocaleString()}건 저장됨\n`);
