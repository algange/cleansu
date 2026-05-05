import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { supabase } from '../../lib/supabase';
import { MapPin, Navigation, ArrowLeft, Truck, Info, ChevronRight, Clock, Recycle } from 'lucide-react';
import AdBanner from '../../components/AdBanner';
import { REGIONS } from '../../lib/regions';


interface ClothingBin {
  id: number;
  address: string;
  lat: number;
  lng: number;
  status: string;
  org?: string | null;
}

const REGION_CONTENT: Record<string, { tip: string; schedule: string; caution: string; nearby: string }> = {
  강남구: { tip: '강남구는 서울 내 의류수거함 밀도가 가장 높은 지역 중 하나입니다. 압구정·청담·역삼·도곡 일대를 중심으로 도보 5분 내 수거함 접근이 가능합니다.', schedule: '수거는 주 2~3회 이루어지며, 월·목 또는 화·금 중 하루씩 방문하는 업체가 많습니다. 포화 상태라면 당일 수거가 어렵습니다.', caution: '솜이불·베개·카펫·커튼·우산은 투입 금지입니다. 세탁된 의류, 가방, 신발류(묶어서)만 가능합니다.', nearby: '서초구, 송파구, 강동구' },
  서초구: { tip: '서초구는 반포·잠원·방배·서초 지역 아파트 단지 내에 수거함이 집중되어 있습니다. 단지 외 도로변에도 구청 관리 수거함이 운영됩니다.', schedule: '아파트 단지 내 수거함은 주 1~2회, 공공 도로변은 주 2~3회 수거됩니다. 금요일 수거가 많습니다.', caution: '오염된 의류, 세탁하지 않은 침구류는 수거 거부 대상입니다. 깨끗한 상태로만 투입하세요.', nearby: '강남구, 동작구, 관악구' },
  마포구: { tip: '홍대·합정·망원·연남 등 MZ 세대 밀집 상권이 있는 마포구는 의류수거 문화가 활성화된 지역입니다. 상권 근처 수거함은 포화가 빠릅니다.', schedule: '상업지역 인근은 주 3회 이상 수거되기도 합니다. 주말 이전(금요일)에 투입하면 빠른 수거가 가능합니다.', caution: '신발은 반드시 한 켤레씩 묶어서 투입하세요. 세탁하지 않은 의류, 젖은 상태의 의류는 투입 금지입니다.', nearby: '서대문구, 은평구, 용산구' },
  송파구: { tip: '잠실·석촌·오금·가락 등 대규모 아파트 단지가 밀집한 송파구는 수거함 접근성이 우수합니다. 단지별 자체 수거함 운영도 활발합니다.', schedule: '공공 수거함 기준 주 2회 수거이며, 단지 자체 운영 수거함은 월 4~8회 등 별도 일정으로 운영됩니다.', caution: '단지 내 수거함은 해당 단지 주민 우선입니다. 외부인 투입 제한 단지도 있으니 공공 도로변 수거함을 이용하세요.', nearby: '강동구, 강남구, 광진구' },
  용산구: { tip: '이태원·한남·한강로 등 외국인 거주 비율이 높은 용산구는 다양한 사이즈·브랜드의 의류가 수거됩니다. 서울 중심부에 위치해 접근이 편리합니다.', schedule: '주 2회 수거가 기본이며, 한강로 상업지구는 수거 빈도가 더 높습니다.', caution: '의류 이외 품목(인형, 소품 등)은 투입 금지입니다. 의류·가방·신발 세 품목만 수거합니다.', nearby: '마포구, 종로구, 서초구, 중구' },
  default: { tip: '이 지역의 의류수거함은 공공기관·복지단체·민간업체가 협력하여 운영합니다. 수거된 의류는 국내 취약계층 지원과 개발도상국 의류 지원에 활용됩니다.', schedule: '수거 주기는 업체마다 다르며 평균 주 1~2회 수거됩니다. 수거함이 가득 찬 경우 방문 수거를 신청하면 됩니다.', caution: '투입 금지: 솜이불·베개·카펫·커튼·우산·장난감·전자기기·음식물. 깨끗한 의류·가방·신발류만 투입하세요.', nearby: '인근 지역 수거함도 클린수거함 지도에서 검색 가능합니다.' }
};

function getNearby(city: string, district: string) {
  const group = REGIONS.find(r => r.city === city);
  if (!group) return [];

  const districts = group.districts as readonly string[];
  const idx = districts.indexOf(district);

  // 현재 구/시 제외하고 앞뒤 인접 지역 우선, 부족하면 나머지에서 채움
  const adjacent: string[] = [];
  if (idx > 0)                     adjacent.push(districts[idx - 1]);
  if (idx < districts.length - 1)  adjacent.push(districts[idx + 1]);
  if (idx > 1)                     adjacent.push(districts[idx - 2]);
  if (idx < districts.length - 2)  adjacent.push(districts[idx + 2]);

  // 4개 미만이면 같은 시도 내 다른 지역으로 보충
  const extra = districts.filter(d => d !== district && !adjacent.includes(d));
  const result = [...adjacent, ...extra].slice(0, 4);

  return result.map(d => ({ city, district: d }));
}

