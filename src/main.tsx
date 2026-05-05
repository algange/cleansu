import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';

import { useLocation } from 'react-router-dom';
import MapUI from './components/MapUI';
import SupportChat from './components/SupportChat';
import Footer from './components/Footer';
import ScrollToTop from './components/ScrollToTop';
import RegionPage from './app/bins/RegionPage';

// 가이드 (AdSense 핵심)
import WhatToRecycle   from './app/guide/WhatToRecycle';
import HowToPrepare    from './app/guide/HowToPrepare';
import VisitCollection from './app/guide/VisitCollection';
import RecyclingProcess from './app/guide/RecyclingProcess';
import ApartmentTips   from './app/guide/ApartmentTips';
import BulkDisposal    from './app/guide/BulkDisposal';
import ShoesBags       from './app/guide/ShoesBags';
import Seasonal        from './app/guide/Seasonal';
import EcoImpact       from './app/guide/EcoImpact';
import FAQ             from './app/guide/FAQ';

// 법적 문서
import Privacy from './app/legal/Privacy';
import Terms   from './app/legal/Terms';

// 트래픽 기능 (신규)
import RecyclePage  from './app/recycle/RecyclePage';   // AI 결과 공유 SEO 페이지
import CalendarPage from './app/calendar/CalendarPage'; // 지역별 분리수거 달력
import QuizPage     from './app/quiz/QuizPage';         // 분리수거 퀴즈

// 공동 수거
import PoolListPage       from './app/pool/PoolListPage';
import PoolAdvertiserPage from './app/pool/PoolAdvertiserPage';
import RankingPage        from './app/ranking/RankingPage';

// 파트너 & 관리자
import LoginPage           from './app/login/page';
import AdvertiserSignupPage from './app/partner/AdvertiserSignupPage';
import PartnerDashboard    from './app/partner/PartnerDashboard';
import AdminDashboard      from './app/admin/AdminDashboard';

import './index.css';

const IS_APP = import.meta.env.VITE_IS_APP === 'true';
const NO_FOOTER_PATHS = IS_APP
  ? ['/login']
  : ['/login', '/admin'];

function GlobalFooter() {
  const { pathname } = useLocation();
  const hide = NO_FOOTER_PATHS.includes(pathname);
  if (hide) return null;
  return (
    <>
      {/* 콘텐츠가 짧을 때 footer를 뷰포트 하단으로 밀어냄 */}
      <div className="flex-1" />
      <Footer />
    </>
  );
}

function App() {
  return (
    <HelmetProvider>
      <BrowserRouter>
        <div className="flex flex-col min-h-screen">
        <ScrollToTop />
        <Routes>          {/* 메인 지도 */}
          <Route path="/" element={<MapUI kakaoApiKey={import.meta.env.VITE_KAKAO_MAP_API_KEY || ''} />} />

          {/* 지역별 SEO */}
          <Route path="/bins/:city/:district" element={<RegionPage />} />

          {/* 가이드 10개 */}
          <Route path="/guide/what-to-recycle"   element={<WhatToRecycle />} />
          <Route path="/guide/how-to-prepare"    element={<HowToPrepare />} />
          <Route path="/guide/visit-collection"  element={<VisitCollection />} />
          <Route path="/guide/recycling-process" element={<RecyclingProcess />} />
          <Route path="/guide/apartment-tips"    element={<ApartmentTips />} />
          <Route path="/guide/bulk-disposal"     element={<BulkDisposal />} />
          <Route path="/guide/shoes-bags"        element={<ShoesBags />} />
          <Route path="/guide/seasonal"          element={<Seasonal />} />
          <Route path="/guide/eco-impact"        element={<EcoImpact />} />
          <Route path="/guide/faq"               element={<FAQ />} />

          {/* 트래픽 기능 (신규) */}
          <Route path="/recycle/:slug"                    element={<RecyclePage />} />
          <Route path="/calendar/:city/:district"         element={<CalendarPage />} />
          <Route path="/quiz"                             element={<QuizPage />} />

          {/* 공동 수거 */}
          <Route path="/pool"             element={<PoolListPage />} />
          <Route path="/pool/advertiser"  element={<PoolAdvertiserPage />} />
          <Route path="/ranking"          element={<RankingPage />} />

          {/* 법적 */}
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/terms"   element={<Terms />} />

          {/* 인증 */}
          <Route path="/login" element={<LoginPage />} />

          {/* 파트너·관리자 — 앱에서는 제외 */}
          {!IS_APP && <Route path="/partner" element={<AdvertiserSignupPage />} />}
          {!IS_APP && <Route path="/partner/dashboard" element={<PartnerDashboard />} />}
          {!IS_APP && <Route path="/admin" element={<AdminDashboard />} />}
        </Routes>
        <GlobalFooter />
        </div>
      </BrowserRouter>
      {/* 모든 페이지에서 AI 챗봇 표시 */}
      <SupportChat />
    </HelmetProvider>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode><App /></StrictMode>,
);
