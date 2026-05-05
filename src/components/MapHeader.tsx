/**
 * MapHeader.tsx
 * 클린수거함 메인 헤더 — 교체 컴포넌트
 *
 * 기존 MapUI.tsx 헤더(<header>~</header>) 전체를 이 컴포넌트로 교체하세요.
 * Props는 MapUI 내부 상태를 그대로 전달받습니다.
 */

import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  MapPin, Navigation, X, Camera, PlusCircle,
  Bookmark, Settings, LogOut, LogIn, ChevronDown,
  Menu, AlertCircle, Recycle, Truck, Search, Users,
  LayoutDashboard, ClipboardList, Star
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { ALL_AREAS } from '../lib/regions';

const KAKAO_REST_KEY = import.meta.env.VITE_KAKAO_REST_API_KEY || '';

interface MapHeaderProps {
  session: any;
  profile: any;
  loadingSession: boolean;
  isLoadingLocation: boolean;
  showFavoritesOnly: boolean;
  advertiser?: { id: string; business_name: string; tier: string } | null;
  onFindLocation: () => void;
  onToggleFavorites: () => void;
  onOpenRegister: () => void;
  onOpenGuide: () => void;
  onOpenAiScanner: () => void;
  onOpenCollectionRequest: () => void;
  onOpenProfile: () => void;
  onShowLogin: () => void;
  onJumpRecent: () => void;
  onSearchArea?: (lat: number, lng: number) => void;
}

interface SearchResult {
  label: string;
  sub: string;
  city?: string;
  district?: string;
  lat?: number;
  lng?: number;
}