export default function RegionPage() {
  const { city, district } = useParams<{ city: string; district: string }>();
  const [bins, setBins] = useState<ClothingBin[]>([]);
  const [loading, setLoading] = useState(true);

  const C = decodeURIComponent(city || '');
  const D = decodeURIComponent(district || '');
  const content = REGION_CONTENT[D] || REGION_CONTENT.default;

  useEffect(() => {
    if (!C || !D) return;
    setLoading(true);
    supabase.from('clothing_bin').select('id,address,lat,lng,status,org').eq('city', C).eq('district', D).order('address').limit(50)
      .then(({ data }) => { setBins(data || []); setLoading(false); });
  }, [C, D]);

  const title = `${C} ${D} 의류수거함 위치 ${bins.length > 0 ? bins.length + '곳' : ''} 총정리`;
  const desc = `${C} ${D} 의류수거함 위치와 주소를 한눈에 확인하세요. 헌옷·신발·가방 수거 방법, 투입 금지 품목, 방문 무상수거 신청 안내까지.`;

  const jsonLd = { "@context":"https://schema.org","@type":"ItemList","name":title,"description":desc,"numberOfItems":bins.length,
    "itemListElement": bins.slice(0,10).map((b,i) => ({"@type":"ListItem","position":i+1,"item":{"@type":"Place","name":`${D} 의류수거함`,"address":{"@type":"PostalAddress","streetAddress":b.address,"addressLocality":D,"addressRegion":C,"addressCountry":"KR"},"geo":{"@type":"GeoCoordinates","latitude":b.lat,"longitude":b.lng}}}))
  };

  return (
    <div className="bg-gray-50">
      <Helmet>
        <title>{title} | 클린수거함</title>
        <meta name="description" content={desc} />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={desc} />
        <link rel="canonical" href={`https://cleansu.kr/bins/${encodeURIComponent(C)}/${encodeURIComponent(D)}`} />
        <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
      </Helmet>

      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-4 h-14 flex items-center gap-3">
          <Link to="/" className="p-2 -ml-2 rounded-full hover:bg-gray-100 text-gray-600"><ArrowLeft size={20} /></Link>
          <div>
            <h1 className="text-base font-bold text-gray-900 leading-tight">{C} {D} 의류수거함</h1>
            <p className="text-xs text-gray-400">{loading ? '조회 중...' : `${bins.length}곳 등록`}</p>
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-5 space-y-5 pb-16">

        {/* 히어로 */}
        <section className="bg-gradient-to-br from-blue-600 to-indigo-700 rounded-2xl p-5 text-white">
          <div className="flex items-center gap-2 mb-2"><Recycle size={16} className="text-blue-200" /><span className="text-xs font-bold text-blue-200 uppercase tracking-widest">지역 가이드</span></div>
          <h2 className="text-xl font-bold mb-2">{D} 헌옷 정리 가이드</h2>
          <p className="text-sm text-blue-100 leading-relaxed">{content.tip}</p>
          <Link to="/" className="mt-4 inline-flex items-center gap-2 bg-white/20 hover:bg-white/30 text-white text-sm font-semibold px-4 py-2 rounded-xl transition-all">
            <MapPin size={14} /> 지도에서 바로 찾기 <ChevronRight size={13} />
          </Link>
        </section>

        {/* 광고 1 */}
        <AdBanner slot="region-top" format="auto" />

        {/* 수거함 목록 */}
        <section>
          <h2 className="text-base font-bold text-gray-900 mb-3 flex items-center gap-2"><MapPin size={16} className="text-blue-600"/>{D} 의류수거함 주소 목록</h2>
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            {loading ? (
              <div className="p-10 text-center"><div className="w-7 h-7 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-3"/><p className="text-sm text-gray-400">불러오는 중...</p></div>
            ) : bins.length === 0 ? (
              <div className="p-10 text-center text-gray-400"><MapPin size={28} className="mx-auto mb-2 text-gray-300"/><p className="text-sm">아직 등록된 수거함이 없습니다.</p><Link to="/" className="mt-2 inline-flex items-center gap-1 text-blue-600 text-sm font-semibold">지도에서 전체 보기<ChevronRight size={13}/></Link></div>
            ) : (
              <ul className="divide-y divide-gray-50">
                {bins.map(bin => (
                  <li key={bin.id} className="flex items-center gap-3 px-4 py-3.5 hover:bg-gray-50 transition-colors">
                    <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center shrink-0"><MapPin size={14} className="text-blue-600"/></div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{bin.address}</p>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${bin.status === 'NORMAL' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>{bin.status === 'NORMAL' ? '수거 가능' : '만차 주의'}</span>
                        {bin.org && <span className="text-[11px] text-gray-400 truncate">{bin.org}</span>}
                      </div>
                    </div>
                    <a href={`https://map.kakao.com/link/to/의류수거함,${bin.lat},${bin.lng}`} target="_blank" rel="noopener noreferrer" className="shrink-0 p-2 bg-gray-100 hover:bg-blue-100 text-gray-500 hover:text-blue-600 rounded-lg transition-colors" aria-label="길찾기"><Navigation size={14}/></a>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {/* 방문수거 CTA */}
        <section className="bg-emerald-50 border border-emerald-100 rounded-2xl p-5 flex items-start gap-3">
          <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center shrink-0 mt-0.5"><Truck size={18} className="text-emerald-600"/></div>
          <div>
            <h3 className="font-bold text-gray-900 mb-1">20kg 이상이면 무료 방문 수거</h3>
            <p className="text-sm text-gray-500 leading-relaxed mb-3">라면박스 3~4개 분량 이상이면 수거함까지 직접 옮길 필요 없이 방문 무상수거를 신청하세요. 사진만 찍어서 업체와 바로 매칭됩니다.</p>
            <Link to="/" className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold px-4 py-2.5 rounded-xl transition-all"><Truck size={14}/> 방문 수거 신청하기</Link>
          </div>
        </section>

        {/* 광고 2 */}
        <AdBanner slot="region-mid" format="rectangle" />

        {/* 정보 카드 */}
        <section>
          <h2 className="text-base font-bold text-gray-900 mb-3 flex items-center gap-2"><Info size={16} className="text-blue-600"/>수거 안내 & 주의사항</h2>
          <div className="space-y-3">
            <div className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm">
              <h3 className="text-sm font-bold text-gray-900 mb-1.5 flex items-center gap-1.5"><Clock size={13} className="text-blue-500"/>수거 일정</h3>
              <p className="text-sm text-gray-600 leading-relaxed">{content.schedule}</p>
            </div>
            <div className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm">
              <h3 className="text-sm font-bold text-red-600 mb-1.5">⚠ 투입 금지 품목</h3>
              <p className="text-sm text-gray-600 leading-relaxed">{content.caution}</p>
            </div>
            <div className="bg-blue-50 border border-blue-100 rounded-xl p-4">
              <h3 className="text-sm font-bold text-blue-900 mb-2">✅ 투입 가능 품목</h3>
              <div className="flex flex-wrap gap-2">
                {['의류','청바지','코트·점퍼','가방','신발','벨트','모자','스카프'].map(item => (
                  <span key={item} className="text-xs bg-white text-blue-700 px-2 py-1 rounded-lg font-medium border border-blue-100">{item}</span>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 인근 지역 */}
        {(() => {
          const nearby = getNearby(C, D);
          if (!nearby.length) return null;
          return (
            <section>
              <h2 className="text-base font-bold text-gray-900 mb-2">인근 지역 의류수거함</h2>
              <p className="text-sm text-gray-500 mb-3">{C} 내 인근 {D} 주변 지역 수거함도 이용할 수 있습니다.</p>
              <div className="flex flex-wrap gap-2">
                {nearby.map(({ city: nc, district: nd }) => (
                  <Link key={nd}
                    to={`/bins/${encodeURIComponent(nc)}/${encodeURIComponent(nd)}`}
                    className="text-sm text-blue-600 bg-blue-50 hover:bg-blue-100 border border-blue-100 px-3 py-1.5 rounded-lg font-medium transition-colors">
                    {nd}
                  </Link>
                ))}
              </div>
            </section>
          );
        })()}

        {/* 가이드 링크 */}
        <section className="bg-gray-100 rounded-2xl p-4">
          <h2 className="text-base font-bold text-gray-900 mb-3">의류수거 관련 가이드</h2>
          <div className="space-y-1.5">
            {[
              ['/guide/what-to-recycle','수거 가능 품목 완전 정리'],
              ['/guide/how-to-prepare','수거 전 올바른 의류 준비법'],
              ['/guide/visit-collection','방문 수거 신청 방법'],
              ['/guide/recycling-process','헌옷은 어디로 가나요?'],
            ].map(([path, label]) => (
              <Link key={path} to={path} className="flex items-center justify-between bg-white rounded-xl px-4 py-2.5 text-sm text-gray-700 hover:text-blue-600 hover:bg-blue-50 transition-colors border border-gray-100">
                {label}<ChevronRight size={13} className="text-gray-400"/>
              </Link>
            ))}
          </div>
        </section>

        {/* 광고 3 */}
        <AdBanner slot="region-bottom" format="auto" />

      </main>

    </div>
  );
}
