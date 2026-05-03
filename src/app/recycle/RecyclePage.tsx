/**
 * /recycle/:slug
 * AI 분석 결과를 공유 가능한 SEO 페이지로 저장
 * 예: /recycle/청바지, /recycle/배달용기-플라스틱
 *
 * 동작 방식:
 * 1. AI 스캐너 분석 후 결과를 Supabase recycle_results 테이블에 저장
 * 2. slug (품목명 기반) URL로 공유 가능
 * 3. 같은 품목이면 기존 결과 재사용 (캐시 효과)
 * 4. 구글이 인덱싱 → "청바지 버리는 법" 검색 유입
 */

import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { supabase } from '../../lib/supabase';
import { CheckCircle, Leaf, Share2, ArrowLeft, ChevronRight, Recycle, Truck } from 'lucide-react';
import AdBanner from '../../components/AdBanner';

interface RecycleResult {
  id: string;
  slug: string;
  item_name: string;
  category: string;
  subcategory: string;
  disposal_guide: string;
  eco_score: number;
  co2_saved_grams: number;
  special_program: string | null;
  share_text: string;
  view_count: number;
  created_at: string;
}

const CATEGORY_COLORS: Record<string, { bg: string; text: string }> = {
  '의류수거함':  { bg: '#E1F5EE', text: '#085041' },
  '재활용':      { bg: '#E6F1FB', text: '#0C447C' },
  '대형폐기물':  { bg: '#FAEEDA', text: '#633806' },
  '일반쓰레기':  { bg: '#F1EFE8', text: '#444441' },
  '음식물쓰레기':{ bg: '#FCEBEB', text: '#791F1F' },
  '화장품공병':  { bg: '#EEEDFE', text: '#3C3489' },
  '전자폐기물':  { bg: '#FAECE7', text: '#712B13' },
};

// 인기 검색 품목 (하드코딩 — DB 없어도 동작)
const POPULAR_ITEMS = [
  { slug: '청바지', name: '청바지', category: '의류수거함', eco_score: 90, co2_saved_grams: 2100, disposal_guide: '세탁 후 의류수거함에 투입하세요. 지퍼를 잠그고 다른 의류와 함께 비닐봉투에 넣어 투입하면 좋습니다. 밑단이 심하게 닳았더라도 면 소재이므로 재활용 가치가 있습니다.', special_program: 'H&M 매장 의류 수거 바구니 이용 가능', share_text: '낡은 청바지 한 벌이 CO₂ 2.1kg 절감에 기여해요 ♻️' },
  { slug: '배달용기', name: '배달 플라스틱 용기', category: '재활용', eco_score: 70, co2_saved_grams: 80, disposal_guide: '내용물을 비우고 간단히 헹군 뒤 뚜껑과 분리하여 플라스틱 재활용으로 배출하세요. PP·PE 표시가 있는 용기는 재활용 가능합니다.', special_program: null, share_text: '배달 용기 하나 제대로 분리수거하면 CO₂ 80g 절감! 🍱' },
  { slug: '화장품공병', name: '화장품 공병', category: '화장품공병', eco_score: 85, co2_saved_grams: 120, disposal_guide: '내용물을 완전히 비운 뒤 라벨을 제거하고 투명 플라스틱으로 배출하세요. 아모레퍼시픽·이니스프리·LG생활건강 매장에서 공병 수거 프로그램을 운영합니다.', special_program: '이니스프리 공병 수거 (공병 1개당 500포인트)', share_text: '화장품 공병, 그냥 버리지 마세요. 매장에 가져가면 포인트까지! ✨' },
  { slug: '패딩', name: '패딩·다운점퍼', category: '의류수거함', eco_score: 80, co2_saved_grams: 3500, disposal_guide: '세탁 후 의류수거함에 투입하세요. 충전재(다운·폴리에스터)가 있어도 수거 가능합니다. 솜이 빠져나온 경우는 일반쓰레기로 배출하세요.', special_program: '노스페이스·아이더·K2 등 브랜드 매장 의류 수거 캠페인 (시즌별 운영)', share_text: '겨울 패딩 하나 기부하면 CO₂ 3.5kg 절감! 다음 시즌엔 수거함으로 🧥' },
  { slug: '이불', name: '솜이불·베개', category: '대형폐기물', eco_score: 15, co2_saved_grams: 0, disposal_guide: '솜이불과 베개는 의류수거함 투입 금지 품목입니다. 지자체 대형폐기물 스티커를 구매하여 배출하거나, 20kg 이상이면 방문 수거를 신청하세요.', special_program: null, share_text: '이불은 의류수거함 NO! 대형폐기물 스티커로 배출하세요 🛏️' },
  { slug: '스마트폰', name: '사용하지 않는 스마트폰', category: '전자폐기물', eco_score: 60, co2_saved_grams: 500, disposal_guide: '개인정보 초기화 후 제조사 무상 수거 서비스를 이용하거나, 주민센터·대형마트 내 전자폐기물 수거함에 배출하세요. 작동하는 경우 중고 거래도 고려해 보세요.', special_program: '삼성전자 무상방문수거 1588-3366 / 애플 공인서비스센터 반납', share_text: '버리던 스마트폰, 올바르게 배출하면 희소금속 재활용돼요 📱♻️' },
];