function RegionSearch({ onFindLocation, isLoadingLocation, onSearchArea }: {
  onFindLocation: () => void;
  isLoadingLocation: boolean;
  onSearchArea?: (lat: number, lng: number) => void;
}) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    clearTimeout(timerRef.current);
    if (!query.trim()) { setResults([]); return; }

    // 1. 정적 시/군/구 즉시 매칭
    const staticHits = ALL_AREAS
      .filter(a => a.keywords.some(k => k.includes(query)))
      .slice(0, 4)
      .map(a => ({
        label: a.district,
        sub: a.label,
        city: a.city,
        district: a.district,
      }));
    setResults(staticHits);
    setOpen(true);

    // 2. Kakao REST API — 읍면동 포함 주소 검색 (300ms 디바운스)
    if (!KAKAO_REST_KEY) return;
    timerRef.current = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `https://dapi.kakao.com/v2/local/search/address.json?query=${encodeURIComponent(query)}&size=6`,
          { headers: { Authorization: `KakaoAK ${KAKAO_REST_KEY}` } }
        );
        const json = await res.json();
        const kakaoHits: SearchResult[] = (json.documents || [])
          .filter((d: any) => d.address || d.road_address)
          .map((d: any) => {
            const addr = d.address || d.road_address;
            const r1 = addr.region_1depth_name || '';
            const r2 = addr.region_2depth_name || '';
            const r3 = addr.region_3depth_name || addr.region_3depth_h_name || '';
            const lat = parseFloat(d.y);
            const lng = parseFloat(d.x);
            // 매칭되는 city 코드 찾기
            const matched = ALL_AREAS.find(a =>
              r1.includes(a.label.replace(/특별시|광역시|특별자치|도$/, '').slice(0, 2)) &&
              r2.includes(a.district.replace(/[구시군]$/, ''))
            );
            return {
              label: r3 ? `${r2} ${r3}` : r2,
              sub: r1,
              city: matched?.city,
              district: matched?.district,
              lat, lng,
            };
          })
          .filter((d: SearchResult) => d.label && !isNaN(d.lat!));

        // 정적 결과 + Kakao 결과 병합 (중복 제거)
        const merged = [
          ...staticHits,
          ...kakaoHits.filter(k =>
            !staticHits.some(s => s.district === k.district && !k.lat)
          ),
        ].slice(0, 8);
        setResults(merged);
      } catch { /* noop */ }
      finally { setLoading(false); }
    }, 300);
  }, [query]);

  const handleSelect = (r: SearchResult) => {
    setQuery(r.label);
    setOpen(false);
    if (r.lat && r.lng && onSearchArea) {
      onSearchArea(r.lat, r.lng);
      navigate('/');
    } else if (r.city && r.district) {
      navigate(`/bins/${encodeURIComponent(r.city)}/${encodeURIComponent(r.district)}`);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && results.length > 0) handleSelect(results[0]);
    if (e.key === 'Escape') setOpen(false);
  };

  return (
    <div ref={ref} className="relative hidden md:flex flex-1 max-w-sm">
      <div className="flex w-full items-center gap-2 px-3 py-2 rounded-2xl"
        style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.15)', backdropFilter: 'blur(8px)' }}>
        {loading
          ? <Search size={14} className="text-green-300 shrink-0 animate-pulse" />
          : <Search size={14} className="text-green-300 shrink-0" />}
        <input
          type="text"
          value={query}
          onChange={e => setQuery(e.target.value)}
          onFocus={() => query && setOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder="읍면동·구·시 검색 (예: 역삼동, 강남구)"
          className="flex-1 bg-transparent outline-none text-sm placeholder-white/40 text-white min-w-0"
        />
        {query ? (
          <button onClick={() => { setQuery(''); setResults([]); setOpen(false); }}
            className="text-white/40 hover:text-white/70 shrink-0">
            <X size={13} />
          </button>
        ) : (
          <button onClick={onFindLocation} disabled={isLoadingLocation}
            className="flex items-center gap-1 text-[10px] text-white/50 hover:text-white/80 transition-colors shrink-0">
            {isLoadingLocation
              ? <Navigation size={12} className="animate-spin text-green-300" />
              : <Navigation size={12} className="text-green-300" />}
            GPS
          </button>
        )}
      </div>

      <AnimatePresence>
        {open && results.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }} transition={{ duration: 0.12 }}
            className="absolute top-full mt-2 left-0 right-0 bg-white rounded-2xl shadow-2xl overflow-hidden z-[300]"
            style={{ border: '0.5px solid #e5e3dc' }}
          >
            {results.map((r, i) => (
              <button key={i} onClick={() => handleSelect(r)}
                className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50 transition-colors text-left">
                <MapPin size={13} className={r.lat ? 'text-blue-400' : 'text-emerald-500'} />
                <div className="min-w-0">
                  <span className="text-sm font-semibold text-gray-800">{r.label}</span>
                  <span className="text-xs text-gray-400 ml-2">{r.sub}</span>
                </div>
                {r.lat && (
                  <span className="ml-auto text-[10px] text-blue-400 shrink-0">읍면동</span>
                )}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function MapHeader({
  session, profile, loadingSession,
  isLoadingLocation, showFavoritesOnly, advertiser,
  onFindLocation, onToggleFavorites, onOpenRegister,
  onOpenGuide, onOpenAiScanner, onOpenCollectionRequest,
  onOpenProfile, onShowLogin, onJumpRecent, onSearchArea,
}: MapHeaderProps) {
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // 외부 클릭 시 메뉴 닫기
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowUserMenu(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const displayName = profile?.full_name
    || session?.user?.user_metadata?.full_name
    || session?.user?.email?.split('@')[0]
    || '사용자';

  return (
    <header className="z-20 shrink-0 sticky top-0">

      {/* ── 상단 바 ── */}
      <div
        className="relative"
        style={{
          background: 'linear-gradient(135deg, #0a3d1f 0%, #0f5c2e 40%, #1a7a40 70%, #0d4f28 100%)',
        }}
      >
        {/* 배경 장식 (overflow-hidden을 별도 레이어로 분리) */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div
            className="absolute inset-0 opacity-[0.04]"
            style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)' opacity='1'/%3E%3C/svg%3E")`,
              backgroundSize: '200px 200px',
            }}
          />
          <div className="absolute -right-16 -top-16 w-64 h-64 rounded-full opacity-10"
            style={{ background: 'radial-gradient(circle, #4ade80, transparent)' }} />
          <div className="absolute -left-8 -bottom-8 w-40 h-40 rounded-full opacity-10"
            style={{ background: 'radial-gradient(circle, #86efac, transparent)' }} />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 h-14 md:h-16 flex items-center justify-between gap-4">

          {/* 로고 */}
          <Link to="/" className="flex items-center gap-2.5 group shrink-0">
            <div className="relative">
              <div className="w-8 h-8 rounded-xl flex items-center justify-center"
                style={{ background: 'rgba(255,255,255,0.15)', backdropFilter: 'blur(8px)', border: '1px solid rgba(255,255,255,0.2)' }}>
                <Recycle size={16} className="text-green-200" />
              </div>
              <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-400 rounded-full border-2 border-green-900 flex items-center justify-center">
                <div className="w-1.5 h-1.5 bg-white rounded-full" />
              </div>
            </div>
            <div>
              <div className="text-white font-black text-lg leading-none tracking-tight"
                style={{ fontFamily: "'Pretendard', -apple-system, sans-serif", letterSpacing: '-0.03em' }}>
                클린<span style={{ color: '#86efac' }}>수거함</span>
              </div>
              <div className="text-green-300 text-[9px] font-medium leading-none mt-0.5 tracking-widest uppercase">
                Clothing Bin Map
              </div>
            </div>
          </Link>

          {/* 데스크탑 검색바 */}
          <RegionSearch onFindLocation={onFindLocation} isLoadingLocation={isLoadingLocation} onSearchArea={onSearchArea} />

          {/* 데스크탑 액션 버튼들 */}
          <nav className="hidden md:flex items-center gap-1.5">
            <button
              onClick={onOpenAiScanner}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all"
              style={{
                background: 'rgba(134,239,172,0.2)',
                border: '1px solid rgba(134,239,172,0.3)',
                color: '#86efac',
              }}
            >
              <Camera size={14} /> AI 분석
            </button>
            <button
              onClick={onOpenCollectionRequest}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all"
              style={{
                background: 'rgba(255,255,255,0.12)',
                border: '1px solid rgba(255,255,255,0.15)',
                color: 'rgba(255,255,255,0.85)',
              }}
            >
              <Truck size={14} /> 방문 수거
            </button>
            <Link
              to="/pool"
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all"
              style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.12)', color: 'rgba(255,255,255,0.7)' }}
            >
              <Users size={14} /> 공동 수거
            </Link>
            <button
              onClick={() => {
                if (!session) { onShowLogin(); return; }
                onOpenRegister();
              }}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition-all"
              style={{ color: 'rgba(255,255,255,0.6)' }}
            >
              <PlusCircle size={14} /> 제보
            </button>
          </nav>

          {/* 우측: 로그인/프로필 + 모바일 햄버거 */}
          <div className="flex items-center gap-2">
            {loadingSession ? (
              <div className="w-8 h-8 rounded-full bg-white/10 animate-pulse" />
            ) : session ? (
              <div className="relative" ref={menuRef}>
                <button
                  onClick={() => setShowUserMenu(v => !v)}
                  className="flex items-center gap-2 px-2 py-1 rounded-xl transition-all"
                  style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.15)' }}
                >
                  <img
                    src={session.user.user_metadata?.avatar_url || `https://api.dicebear.com/7.x/thumbs/svg?seed=${session.user.id}`}
                    alt="profile"
                    className="w-7 h-7 rounded-lg object-cover"
                    style={{ border: '1.5px solid rgba(134,239,172,0.4)' }}
                  />
                  <span className="hidden sm:block text-xs font-semibold text-white/80 max-w-[80px] truncate">
                    {displayName}
                  </span>
                  <ChevronDown size={12} className={`text-white/50 transition-transform ${showUserMenu ? 'rotate-180' : ''}`} />
                </button>

                <AnimatePresence>
                  {showUserMenu && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.95, y: 8 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95, y: 8 }}
                      transition={{ duration: 0.12 }}
                      className="absolute right-0 top-full mt-2 w-52 rounded-2xl shadow-2xl overflow-hidden z-[200]"
                      style={{ background: '#fff', border: '0.5px solid #e5e3dc' }}
                    >
                      {/* 프로필 헤더 */}
                      <div className="px-4 py-3 border-b border-gray-100"
                        style={{ background: 'linear-gradient(135deg, #f0fdf4, #dcfce7)' }}>
                        <p className="text-sm font-bold text-gray-900 truncate">{displayName}</p>
                        <p className="text-[11px] text-gray-500 truncate mt-0.5">{session.user.email}</p>
                      </div>
                      {/* 파트너 메뉴 */}
                      {advertiser && (
                        <div className="p-2 pb-0">
                          <div className="px-3 py-1.5 mb-1 rounded-xl"
                            style={{ background: 'linear-gradient(135deg, #0a3d1f, #1a7a40)' }}>
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] font-bold text-green-200">파트너 업체</span>
                              <span className="text-[9px] px-1.5 py-0.5 rounded font-bold"
                                style={{
                                  background: advertiser.tier === 'GOLD' ? '#FAEEDA' : advertiser.tier === 'SILVER' ? '#E6F1FB' : '#F1EFE8',
                                  color: advertiser.tier === 'GOLD' ? '#633806' : advertiser.tier === 'SILVER' ? '#185FA5' : '#5F5E5A',
                                }}>
                                {advertiser.tier}
                              </span>
                            </div>
                            <p className="text-xs font-bold text-white truncate mt-0.5">{advertiser.business_name}</p>
                          </div>
                          {[
                            { icon: <LayoutDashboard size={14} className="text-emerald-600" />, label: '파트너 대시보드', href: '/partner/dashboard' },
                            { icon: <ClipboardList size={14} className="text-blue-500" />, label: '수거 신청 관리', href: '/partner/dashboard' },
                            { icon: <Users size={14} className="text-purple-500" />, label: '공동 수거 관리', href: '/pool/advertiser' },
                          ].map(({ icon, label, href }) => (
                            <Link
                              key={label}
                              to={href}
                              onClick={() => setShowUserMenu(false)}
                              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                            >
                              {icon} {label}
                            </Link>
                          ))}
                          <div className="h-px bg-gray-100 my-1" />
                        </div>
                      )}

                      {/* 일반 메뉴 아이템 */}
                      <div className="p-2 pt-0 space-y-0.5">
                        {[
                          { icon: <Bookmark size={14} />, label: '내 단골 수거함', action: () => { setShowUserMenu(false); onToggleFavorites(); }, active: showFavoritesOnly },
                          { icon: <MapPin size={14} className="text-emerald-500" />, label: '최근 데이터 찾기', action: () => { setShowUserMenu(false); onJumpRecent(); } },
                          { icon: <Settings size={14} />, label: '프로필 설정', action: () => { setShowUserMenu(false); onOpenProfile(); } },
                        ].map(({ icon, label, action, active }) => (
                          <button
                            key={label}
                            onClick={action}
                            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm transition-colors text-left ${active ? 'bg-amber-50 text-amber-700' : 'text-gray-700 hover:bg-gray-50'}`}
                          >
                            {icon} {label}
                            {active && <span className="ml-auto text-[9px] bg-amber-200 text-amber-800 px-1.5 py-0.5 rounded font-bold">ON</span>}
                          </button>
                        ))}
                        <div className="h-px bg-gray-100 my-1" />
                        <button
                          onClick={async () => { setShowUserMenu(false); await supabase.auth.signOut(); }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-red-600 hover:bg-red-50 transition-colors"
                        >
                          <LogOut size={14} /> 로그아웃
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <button
                onClick={onShowLogin}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all"
                style={{ background: 'rgba(255,255,255,0.92)', color: '#0a3d1f' }}
              >
                <LogIn size={13} />
                <span className="hidden sm:inline">로그인</span>
              </button>
            )}

            {/* 모바일 햄버거 */}
            <button
              className="md:hidden p-2 rounded-xl transition-all"
              style={{ background: 'rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.8)' }}
              onClick={() => setShowMobileMenu(v => !v)}
            >
              {showMobileMenu ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>
      </div>

      {/* ── 모바일 퀵 액션 바 (지도 아래 고정) ── */}
      <div
        className="md:hidden flex items-center gap-2 px-4 py-2 overflow-x-auto scrollbar-none"
        style={{
          background: 'linear-gradient(135deg, #0a3d1f 0%, #0f5c2e 100%)',
          borderTop: '1px solid rgba(255,255,255,0.08)',
        }}
      >
        <button
          onClick={onFindLocation}
          disabled={isLoadingLocation}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap transition-all shrink-0"
          style={{ background: 'rgba(134,239,172,0.2)', border: '1px solid rgba(134,239,172,0.3)', color: '#86efac' }}
        >
          {isLoadingLocation
            ? <Navigation size={11} className="animate-spin" />
            : <MapPin size={11} />}
          내 주변
        </button>
        <button
          onClick={onOpenAiScanner}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap shrink-0"
          style={{ background: 'rgba(134,239,172,0.15)', border: '1px solid rgba(134,239,172,0.25)', color: '#86efac' }}
        >
          <Camera size={11} /> AI 분석
        </button>
        <button
          onClick={onOpenCollectionRequest}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap shrink-0"
          style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.15)', color: 'rgba(255,255,255,0.8)' }}
        >
          <Truck size={11} /> 방문 수거
        </button>
        <button
          onClick={() => { if (!session) { onShowLogin(); return; } onOpenRegister(); }}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-medium whitespace-nowrap shrink-0"
          style={{ color: 'rgba(255,255,255,0.55)' }}
        >
          <PlusCircle size={11} /> 제보
        </button>
        <button
          onClick={onOpenGuide}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-medium whitespace-nowrap shrink-0"
          style={{ color: 'rgba(255,255,255,0.45)' }}
        >
          <AlertCircle size={11} /> 가이드
        </button>
        <Link
          to="/partner"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-medium whitespace-nowrap shrink-0"
          style={{ color: 'rgba(255,255,255,0.4)' }}
        >
          업체 등록
        </Link>
      </div>

      {/* ── 모바일 드로어 메뉴 ── */}
      <AnimatePresence>
        {showMobileMenu && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="md:hidden overflow-hidden z-30"
            style={{ background: '#0a3d1f', borderTop: '1px solid rgba(255,255,255,0.1)' }}
          >
            <div className="p-4 grid grid-cols-2 gap-2">
              {[
                { icon: <Navigation size={16} />, label: isLoadingLocation ? '찾는 중...' : '내 주변 찾기', action: () => { setShowMobileMenu(false); onFindLocation(); }, accent: true },
                { icon: <Camera size={16} />, label: 'AI 분석', action: () => { setShowMobileMenu(false); onOpenAiScanner(); }, accent: true },
                { icon: <Truck size={16} />, label: '방문 수거 신청', action: () => { setShowMobileMenu(false); onOpenCollectionRequest(); } },
                { icon: <PlusCircle size={16} />, label: '수거함 제보', action: () => { setShowMobileMenu(false); if (!session) { onShowLogin(); return; } onOpenRegister(); } },
                { icon: <AlertCircle size={16} />, label: '이용 가이드', action: () => { setShowMobileMenu(false); onOpenGuide(); } },
                { icon: <Bookmark size={16} />, label: '단골 수거함', action: () => { setShowMobileMenu(false); if (!session) { onShowLogin(); return; } onToggleFavorites(); } },
              ].map(({ icon, label, action, accent }) => (
                <button
                  key={label}
                  onClick={action}
                  className="flex items-center gap-2.5 px-4 py-3 rounded-2xl text-sm font-bold transition-all text-left"
                  style={accent
                    ? { background: 'rgba(134,239,172,0.15)', border: '1px solid rgba(134,239,172,0.25)', color: '#86efac' }
                    : { background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.7)' }}
                >
                  {icon} {label}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

    </header>
  );
}
