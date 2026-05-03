/**
 * MapHeader.tsx
 * 클린수거함 메인 헤더 — 교체 컴포넌트
 *
 * 기존 MapUI.tsx 헤더(<header>~</header>) 전체를 이 컴포넌트로 교체하세요.
 * Props는 MapUI 내부 상태를 그대로 전달받습니다.
 */

import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  MapPin, Navigation, X, Camera, PlusCircle,
  Bookmark, Settings, LogOut, LogIn, ChevronDown,
  Menu, AlertCircle, Recycle, Truck, Search, Users
} from 'lucide-react';
import { supabase } from '../lib/supabase';

interface MapHeaderProps {
  session: any;
  profile: any;
  loadingSession: boolean;
  isLoadingLocation: boolean;
  showFavoritesOnly: boolean;
  onFindLocation: () => void;
  onToggleFavorites: () => void;
  onOpenRegister: () => void;
  onOpenGuide: () => void;
  onOpenAiScanner: () => void;
  onOpenCollectionRequest: () => void;
  onOpenProfile: () => void;
  onShowLogin: () => void;
  onJumpRecent: () => void;
}

export default function MapHeader({
  session, profile, loadingSession,
  isLoadingLocation, showFavoritesOnly,
  onFindLocation, onToggleFavorites, onOpenRegister,
  onOpenGuide, onOpenAiScanner, onOpenCollectionRequest,
  onOpenProfile, onShowLogin, onJumpRecent,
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
        className="relative overflow-hidden"
        style={{
          background: 'linear-gradient(135deg, #0a3d1f 0%, #0f5c2e 40%, #1a7a40 70%, #0d4f28 100%)',
        }}
      >
        {/* 배경 노이즈 텍스처 */}
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)' opacity='1'/%3E%3C/svg%3E")`,
            backgroundSize: '200px 200px',
          }}
        />
        {/* 배경 원형 블러 장식 */}
        <div className="absolute -right-16 -top-16 w-64 h-64 rounded-full opacity-10"
          style={{ background: 'radial-gradient(circle, #4ade80, transparent)' }} />
        <div className="absolute -left-8 -bottom-8 w-40 h-40 rounded-full opacity-10"
          style={{ background: 'radial-gradient(circle, #86efac, transparent)' }} />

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
          <button
            onClick={onFindLocation}
            disabled={isLoadingLocation}
            className="hidden md:flex flex-1 max-w-sm items-center gap-3 px-4 py-2 rounded-2xl transition-all text-sm"
            style={{
              background: 'rgba(255,255,255,0.1)',
              border: '1px solid rgba(255,255,255,0.15)',
              backdropFilter: 'blur(8px)',
              color: 'rgba(255,255,255,0.7)',
            }}
          >
            {isLoadingLocation
              ? <Navigation size={15} className="animate-spin text-green-300" />
              : <MapPin size={15} className="text-green-300" />}
            <span>{isLoadingLocation ? '위치 찾는 중...' : '내 주변 수거함 찾기'}</span>
            <div className="ml-auto flex items-center gap-1 opacity-50">
              <span className="text-[10px]">GPS</span>
            </div>
          </button>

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
                      {/* 메뉴 아이템 */}
                      <div className="p-2 space-y-0.5">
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
