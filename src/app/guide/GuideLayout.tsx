import { Link } from 'react-router-dom';
import { ArrowLeft, ChevronRight } from 'lucide-react';
import AdBanner from '../../components/AdBanner';

interface GuideLayoutProps {
  title: string;
  description: string;
  category: string;
  readTime: string;
  children: React.ReactNode;
  relatedGuides?: { path: string; label: string }[];
}

const ALL_GUIDES = [
  { path: '/guide/what-to-recycle', label: '수거 가능 품목 완전 정리' },
  { path: '/guide/how-to-prepare', label: '수거 전 올바른 의류 준비법' },
  { path: '/guide/visit-collection', label: '방문 수거 신청 방법' },
  { path: '/guide/recycling-process', label: '헌옷은 어디로 가나요?' },
  { path: '/guide/apartment-tips', label: '아파트 단지 수거함 이용 팁' },
  { path: '/guide/bulk-disposal', label: '대량 의류 처리 방법' },
  { path: '/guide/shoes-bags', label: '신발·가방 수거함 이용 방법' },
  { path: '/guide/seasonal', label: '계절별 의류 정리 타이밍' },
  { path: '/guide/eco-impact', label: '헌옷 기부의 환경적 효과' },
  { path: '/guide/faq', label: '자주 묻는 질문 (FAQ)' },
];

export default function GuideLayout({ title, description, category, readTime, children, relatedGuides }: GuideLayoutProps) {
  const related = relatedGuides || ALL_GUIDES.filter(g => g.label !== title).slice(0, 4);

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-4 h-14 flex items-center gap-3">
          <Link to="/" className="p-2 -ml-2 rounded-full hover:bg-gray-100 text-gray-600"><ArrowLeft size={20} /></Link>
          <span className="text-sm font-medium text-gray-500">의류수거 가이드</span>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-6 pb-16 space-y-6">
        {/* 제목 */}
        <div>
          <span className="text-xs font-bold text-blue-600 uppercase tracking-widest">{category}</span>
          <h1 className="text-2xl font-bold text-gray-900 mt-1 mb-2">{title}</h1>
          <p className="text-sm text-gray-500">{description}</p>
          <div className="flex items-center gap-3 mt-3 text-xs text-gray-400">
            <span>📖 읽는 시간 {readTime}</span>
            <span>·</span>
            <span>클린수거함 가이드</span>
          </div>
        </div>

        {/* 상단 광고 */}
        <AdBanner slot="guide-top" format="auto" />

        {/* 본문 */}
        <article className="prose-sm prose-gray max-w-none">
          {children}
        </article>

        {/* 중간 광고 */}
        <AdBanner slot="guide-mid" format="rectangle" />

        {/* 방문수거 CTA */}
        <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-5">
          <h3 className="font-bold text-gray-900 mb-1">20kg 이상 헌옷 있으신가요?</h3>
          <p className="text-sm text-gray-500 mb-3">수거함까지 옮기기 힘든 양이라면 방문 무상수거를 신청하세요. 사진 한 장으로 업체 매칭이 바로 됩니다.</p>
          <Link to="/" className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold px-4 py-2.5 rounded-xl transition-all">
            방문 수거 신청하기 →
          </Link>
        </div>

        {/* 관련 가이드 */}
        <section>
          <h2 className="text-base font-bold text-gray-900 mb-3">관련 가이드</h2>
          <div className="space-y-1.5">
            {related.map(({ path, label }) => (
              <Link key={path} to={path} className="flex items-center justify-between bg-white rounded-xl px-4 py-3 text-sm text-gray-700 hover:text-blue-600 hover:bg-blue-50 transition-colors border border-gray-100">
                {label}<ChevronRight size={13} className="text-gray-400" />
              </Link>
            ))}
          </div>
        </section>

        {/* 하단 광고 */}
        <AdBanner slot="guide-bottom" format="auto" />

        {/* 전체 가이드 목록 */}
        <section className="bg-gray-100 rounded-2xl p-4">
          <h2 className="text-sm font-bold text-gray-700 mb-3">전체 가이드 보기</h2>
          <div className="flex flex-wrap gap-2">
            {ALL_GUIDES.map(({ path, label }) => (
              <Link key={path} to={path} className="text-xs text-gray-600 bg-white border border-gray-200 hover:border-blue-300 hover:text-blue-600 px-3 py-1.5 rounded-lg font-medium transition-colors">{label}</Link>
            ))}
          </div>
        </section>

        <footer className="text-center text-xs text-gray-400 pt-2 space-x-3">
          <Link to="/privacy" className="hover:text-gray-600">개인정보처리방침</Link>
          <span>·</span>
          <Link to="/terms" className="hover:text-gray-600">이용약관</Link>
          <span>·</span>
          <Link to="/" className="hover:text-gray-600">지도 홈</Link>
        </footer>
      </main>
    </div>
  );
}
