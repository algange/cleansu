import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BASE = 'https://cleansu.kr';
const today = new Date().toISOString().split('T')[0];

const REGIONS = [
  { city: '서울', districts: ['강남구','서초구','송파구','강동구','강서구','강북구','관악구','광진구','구로구','금천구','노원구','도봉구','동대문구','동작구','마포구','서대문구','성동구','성북구','양천구','영등포구','용산구','은평구','종로구','중구','중랑구'] },
  { city: '부산', districts: ['강서구','금정구','기장군','남구','동구','동래구','부산진구','북구','사상구','사하구','서구','수영구','연제구','영도구','중구','해운대구'] },
  { city: '인천', districts: ['계양구','남동구','동구','미추홀구','부평구','서구','연수구','중구'] },
  { city: '대구', districts: ['달서구','달성군','동구','북구','서구','수성구','중구','남구'] },
  { city: '경기', districts: ['수원시','성남시','용인시','부천시','안산시','화성시','안양시','남양주시','의정부시','시흥시','평택시'] },
];

const RECYCLE_SLUGS = ['청바지','배달용기','화장품공병','패딩','이불','스마트폰','운동화','플라스틱컵','소주병','캔','신문지','박스'];

const urls = [
  // 정적
  { loc: BASE, priority: '1.0', changefreq: 'daily' },
  { loc: `${BASE}/quiz`, priority: '0.9', changefreq: 'monthly' },
  { loc: `${BASE}/partner`, priority: '0.7', changefreq: 'monthly' },
  { loc: `${BASE}/privacy`, priority: '0.3', changefreq: 'yearly' },
  { loc: `${BASE}/terms`,   priority: '0.3', changefreq: 'yearly' },
  // 가이드
  ...['what-to-recycle','how-to-prepare','visit-collection','recycling-process','apartment-tips','bulk-disposal','shoes-bags','seasonal','eco-impact','faq'].map(slug => ({
    loc: `${BASE}/guide/${slug}`, priority: '0.8', changefreq: 'monthly',
  })),
  // AI 결과 공유 페이지
  ...RECYCLE_SLUGS.map(slug => ({
    loc: `${BASE}/recycle/${encodeURIComponent(slug)}`, priority: '0.8', changefreq: 'weekly',
  })),
  // 지역별 수거함
  ...REGIONS.flatMap(({ city, districts }) => districts.map(d => ({
    loc: `${BASE}/bins/${encodeURIComponent(city)}/${encodeURIComponent(d)}`, priority: '0.8', changefreq: 'weekly',
  }))),
  // 지역별 달력
  ...REGIONS.flatMap(({ city, districts }) => districts.map(d => ({
    loc: `${BASE}/calendar/${encodeURIComponent(city)}/${encodeURIComponent(d)}`, priority: '0.7', changefreq: 'monthly',
  }))),
];

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u => `  <url>
    <loc>${u.loc}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`).join('\n')}
</urlset>`;

const out = path.resolve(__dirname, '../public/sitemap.xml');
fs.writeFileSync(out, xml, 'utf-8');
console.log(`✅ sitemap.xml: ${urls.length}개 URL → ${out}`);