export default function RecyclePage() {
  const { slug } = useParams<{ slug: string }>();
  const [result, setResult] = useState<RecycleResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [shareToast, setShareToast] = useState(false);

  const decodedSlug = decodeURIComponent(slug || '');

  useEffect(() => {
    async function load() {
      setLoading(true);
      // 1. DB에서 조회 시도
      try {
        const { data } = await supabase
          .from('recycle_results')
          .select('*')
          .eq('slug', decodedSlug)
          .single();
        if (data) {
          setResult(data);
          // 조회수 증가
          await supabase.rpc('increment_view_count', { result_id: data.id }).catch(() => {});
          setLoading(false);
          return;
        }
      } catch { /* DB 없으면 하드코딩 데이터 사용 */ }

      // 2. 하드코딩 인기 품목에서 찾기
      const popular = POPULAR_ITEMS.find(p => p.slug === decodedSlug);
      if (popular) {
        setResult({ id: popular.slug, slug: popular.slug, item_name: popular.name, category: popular.category, subcategory: '', disposal_guide: popular.disposal_guide, eco_score: popular.eco_score, co2_saved_grams: popular.co2_saved_grams, special_program: popular.special_program || null, share_text: popular.share_text, view_count: 0, created_at: new Date().toISOString() });
      }
      setLoading(false);
    }
    load();
  }, [decodedSlug]);

  const handleShare = async () => {
    if (!result) return;
    const text = `${result.share_text}\n🌱 CO₂ ${result.co2_saved_grams}g 절감!\n#분리수거 #클린수거함 #환경\nhttps://cleansu.kr/recycle/${encodeURIComponent(result.slug)}`;
    if (navigator.share) {
      try { await navigator.share({ title: `${result.item_name} 버리는 법`, text, url: window.location.href }); return; }
      catch { /* noop */ }
    }
    await navigator.clipboard.writeText(text).catch(() => {});
    setShareToast(true);
    setTimeout(() => setShareToast(false), 2000);
  };

  const colors = result ? (CATEGORY_COLORS[result.category] || CATEGORY_COLORS['일반쓰레기']) : null;

  const title = result ? `${result.item_name} 버리는 법 — 올바른 분리수거 가이드` : '분리수거 가이드';
  const desc = result ? `${result.item_name}을(를) 올바르게 버리는 방법을 알려드립니다. ${result.disposal_guide.slice(0, 80)}...` : '';

  return (
    <div className="min-h-screen bg-gray-50">
      <Helmet>
        <title>{title} | 클린수거함</title>
        <meta name="description" content={desc} />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={desc} />
        <link rel="canonical" href={`https://cleansu.kr/recycle/${encodeURIComponent(decodedSlug)}`} />
        {result && (
          <script type="application/ld+json">{JSON.stringify({
            "@context": "https://schema.org",
            "@type": "HowTo",
            "name": title,
            "description": desc,
            "step": [{ "@type": "HowToStep", "text": result.disposal_guide }]
          })}</script>
        )}
      </Helmet>

      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-4 h-14 flex items-center gap-3">
          <Link to="/" className="p-2 -ml-2 rounded-full hover:bg-gray-100 text-gray-600"><ArrowLeft size={20} /></Link>
          <span className="text-sm font-medium text-gray-500">분리수거 가이드</span>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-5 pb-16 space-y-5">
        {loading ? (
          <div className="py-20 text-center"><div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto" /></div>
        ) : result ? (
          <>
            {/* 결과 카드 */}
            <section className="bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden">
              <div className="p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    {colors && (
                      <span style={{ background: colors.bg, color: colors.text }} className="inline-block text-xs font-bold px-2.5 py-1 rounded-full mb-2">
                        {result.category}
                      </span>
                    )}
                    <h1 className="text-2xl font-bold text-gray-900">{result.item_name}</h1>
                    {result.subcategory && <p className="text-sm text-gray-400 mt-0.5">{result.subcategory}</p>}
                  </div>
                  <button onClick={handleShare} className="shrink-0 p-2.5 bg-gray-50 hover:bg-gray-100 rounded-xl transition-colors">
                    <Share2 size={18} className="text-gray-500" />
                  </button>
                </div>

                {/* 에코 점수 */}
                <div className="flex gap-4">
                  <div className="flex-1 bg-green-50 border border-green-100 rounded-xl p-3 text-center">
                    <Leaf size={16} className="text-green-600 mx-auto mb-1" />
                    <p className="text-xl font-bold text-green-700">{result.eco_score}<span className="text-sm font-normal">/100</span></p>
                    <p className="text-xs text-green-600">재활용 기여도</p>
                  </div>
                  <div className="flex-1 bg-blue-50 border border-blue-100 rounded-xl p-3 text-center">
                    <Recycle size={16} className="text-blue-600 mx-auto mb-1" />
                    <p className="text-xl font-bold text-blue-700">{result.co2_saved_grams.toLocaleString()}<span className="text-sm font-normal">g</span></p>
                    <p className="text-xs text-blue-600">CO₂ 절감량</p>
                  </div>
                </div>

                {/* 가이드 */}
                <div className="bg-gray-50 rounded-xl p-4">
                  <p className="text-xs font-bold text-gray-600 mb-2 flex items-center gap-1.5">
                    <CheckCircle size={12} className="text-green-500" /> 올바른 배출 방법
                  </p>
                  <p className="text-sm text-gray-700 leading-relaxed">{result.disposal_guide}</p>
                </div>

                {/* 특별 프로그램 */}
                {result.special_program && (
                  <div className="bg-violet-50 border border-violet-100 rounded-xl p-4">
                    <p className="text-xs font-bold text-violet-700 mb-1">✨ 특별 수거 프로그램</p>
                    <p className="text-sm text-violet-600">{result.special_program}</p>
                  </div>
                )}
              </div>

              {/* 의류 → 방문 수거 CTA */}
              {result.category === '의류수거함' && (
                <Link to="/" className="flex items-center justify-between px-5 py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white transition-colors">
                  <div className="flex items-center gap-2"><Truck size={16} /> <span className="text-sm font-bold">방문 수거 신청하기</span></div>
                  <ChevronRight size={16} />
                </Link>
              )}
            </section>

            {/* 상단 광고 */}
            <AdBanner slot="recycle-mid" format="rectangle" />

            {/* 공유 유도 */}
            <section className="bg-amber-50 border border-amber-100 rounded-2xl p-5 text-center">
              <p className="text-sm font-bold text-gray-900 mb-1">이 정보가 도움이 됐나요?</p>
              <p className="text-xs text-gray-500 mb-3">주변에 공유하면 함께 환경을 지킬 수 있어요</p>
              <button onClick={handleShare} className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-600 text-white text-sm font-bold px-5 py-2.5 rounded-xl transition-all">
                <Share2 size={15} /> 공유하기
              </button>
            </section>

            {/* 인기 품목 링크 (SEO 내부 링크) */}
            <section>
              <h2 className="text-base font-bold text-gray-900 mb-3">자주 찾는 분리수거 가이드</h2>
              <div className="grid grid-cols-2 gap-2">
                {POPULAR_ITEMS.filter(p => p.slug !== decodedSlug).slice(0, 6).map(item => (
                  <Link key={item.slug} to={`/recycle/${encodeURIComponent(item.slug)}`} className="bg-white border border-gray-100 rounded-xl p-3 hover:border-blue-200 hover:bg-blue-50 transition-colors">
                    <span style={{ background: CATEGORY_COLORS[item.category]?.bg, color: CATEGORY_COLORS[item.category]?.text }} className="text-[10px] font-bold px-1.5 py-0.5 rounded">{item.category}</span>
                    <p className="text-sm font-semibold text-gray-800 mt-1.5">{item.name}</p>
                    <p className="text-[11px] text-gray-400 mt-0.5">CO₂ {item.co2_saved_grams}g 절감</p>
                  </Link>
                ))}
              </div>
            </section>

            <AdBanner slot="recycle-bottom" format="auto" />

            {/* AI 스캐너 유도 */}
            <section className="bg-violet-50 border border-violet-100 rounded-2xl p-5 flex items-start gap-3">
              <div className="w-10 h-10 bg-violet-100 rounded-xl flex items-center justify-center shrink-0">
                <span className="text-lg">📷</span>
              </div>
              <div>
                <h3 className="font-bold text-gray-900 mb-1 text-sm">다른 물건도 궁금하세요?</h3>
                <p className="text-xs text-gray-500 mb-3">사진만 찍으면 AI가 바로 분류해 드려요. 배달 용기·화장품 공병·가전제품 모두 가능.</p>
                <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-bold text-violet-700 bg-white border border-violet-200 px-3 py-2 rounded-lg hover:bg-violet-50 transition-colors">
                  AI 스캐너 사용하기 →
                </Link>
              </div>
            </section>

            <footer className="text-center text-xs text-gray-400 pt-2 space-x-3">
              <Link to="/privacy" className="hover:text-gray-600">개인정보처리방침</Link>
              <span>·</span>
              <Link to="/terms" className="hover:text-gray-600">이용약관</Link>
            </footer>
          </>
        ) : (
          <div className="py-20 text-center">
            <p className="text-gray-400 mb-4">해당 품목 정보를 찾을 수 없습니다.</p>
            <Link to="/" className="text-blue-600 font-semibold text-sm">AI 스캐너로 직접 분석하기 →</Link>
          </div>
        )}

        {shareToast && (
          <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-gray-900 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-xl z-50 whitespace-nowrap">
            클립보드에 복사됐어요!
          </div>
        )}
      </main>
    </div>
  );
}
