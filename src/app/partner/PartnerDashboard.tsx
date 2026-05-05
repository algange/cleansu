import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { supabase } from '../../lib/supabase';
import {
  Truck, Users, TrendingUp, AlertTriangle, CheckCircle,
  ChevronRight, ChevronLeft, Phone, Zap, Star, RefreshCw, Loader2, X,
  Recycle, LayoutDashboard, ClipboardList, LogOut, ChevronDown,
  Map, Building2, Calendar, Bell, Edit3, Save,
  Plus, MapPin, Clock, Package
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface Stats {
  id: string;
  business_name: string;
  tier: string;
  is_approved: boolean;
  monthly_match_count: number;
  monthly_limit: number;
  usage_pct: number;
  subscribed_until: string | null;
  total_matches: number;
  completed_matches: number;
  this_month_matches: number;
  monthly_fee: number;
}

interface Request {
  id: string;
  customer_name: string;
  customer_phone: string;
  address: string;
  details: string;
  status: string;
  created_at: string;
}

interface AdvertiserInfo {
  id: string;
  business_name: string;
  owner_name: string;
  contact_phone: string;
  owner_phone: string;
  owner_email: string;
  description: string;
  service_areas: string[];
  tier: string;
  is_approved: boolean;
}

type Tab = 'overview' | 'requests' | 'business' | 'calendar' | 'pool';

const PLAN_META: Record<string, { label: string; color: string; bg: string; nextPlan?: string }> = {
  FREE:   { label: '무료',  color: '#5F5E5A', bg: '#F1EFE8', nextPlan: 'SILVER' },
  SILVER: { label: '실버',  color: '#185FA5', bg: '#E6F1FB', nextPlan: 'GOLD' },
  GOLD:   { label: '골드',  color: '#633806', bg: '#FAEEDA' },
};

const STATUS_FLOW: Record<string, { next: string; label: string; nextLabel: string; color: string; bg: string }> = {
  PENDING:   { next: 'CONFIRMED', label: '대기중',   nextLabel: '확인 완료', color: '#d97706', bg: '#fffbeb' },
  MATCHED:   { next: 'CONFIRMED', label: '매칭됨',   nextLabel: '확인 완료', color: '#2563eb', bg: '#eff6ff' },
  CONFIRMED: { next: 'COMPLETED', label: '확인완료', nextLabel: '수거 완료', color: '#059669', bg: '#f0fdf4' },
  COMPLETED: { next: '',          label: '수거완료',  nextLabel: '',          color: '#16a34a', bg: '#dcfce7' },
  CANCELLED: { next: '',          label: '취소',     nextLabel: '',          color: '#9ca3af', bg: '#f9fafb' },
};

const DISTRICT_OPTIONS = [
  '강남구','서초구','송파구','강동구','마포구','용산구','종로구','중구','서대문구',
  '은평구','성동구','광진구','동대문구','중랑구','성북구','강북구','도봉구','노원구',
  '강서구','양천구','구로구','금천구','영등포구','동작구','관악구',
  '수원시','성남시','용인시','고양시','부천시','안산시','안양시','남양주시','화성시',
  '부평구','연수구','남동구','해운대구','수영구','동래구',
];

export default function PartnerDashboard() {
  const navigate = useNavigate();
  const [session, setSession]         = useState<any>(null);
  const [stats, setStats]             = useState<Stats | null>(null);
  const [advInfo, setAdvInfo]         = useState<AdvertiserInfo | null>(null);
  const [requests, setRequests]       = useState<Request[]>([]);
  const [loading, setLoading]         = useState(true);
  const [activeTab, setActiveTab]     = useState<Tab>('overview');
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [selectedUpgrade, setSelectedUpgrade]   = useState('SILVER');
  const [showUserMenu, setShowUserMenu]         = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // 업체 정보 편집
  const [editMode, setEditMode]       = useState(false);
  const [editData, setEditData]       = useState<Partial<AdvertiserInfo>>({});
  const [areaInput, setAreaInput]     = useState('');
  const [isSaving, setIsSaving]       = useState(false);

  const [updatingId, setUpdatingId]   = useState<string | null>(null);
  const [calMonth, setCalMonth]       = useState(new Date());
  const [calView, setCalView]         = useState<'month' | 'week'>('month');
  const [selectedDate, setSelectedDate] = useState<string | null>(null); // 'YYYY-MM-DD'
  const [notifyingId, setNotifyingId] = useState<string | null>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node))
        setShowUserMenu(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      if (!data.session) { navigate('/login'); return; }
      setSession(data.session);
      await loadData(data.session.user.email || '', data.session.user.id);
    });
  }, []);

  async function loadData(email: string, userId: string) {
    setLoading(true);
    try {
      let advId: string | null = null;
      if (email) {
        const { data } = await supabase.from('advertiser').select('id').eq('owner_email', email).maybeSingle();
        advId = data?.id || null;
      }
      if (!advId) {
        const { data } = await supabase.from('advertiser').select('id').eq('user_id', userId).maybeSingle();
        advId = data?.id || null;
      }
      if (!advId) { navigate('/partner'); return; }

      const [{ data: statsData }, { data: infoData }, { data: reqData }] = await Promise.all([
        supabase.from('advertiser_stats').select('*').eq('id', advId).single(),
        supabase.from('advertiser').select('id,business_name,owner_name,contact_phone,owner_phone,owner_email,description,service_areas,tier,is_approved').eq('id', advId).single(),
        supabase.from('collection_requests')
          .select('id,customer_name,customer_phone,address,details,status,created_at')
          .eq('advertiser_id', advId)
          .order('created_at', { ascending: false })
          .limit(100),
      ]);

      if (!statsData) { navigate('/partner'); return; }
      setStats(statsData);
      if (infoData) {
        setAdvInfo(infoData);
        setEditData(infoData);
      }
      setRequests(reqData || []);

      if (statsData.tier === 'FREE' && statsData.monthly_match_count >= 8)
        setShowUpgradeModal(true);
    } finally {
      setLoading(false);
    }
  }

  async function updateRequestStatus(reqId: string, newStatus: string) {
    setUpdatingId(reqId);
    try {
      await supabase.from('collection_requests').update({ status: newStatus }).eq('id', reqId);
      setRequests(prev => prev.map(r => r.id === reqId ? { ...r, status: newStatus } : r));
    } finally {
      setUpdatingId(null);
    }
  }

  async function notifyCustomer(req: Request) {
    setNotifyingId(req.id);
    try {
      await fetch('/api/notify/collection-confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: req.customer_phone,
          requestId: req.id.slice(0, 8).toUpperCase(),
          advertiserName: stats?.business_name,
          advertiserPhone: advInfo?.contact_phone || '',
          address: req.address,
        }),
      });
      alert('알림톡을 발송했습니다.');
    } catch {
      alert('알림 발송에 실패했습니다.');
    } finally {
      setNotifyingId(null);
    }
  }

  async function saveBusinessInfo() {
    if (!advInfo) return;
    setIsSaving(true);
    try {
      const { error } = await supabase.from('advertiser').update({
        business_name: editData.business_name,
        owner_name:    editData.owner_name,
        contact_phone: editData.contact_phone,
        description:   editData.description,
        service_areas: editData.service_areas,
      }).eq('id', advInfo.id);
      if (error) throw error;
      setAdvInfo(prev => prev ? { ...prev, ...editData } as AdvertiserInfo : prev);
      if (stats) setStats(prev => prev ? { ...prev, business_name: editData.business_name || prev.business_name } : prev);
      setEditMode(false);
      alert('업체 정보가 저장되었습니다.');
    } catch {
      alert('저장 중 오류가 발생했습니다.');
    } finally {
      setIsSaving(false);
    }
  }

  function addArea(area: string) {
    const trimmed = area.trim();
    if (!trimmed || editData.service_areas?.includes(trimmed)) return;
    setEditData(prev => ({ ...prev, service_areas: [...(prev.service_areas || []), trimmed] }));
    setAreaInput('');
  }

  function removeArea(area: string) {
    setEditData(prev => ({ ...prev, service_areas: (prev.service_areas || []).filter(a => a !== area) }));
  }


  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <Loader2 className="animate-spin text-emerald-500" size={32} />
    </div>
  );
  if (!stats) return null;

  const meta     = PLAN_META[stats.tier] || PLAN_META.FREE;
  const usagePct = Math.min((stats.monthly_match_count / stats.monthly_limit) * 100, 100);
  const isAtLimit  = stats.tier === 'FREE' && stats.monthly_match_count >= stats.monthly_limit;
  const isNearLimit = stats.tier === 'FREE' && stats.monthly_match_count >= 8;
  const pendingCount = requests.filter(r => r.status === 'PENDING' || r.status === 'MATCHED').length;

  const TABS: { id: Tab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'overview',  label: '개요',      icon: <LayoutDashboard size={14} /> },
    { id: 'requests',  label: '수거 신청', icon: <ClipboardList size={14} />, badge: pendingCount || undefined },
    { id: 'pool',      label: '공동 수거', icon: <Users size={14} /> },
    { id: 'business',  label: '업체 정보', icon: <Building2 size={14} /> },
    { id: 'calendar',  label: '일정',      icon: <Calendar size={14} /> },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <Helmet><title>파트너 대시보드 | 클린수거함</title></Helmet>

      {/* ── 헤더 ── */}
      <header className="sticky top-0 z-20">
        <div className="relative" style={{ background: 'linear-gradient(135deg, #0a3d1f 0%, #0f5c2e 40%, #1a7a40 70%, #0d4f28 100%)' }}>
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <div className="absolute -right-16 -top-16 w-64 h-64 rounded-full opacity-10" style={{ background: 'radial-gradient(circle, #4ade80, transparent)' }} />
            <div className="absolute -left-8 -bottom-8 w-40 h-40 rounded-full opacity-10" style={{ background: 'radial-gradient(circle, #86efac, transparent)' }} />
          </div>
          <div className="relative max-w-4xl mx-auto px-4 h-14 md:h-16 flex items-center justify-between gap-4">
            {/* 로고 */}
            <Link to="/" className="flex items-center gap-2.5 shrink-0">
              <div className="relative">
                <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: 'rgba(255,255,255,0.15)', border: '1px solid rgba(255,255,255,0.2)' }}>
                  <Recycle size={16} className="text-green-200" />
                </div>
                <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-400 rounded-full border-2 border-green-900" />
              </div>
              <div className="hidden sm:block">
                <div className="text-white font-black text-lg leading-none">클린<span style={{ color: '#86efac' }}>수거함</span></div>
                <div className="text-green-300 text-[9px] font-medium mt-0.5 tracking-widest uppercase">Partner</div>
              </div>
            </Link>

            {/* 메뉴 */}
            <nav className="hidden md:flex items-center gap-1">
              {TABS.map(tab => (
                <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                  className="relative flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all"
                  style={activeTab === tab.id
                    ? { background: 'rgba(134,239,172,0.25)', border: '1px solid rgba(134,239,172,0.4)', color: '#86efac' }
                    : { background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.7)' }}>
                  {tab.icon} {tab.label}
                  {tab.badge ? (
                    <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-[9px] font-black rounded-full flex items-center justify-center">{tab.badge}</span>
                  ) : null}
                </button>
              ))}
              <Link to="/" className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition-all" style={{ color: 'rgba(255,255,255,0.5)' }}>
                <Map size={13} /> 지도
              </Link>
            </nav>

            {/* 유저 메뉴 */}
            <div className="relative shrink-0" ref={menuRef}>
              <button onClick={() => setShowUserMenu(v => !v)}
                className="flex items-center gap-2 px-2 py-1 rounded-xl transition-all"
                style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.15)' }}>
                <img
                  src={session?.user?.user_metadata?.avatar_url || `https://api.dicebear.com/7.x/thumbs/svg?seed=${session?.user?.id}`}
                  alt="profile" className="w-7 h-7 rounded-lg object-cover"
                  style={{ border: '1.5px solid rgba(134,239,172,0.4)' }}
                />
                <div className="hidden sm:block text-left">
                  <p className="text-xs font-bold text-white leading-tight max-w-[80px] truncate">{stats.business_name}</p>
                  <p className="text-[9px]" style={{ color: stats.tier === 'GOLD' ? '#fbbf24' : stats.tier === 'SILVER' ? '#93c5fd' : '#d1d5db' }}>{meta.label} 플랜</p>
                </div>
                <ChevronDown size={12} className={`text-white/50 transition-transform ${showUserMenu ? 'rotate-180' : ''}`} />
              </button>
              <AnimatePresence>
                {showUserMenu && (
                  <motion.div initial={{ opacity: 0, scale: 0.95, y: 8 }} animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: 8 }} transition={{ duration: 0.12 }}
                    className="absolute right-0 top-full mt-2 w-52 rounded-2xl shadow-2xl overflow-hidden z-[200]"
                    style={{ background: '#fff', border: '0.5px solid #e5e3dc' }}>
                    <div className="px-4 py-3 border-b border-gray-100" style={{ background: 'linear-gradient(135deg,#f0fdf4,#dcfce7)' }}>
                      <p className="text-sm font-bold text-gray-900 truncate">{stats.business_name}</p>
                      <p className="text-[11px] text-gray-500 mt-0.5">{session?.user?.email}</p>
                    </div>
                    <div className="p-2 space-y-0.5">
                      <button onClick={() => { setShowUserMenu(false); loadData(session.user.email||'', session.user.id); }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-gray-700 hover:bg-gray-50 transition-colors">
                        <RefreshCw size={14} /> 새로고침
                      </button>
                      {meta.nextPlan && (
                        <button onClick={() => { setShowUserMenu(false); setShowUpgradeModal(true); }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-amber-600 hover:bg-amber-50 transition-colors">
                          <Star size={14} /> 플랜 업그레이드
                        </button>
                      )}
                      <div className="h-px bg-gray-100 my-1" />
                      <button onClick={async () => { setShowUserMenu(false); await supabase.auth.signOut(); navigate('/'); }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-red-600 hover:bg-red-50 transition-colors">
                        <LogOut size={14} /> 로그아웃
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* 모바일 탭 */}
          <div className="md:hidden flex border-t border-white/10">
            {TABS.map(tab => (
              <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                className="relative flex-1 flex flex-col items-center gap-0.5 py-2 text-[10px] font-bold transition-all"
                style={activeTab === tab.id ? { color: '#86efac', borderBottom: '2px solid #86efac' } : { color: 'rgba(255,255,255,0.5)' }}>
                {tab.icon}
                {tab.label}
                {tab.badge ? <span className="absolute top-1 right-1/4 w-3.5 h-3.5 bg-red-500 text-white text-[8px] font-black rounded-full flex items-center justify-center">{tab.badge}</span> : null}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-5 pb-20 space-y-4">

        {/* ── 한도 경고 배너 ── */}
        <AnimatePresence>
          {isAtLimit && (
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
              className="bg-red-50 border border-red-200 rounded-2xl p-4 flex items-start gap-3">
              <AlertTriangle size={18} className="text-red-500 shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-bold text-red-700">이번 달 매칭 한도 초과</p>
                <p className="text-xs text-red-600 mt-0.5">FREE 플랜은 월 10건 한도입니다. 신규 매칭이 배정되지 않습니다.</p>
              </div>
              <button onClick={() => setShowUpgradeModal(true)} className="shrink-0 text-xs font-bold text-white bg-red-500 hover:bg-red-600 px-3 py-1.5 rounded-lg">업그레이드</button>
            </motion.div>
          )}
          {isNearLimit && !isAtLimit && (
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
              className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-center gap-3">
              <Zap size={16} className="text-amber-500 shrink-0" />
              <p className="text-xs text-amber-700 flex-1">한도까지 <strong>{stats.monthly_limit - stats.monthly_match_count}건</strong> 남았습니다.</p>
              <button onClick={() => setShowUpgradeModal(true)} className="shrink-0 text-xs font-bold text-white bg-amber-500 px-3 py-1.5 rounded-lg">업그레이드</button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ══════════════════════════════════════════ */}
        {/* 탭 1: 개요                                  */}
        {/* ══════════════════════════════════════════ */}
        {activeTab === 'overview' && (
          <div className="space-y-4">
            {/* 이번 달 매칭 현황 */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-bold text-gray-900">이번 달 매칭 현황</h2>
                <span className="text-xs text-gray-400">{new Date().getMonth() + 1}월</span>
              </div>
              <div className="flex items-end justify-between mb-2">
                <div>
                  <span className="text-4xl font-black text-gray-900">{stats.monthly_match_count}</span>
                  <span className="text-gray-400 text-sm ml-1">/ {stats.monthly_limit >= 999999 ? '무제한' : `${stats.monthly_limit}건`}</span>
                </div>
                <span className="text-sm font-bold" style={{ color: meta.color }}>{Math.round(usagePct)}%</span>
              </div>
              <div className="h-3 bg-gray-100 rounded-full overflow-hidden mb-2">
                <motion.div initial={{ width: 0 }} animate={{ width: `${usagePct}%` }} transition={{ duration: 0.8 }}
                  className="h-full rounded-full"
                  style={{ background: usagePct >= 100 ? '#ef4444' : usagePct >= 80 ? '#f59e0b' : 'linear-gradient(90deg,#0a3d1f,#1a7a40)' }} />
              </div>
              {stats.tier === 'FREE' && (
                <p className="text-xs text-gray-400">
                  {stats.monthly_limit - stats.monthly_match_count > 0 ? `${stats.monthly_limit - stats.monthly_match_count}건 더 받을 수 있어요` : '한도를 모두 사용했습니다'}
                  {' · '}<button onClick={() => setShowUpgradeModal(true)} className="text-emerald-600 font-bold underline">무제한 업그레이드 →</button>
                </p>
              )}
            </div>

            {/* 통계 카드 */}
            <div className="grid grid-cols-4 gap-3">
              {[
                { label: '총 매칭',     value: stats.total_matches,      icon: <Truck size={15} className="text-emerald-600" /> },
                { label: '완료',        value: stats.completed_matches,   icon: <CheckCircle size={15} className="text-blue-600" /> },
                { label: '이번 달',     value: stats.this_month_matches,  icon: <TrendingUp size={15} className="text-purple-600" /> },
                { label: '대기 신청',   value: pendingCount,              icon: <Clock size={15} className="text-amber-500" /> },
              ].map(({ label, value, icon }) => (
                <div key={label} className="bg-white rounded-xl border border-gray-100 p-3 text-center shadow-sm">
                  <div className="flex justify-center mb-1">{icon}</div>
                  <p className="text-xl font-black text-gray-900">{value}</p>
                  <p className="text-[11px] text-gray-400">{label}</p>
                </div>
              ))}
            </div>

            {/* 최근 신청 미리보기 */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-sm font-bold text-gray-700">최근 수거 신청</h2>
                <button onClick={() => setActiveTab('requests')} className="text-xs text-emerald-600 font-bold flex items-center gap-0.5">
                  전체보기 <ChevronRight size={13} />
                </button>
              </div>
              {requests.slice(0, 3).length === 0 ? (
                <div className="bg-white rounded-2xl border border-gray-100 p-6 text-center">
                  <Truck size={24} className="mx-auto mb-2 text-gray-200" />
                  <p className="text-sm text-gray-400">아직 매칭된 신청이 없어요</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {requests.slice(0, 3).map(req => <RequestCard key={req.id} req={req} onStatusChange={updateRequestStatus} onNotify={notifyCustomer} updatingId={updatingId} notifyingId={notifyingId} compact />)}
                </div>
              )}
            </div>

            {/* 빠른 링크 */}
            <div className="grid grid-cols-2 gap-2">
              <button onClick={() => setActiveTab('requests')} className="bg-white rounded-xl border border-gray-100 p-4 flex items-center gap-2 hover:border-emerald-200 transition-colors shadow-sm text-left">
                <ClipboardList size={16} className="text-emerald-600" />
                <div>
                  <p className="text-xs font-bold text-gray-900">수거 신청 관리</p>
                  <p className="text-[10px] text-gray-400">신청 목록 & 상태 변경</p>
                </div>
              </button>
              <Link to="/pool/advertiser" className="bg-white rounded-xl border border-gray-100 p-4 flex items-center gap-2 hover:border-emerald-200 transition-colors shadow-sm">
                <Users size={16} className="text-emerald-600" />
                <div>
                  <p className="text-xs font-bold text-gray-900">공동 수거 관리</p>
                  <p className="text-[10px] text-gray-400">풀 등록 & 참여자 확인</p>
                </div>
              </Link>
              <button onClick={() => setActiveTab('business')} className="bg-white rounded-xl border border-gray-100 p-4 flex items-center gap-2 hover:border-blue-200 transition-colors shadow-sm text-left">
                <Building2 size={16} className="text-blue-500" />
                <div>
                  <p className="text-xs font-bold text-gray-900">업체 정보 수정</p>
                  <p className="text-[10px] text-gray-400">서비스 지역 & 연락처</p>
                </div>
              </button>
              <button onClick={() => setActiveTab('calendar')} className="bg-white rounded-xl border border-gray-100 p-4 flex items-center gap-2 hover:border-purple-200 transition-colors shadow-sm text-left">
                <Calendar size={16} className="text-purple-500" />
                <div>
                  <p className="text-xs font-bold text-gray-900">수거 일정</p>
                  <p className="text-[10px] text-gray-400">월별 달력 보기</p>
                </div>
              </button>
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════ */}
        {/* 탭 2: 수거 신청                             */}
        {/* ══════════════════════════════════════════ */}
        {activeTab === 'requests' && (
          <div id="requests" className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-gray-700">수거 신청 목록 <span className="text-gray-400 font-normal">({requests.length}건)</span></h2>
              <div className="flex gap-1 text-[10px]">
                <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 font-bold">대기 {requests.filter(r=>r.status==='PENDING'||r.status==='MATCHED').length}</span>
                <span className="px-2 py-0.5 rounded-full bg-green-50 text-green-700 font-bold">완료 {requests.filter(r=>r.status==='COMPLETED').length}</span>
              </div>
            </div>
            {requests.length === 0 ? (
              <div className="bg-white rounded-2xl border border-gray-100 p-10 text-center">
                <Package size={32} className="mx-auto mb-3 text-gray-200" />
                <p className="text-sm text-gray-400">아직 수거 신청이 없어요</p>
              </div>
            ) : (
              requests.map(req => <RequestCard key={req.id} req={req} onStatusChange={updateRequestStatus} onNotify={notifyCustomer} updatingId={updatingId} notifyingId={notifyingId} />)
            )}
          </div>
        )}

        {/* ══════════════════════════════════════════ */}
        {/* 탭 3: 업체 정보                             */}
        {/* ══════════════════════════════════════════ */}
        {activeTab === 'business' && advInfo && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-gray-700">업체 정보</h2>
              {!editMode ? (
                <button onClick={() => setEditMode(true)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-colors">
                  <Edit3 size={12} /> 수정하기
                </button>
              ) : (
                <div className="flex gap-2">
                  <button onClick={() => { setEditMode(false); setEditData(advInfo); }} className="px-3 py-1.5 rounded-xl text-xs font-bold bg-gray-100 text-gray-600 hover:bg-gray-200 transition-colors">취소</button>
                  <button onClick={saveBusinessInfo} disabled={isSaving}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50 transition-colors">
                    {isSaving ? <Loader2 size={12} className="animate-spin" /> : <Save size={12} />} 저장
                  </button>
                </div>
              )}
            </div>

            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              {/* 플랜 배지 */}
              <div className="px-5 py-3 flex items-center justify-between" style={{ background: meta.bg }}>
                <span className="text-xs font-bold" style={{ color: meta.color }}>{meta.label} 플랜</span>
                {meta.nextPlan && (
                  <button onClick={() => setShowUpgradeModal(true)} className="text-xs font-bold underline" style={{ color: meta.color }}>
                    {meta.nextPlan}으로 업그레이드 →
                  </button>
                )}
              </div>

              <div className="p-5 space-y-4">
                <Field label="업체명" value={editData.business_name} editMode={editMode}
                  onChange={v => setEditData(p => ({ ...p, business_name: v }))} />
                <Field label="대표자명" value={editData.owner_name} editMode={editMode}
                  onChange={v => setEditData(p => ({ ...p, owner_name: v }))} />
                <Field label="고객 연락처" value={editData.contact_phone} editMode={editMode} type="tel"
                  onChange={v => setEditData(p => ({ ...p, contact_phone: v }))} />
                <Field label="이메일 (변경불가)" value={advInfo.owner_email} editMode={false} />
                <div>
                  <label className="text-xs font-bold text-gray-500 mb-1.5 block">업체 소개</label>
                  {editMode ? (
                    <textarea value={editData.description || ''} onChange={e => setEditData(p => ({ ...p, description: e.target.value }))}
                      rows={3} placeholder="업체 소개를 입력하세요"
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-emerald-500 outline-none resize-none" />
                  ) : (
                    <p className="text-sm text-gray-700 bg-gray-50 rounded-xl px-4 py-3">{advInfo.description || '소개 없음'}</p>
                  )}
                </div>

                {/* 서비스 지역 */}
                <div>
                  <label className="text-xs font-bold text-gray-500 mb-2 flex items-center gap-1.5">
                    <MapPin size={12} /> 서비스 지역
                  </label>
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {(editMode ? editData.service_areas : advInfo.service_areas)?.map(area => (
                      <span key={area} className="flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-100">
                        {area}
                        {editMode && (
                          <button onClick={() => removeArea(area)} className="text-emerald-400 hover:text-red-500 transition-colors">
                            <X size={10} />
                          </button>
                        )}
                      </span>
                    ))}
                    {(editMode ? editData.service_areas : advInfo.service_areas)?.length === 0 && (
                      <span className="text-xs text-gray-400">서비스 지역 없음</span>
                    )}
                  </div>
                  {editMode && (
                    <div className="space-y-2">
                      <div className="flex gap-2">
                        <input value={areaInput} onChange={e => setAreaInput(e.target.value)}
                          onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addArea(areaInput))}
                          placeholder="지역 직접 입력 후 Enter"
                          className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500 outline-none" />
                        <button onClick={() => addArea(areaInput)} className="px-3 py-2 bg-emerald-600 text-white rounded-xl text-sm font-bold hover:bg-emerald-700">
                          <Plus size={14} />
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {DISTRICT_OPTIONS.filter(d => !editData.service_areas?.includes(d)).slice(0, 12).map(d => (
                          <button key={d} onClick={() => addArea(d)}
                            className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-gray-100 text-gray-600 hover:bg-emerald-50 hover:text-emerald-700 transition-colors">
                            + {d}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════ */}
        {/* 탭 3-1: 공동 수거                            */}
        {/* ══════════════════════════════════════════ */}
        {activeTab === 'pool' && (
          <PoolTab navigate={navigate} />
        )}

        {/* ══════════════════════════════════════════ */}
        {/* 탭 4: 일정                                  */}
        {/* ══════════════════════════════════════════ */}
        {activeTab === 'calendar' && (
          <CalendarTab
            requests={requests}
            calMonth={calMonth}
            setCalMonth={setCalMonth}
            calView={calView}
            setCalView={setCalView}
            selectedDate={selectedDate}
            setSelectedDate={setSelectedDate}
            onStatusChange={updateRequestStatus}
            updatingId={updatingId}
          />
        )}
      </main>

      {/* ── 업그레이드 모달 ── */}
      <AnimatePresence>
        {showUpgradeModal && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
            <motion.div initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 40 }}
              className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between"
                style={{ background: 'linear-gradient(135deg,#0a3d1f,#1a7a40)' }}>
                <div>
                  <h3 className="text-sm font-bold text-white">플랜 업그레이드</h3>
                  <p className="text-[10px] text-green-300 mt-0.5">무제한 매칭으로 더 많은 고객을</p>
                </div>
                <button onClick={() => setShowUpgradeModal(false)} className="p-2 text-white/60 hover:text-white bg-white/10 rounded-full"><X size={15} /></button>
              </div>
              <div className="p-5 space-y-3">
                {isAtLimit && (
                  <div className="bg-red-50 border border-red-100 rounded-xl p-3 flex items-center gap-2">
                    <AlertTriangle size={15} className="text-red-500" />
                    <p className="text-xs text-red-600 font-semibold">10건 한도를 모두 사용했습니다. 업그레이드해야 신청을 더 받을 수 있어요.</p>
                  </div>
                )}
                {['SILVER', 'GOLD'].map(planId => {
                  const price    = planId === 'SILVER' ? 49000 : 99000;
                  const features = planId === 'SILVER'
                    ? ['지역 3개', '무제한 매칭', '우선 노출', '카카오 알림톡']
                    : ['지역 무제한', '무제한 매칭', '최상단 노출', '전담 매니저'];
                  return (
                    <div key={planId} onClick={() => setSelectedUpgrade(planId)}
                      className={`p-4 rounded-2xl border-2 cursor-pointer transition-all ${selectedUpgrade === planId ? 'border-emerald-500 bg-emerald-50' : 'border-gray-100 hover:border-gray-300'}`}>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${selectedUpgrade === planId ? 'border-emerald-500 bg-emerald-500' : 'border-gray-300'}`}>
                            {selectedUpgrade === planId && <div className="w-2 h-2 rounded-full bg-white" />}
                          </div>
                          <span className="text-sm font-bold text-gray-900">{planId === 'SILVER' ? '실버' : '골드'}</span>
                          {planId === 'GOLD' && <span className="text-[10px] bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded font-bold">추천</span>}
                        </div>
                        <div className="text-right">
                          <span className="text-sm font-black text-gray-900">₩{price.toLocaleString()}/월</span>
                          <p className="text-[10px] text-gray-400">연간 결제 시 14% 할인</p>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-1.5 ml-6">
                        {features.map(f => <span key={f} className="text-[10px] bg-white border border-gray-200 text-gray-600 px-2 py-0.5 rounded-full">{f}</span>)}
                      </div>
                    </div>
                  );
                })}
                <Link to="/partner" onClick={() => setShowUpgradeModal(false)}
                  className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl text-sm font-bold text-white"
                  style={{ background: 'linear-gradient(135deg,#0a3d1f,#1a7a40)' }}>
                  {selectedUpgrade === 'SILVER' ? '실버' : '골드'}로 업그레이드 <ChevronRight size={15} />
                </Link>
                <button onClick={() => setShowUpgradeModal(false)} className="w-full py-3 text-sm text-gray-400 font-medium">나중에</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ── 수거 신청 카드 컴포넌트 ── */
function RequestCard({
  req, onStatusChange, onNotify, updatingId, notifyingId, compact = false,
}: {
  req: Request;
  onStatusChange: (id: string, status: string) => Promise<void>;
  onNotify: (req: Request) => Promise<void>;
  updatingId: string | null;
  notifyingId: string | null;
  compact?: boolean;
}) {
  const sf = STATUS_FLOW[req.status] || STATUS_FLOW.PENDING;
  const isUpdating  = updatingId  === req.id;
  const isNotifying = notifyingId === req.id;
  const dateStr = new Date(req.created_at).toLocaleDateString('ko-KR', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });

  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2" style={{ background: sf.bg }}>
        <span className="text-[11px] font-bold" style={{ color: sf.color }}>{sf.label}</span>
        <span className="text-[10px] text-gray-400">{dateStr}</span>
      </div>
      <div className="p-4">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-gray-900">{req.customer_name || '이름 없음'}</p>
            <p className="text-xs text-gray-500 truncate mt-0.5">{req.address}</p>
            {!compact && req.details && <p className="text-xs text-blue-500 mt-0.5 truncate">{req.details}</p>}
          </div>
          {/* 전화 버튼 */}
          <a href={`tel:${req.customer_phone}`}
            className="shrink-0 flex items-center gap-1.5 px-3 py-2.5 rounded-xl font-bold text-xs text-white transition-colors"
            style={{ background: 'linear-gradient(135deg,#0a3d1f,#1a7a40)' }}>
            <Phone size={13} />
            <span className="hidden sm:inline">{req.customer_phone}</span>
            <span className="sm:hidden">전화</span>
          </a>
        </div>

        {!compact && (
          <div className="flex items-center gap-2 flex-wrap">
            {/* 상태 변경 버튼 */}
            {sf.next && (
              <button onClick={() => onStatusChange(req.id, sf.next)} disabled={isUpdating}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-white transition-colors disabled:opacity-50"
                style={{ background: sf.next === 'COMPLETED' ? '#16a34a' : '#2563eb' }}>
                {isUpdating ? <Loader2 size={11} className="animate-spin" /> : <CheckCircle size={11} />}
                {sf.nextLabel}
              </button>
            )}
            {/* 취소 버튼 */}
            {req.status !== 'CANCELLED' && req.status !== 'COMPLETED' && (
              <button onClick={() => onStatusChange(req.id, 'CANCELLED')} disabled={isUpdating}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-gray-600 bg-gray-100 hover:bg-gray-200 transition-colors disabled:opacity-50">
                <X size={11} /> 취소
              </button>
            )}
            {/* 알림 발송 버튼 */}
            {req.status !== 'CANCELLED' && (
              <button onClick={() => onNotify(req)} disabled={isNotifying}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-yellow-700 bg-yellow-50 hover:bg-yellow-100 transition-colors disabled:opacity-50 ml-auto">
                {isNotifying ? <Loader2 size={11} className="animate-spin" /> : <Bell size={11} />}
                알림 발송
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/* ── 공동 수거 탭 ── */
function PoolTab({ navigate }: { navigate: (path: string) => void }) {
  const [pools, setPools] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [advId, setAdvId] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      if (!data.session) return;
      const email = data.session.user.email || '';
      const userId = data.session.user.id;

      let id: string | null = null;
      if (email) {
        const { data: d } = await supabase.from('advertiser').select('id').eq('owner_email', email).maybeSingle();
        id = d?.id || null;
      }
      if (!id) {
        const { data: d } = await supabase.from('advertiser').select('id').eq('user_id', userId).maybeSingle();
        id = d?.id || null;
      }
      setAdvId(id);
      if (id) {
        const { data: poolData } = await supabase
          .from('collection_pools')
          .select('id,title,district,target_kg,current_kg,participant_count,status,scheduled_date,expires_at')
          .eq('advertiser_id', id)
          .order('created_at', { ascending: false });
        setPools(poolData || []);
      }
      setLoading(false);
    });
  }, []);

  const STATUS_LABEL: Record<string, { label: string; color: string; bg: string }> = {
    OPEN:      { label: '모집중',   color: '#059669', bg: '#f0fdf4' },
    CONFIRMED: { label: '목표달성', color: '#2563eb', bg: '#eff6ff' },
    SCHEDULED: { label: '일정확정', color: '#7c3aed', bg: '#f5f3ff' },
    COMPLETED: { label: '완료',    color: '#6b7280', bg: '#f9fafb' },
    CANCELLED: { label: '취소',    color: '#9ca3af', bg: '#f3f4f6' },
  };

  if (loading) return (
    <div className="flex items-center justify-center py-20">
      <Loader2 className="animate-spin text-emerald-500" size={24} />
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-gray-700">공동 수거 풀 관리</h2>
        <button onClick={() => navigate('/pool/advertiser')}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 transition-colors">
          <Plus size={13} /> 새 풀 등록
        </button>
      </div>

      {pools.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-10 text-center">
          <Users size={32} className="mx-auto mb-3 text-gray-200" />
          <p className="text-sm text-gray-400 mb-3">등록된 공동 수거 풀이 없어요</p>
          <button onClick={() => navigate('/pool/advertiser')}
            className="px-4 py-2 rounded-xl text-sm font-bold bg-emerald-600 text-white hover:bg-emerald-700 transition-colors">
            첫 번째 풀 만들기
          </button>
        </div>
      ) : (
        pools.map(pool => {
          const sm = STATUS_LABEL[pool.status] || STATUS_LABEL.OPEN;
          const pct = Math.min(Math.round((pool.current_kg / pool.target_kg) * 100), 100);
          return (
            <div key={pool.id} className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="flex items-center justify-between px-4 py-2" style={{ background: sm.bg }}>
                <span className="text-[11px] font-bold" style={{ color: sm.color }}>{sm.label}</span>
                <span className="text-[10px] text-gray-400">{pool.district}</span>
              </div>
              <div className="p-4">
                <p className="text-sm font-bold text-gray-900 mb-1">{pool.title}</p>
                <div className="flex items-center justify-between text-xs text-gray-500 mb-2">
                  <span>{pool.current_kg}kg / {pool.target_kg}kg</span>
                  <span>{pool.participant_count}명 참여</span>
                </div>
                <div className="h-2 bg-gray-100 rounded-full overflow-hidden mb-1">
                  <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: pct >= 100 ? '#16a34a' : 'linear-gradient(90deg,#0a3d1f,#22c55e)' }} />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold" style={{ color: sm.color }}>{pct}%</span>
                  <button onClick={() => navigate('/pool/advertiser')}
                    className="text-xs text-emerald-600 font-bold hover:underline">
                    상세 관리 →
                  </button>
                </div>
                {pool.scheduled_date && (
                  <p className="text-[11px] text-purple-600 mt-1.5 flex items-center gap-1">
                    <Calendar size={10} /> 수거 예정일: {new Date(pool.scheduled_date).toLocaleDateString('ko-KR')}
                  </p>
                )}
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}

/* ── 일정 탭 ── */
function CalendarTab({
  requests, calMonth, setCalMonth, calView, setCalView,
  selectedDate, setSelectedDate, onStatusChange, updatingId,
}: {
  requests: Request[];
  calMonth: Date;
  setCalMonth: (d: Date) => void;
  calView: 'month' | 'week';
  setCalView: (v: 'month' | 'week') => void;
  selectedDate: string | null;
  setSelectedDate: (d: string | null) => void;
  onStatusChange: (id: string, status: string) => Promise<void>;
  updatingId: string | null;
}) {
  // 날짜별 요약 맵 'YYYY-MM-DD' → { total, completed }
  const dayMap: Record<string, { total: number; completed: number }> = {};
  requests.forEach(r => {
    const key = r.created_at.slice(0, 10);
    if (!dayMap[key]) dayMap[key] = { total: 0, completed: 0 };
    dayMap[key].total++;
    if (r.status === 'COMPLETED') dayMap[key].completed++;
  });

  const todayStr = new Date().toISOString().slice(0, 10);
  const year  = calMonth.getFullYear();
  const month = calMonth.getMonth();

  // 주별 보기: calMonth 기준 주의 일요일~토요일
  const weekStart = (() => {
    const d = new Date(calMonth);
    d.setDate(d.getDate() - d.getDay());
    return d;
  })();
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart);
    d.setDate(d.getDate() + i);
    return d;
  });

  // 선택된 날짜 or 오늘의 수거 내역
  const activeDate = selectedDate || todayStr;
  const filtered = requests
    .filter(r => r.created_at.slice(0, 10) === activeDate)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  const totalCompleted = requests.filter(r => r.status === 'COMPLETED').length;
  const totalPending   = requests.filter(r => ['PENDING','MATCHED','CONFIRMED'].includes(r.status)).length;

  function toKey(d: Date) { return d.toISOString().slice(0, 10); }

  function DayCell({ dateKey, label, sub }: { dateKey: string; label: string; sub?: string }) {
    const info    = dayMap[dateKey];
    const isToday = dateKey === todayStr;
    const isSel   = dateKey === activeDate;
    const allDone = info && info.completed === info.total;
    return (
      <button onClick={() => setSelectedDate(dateKey === selectedDate ? null : dateKey)}
        className={`relative flex flex-col items-center justify-center rounded-xl transition-all border
          ${isSel ? 'border-emerald-500 bg-emerald-50' : isToday ? 'border-emerald-300 bg-emerald-50/50' : info ? 'border-gray-100 bg-white hover:border-emerald-200' : 'border-transparent hover:bg-gray-50'}`}>
        {sub && <span className="text-[9px] text-gray-400 mt-1">{sub}</span>}
        <span className={`text-sm font-bold ${isSel ? 'text-emerald-700' : isToday ? 'text-emerald-600' : 'text-gray-700'}`}>{label}</span>
        {info ? (
          <span className={`text-[9px] font-bold mt-0.5 ${allDone ? 'text-green-600' : 'text-amber-600'}`}>{info.total}건</span>
        ) : <span className="text-[9px] text-transparent">·</span>}
        {info && <div className={`absolute top-1 right-1 w-1.5 h-1.5 rounded-full ${allDone ? 'bg-green-400' : 'bg-amber-400'}`} />}
      </button>
    );
  }

  return (
    <div className="flex flex-col md:flex-row gap-4 items-start">

      {/* ── 좌측: 달력 ── */}
      <div className="w-full md:w-72 shrink-0 bg-white rounded-2xl border border-gray-100 shadow-sm p-4 md:sticky md:top-20">
        {/* 월/주 토글 + 네비게이션 */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex bg-gray-100 rounded-lg p-0.5 text-xs font-bold">
            {(['month','week'] as const).map(v => (
              <button key={v} onClick={() => setCalView(v)}
                className={`px-2.5 py-1 rounded-md transition-all ${calView === v ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'}`}>
                {v === 'month' ? '월별' : '주별'}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1">
            <button onClick={() => setCalMonth(new Date(year, month - (calView === 'month' ? 1 : 0), calView === 'week' ? calMonth.getDate() - 7 : 1))}
              className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors">
              <ChevronLeft size={14} className="text-gray-500" />
            </button>
            <span className="text-xs font-bold text-gray-700 w-20 text-center">
              {calView === 'month'
                ? `${year}.${String(month + 1).padStart(2, '0')}`
                : `${month + 1}월 ${calMonth.getDate()}일~`}
            </span>
            <button onClick={() => setCalMonth(new Date(year, month + (calView === 'month' ? 1 : 0), calView === 'week' ? calMonth.getDate() + 7 : 1))}
              className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors">
              <ChevronRight size={14} className="text-gray-500" />
            </button>
          </div>
        </div>

        {/* 요일 헤더 */}
        <div className="grid grid-cols-7 mb-1">
          {['일','월','화','수','목','금','토'].map((d, i) => (
            <div key={d} className={`text-center text-[10px] font-bold py-1 ${i === 0 ? 'text-red-400' : i === 6 ? 'text-blue-400' : 'text-gray-400'}`}>{d}</div>
          ))}
        </div>

        {/* 월별 그리드 */}
        {calView === 'month' && (() => {
          const firstDay   = new Date(year, month, 1).getDay();
          const daysInMonth = new Date(year, month + 1, 0).getDate();
          return (
            <div className="grid grid-cols-7 gap-0.5">
              {Array.from({ length: firstDay }).map((_, i) => <div key={`e${i}`} />)}
              {Array.from({ length: daysInMonth }, (_, i) => i + 1).map(day => {
                const dateKey = `${year}-${String(month + 1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
                return (
                  <div key={day} className="aspect-square">
                    <DayCell dateKey={dateKey} label={String(day)} />
                  </div>
                );
              })}
            </div>
          );
        })()}

        {/* 주별 그리드 */}
        {calView === 'week' && (
          <div className="grid grid-cols-7 gap-0.5">
            {weekDays.map(d => {
              const dateKey = toKey(d);
              return (
                <div key={dateKey} className="aspect-square">
                  <DayCell dateKey={dateKey} label={String(d.getDate())} />
                </div>
              );
            })}
          </div>
        )}

        {/* 범례 */}
        <div className="flex items-center gap-3 mt-3 text-[10px] text-gray-400">
          <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-green-400" /> 완료</div>
          <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-amber-400" /> 진행중</div>
        </div>
      </div>

      {/* ── 우측: 요약 + 수거 내역 ── */}
      <div className="flex-1 min-w-0 space-y-3">
        {/* 요약 */}
        <div className="grid grid-cols-4 gap-2">
          {[
            { label: '전체',   value: requests.length, color: '#6b7280', bg: '#f9fafb' },
            { label: '진행중', value: totalPending,     color: '#d97706', bg: '#fffbeb' },
            { label: '완료',   value: totalCompleted,   color: '#16a34a', bg: '#f0fdf4' },
            { label: '수거일', value: Object.keys(dayMap).length, color: '#7c3aed', bg: '#f5f3ff' },
          ].map(({ label, value, color, bg }) => (
            <div key={label} className="rounded-xl p-3 text-center" style={{ background: bg }}>
              <p className="text-xl font-black" style={{ color }}>{value}</p>
              <p className="text-[10px] text-gray-500 mt-0.5">{label}</p>
            </div>
          ))}
        </div>

        {/* 선택된 날짜 수거 내역 */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-bold text-gray-700">
              {new Date(activeDate + 'T00:00:00').toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'short' })} 수거 내역
            </h3>
            {selectedDate && (
              <button onClick={() => setSelectedDate(null)} className="text-xs text-gray-400 hover:text-gray-600 flex items-center gap-0.5">
                <X size={12} /> 초기화
              </button>
            )}
          </div>

          {filtered.length === 0 ? (
            <div className="bg-white rounded-2xl border border-gray-100 p-8 text-center">
              <Calendar size={28} className="mx-auto mb-2 text-gray-200" />
              <p className="text-sm text-gray-400">이 날 수거 내역이 없어요</p>
            </div>
          ) : (
            <div className="space-y-2">
              {filtered.map(req => {
                const sf = STATUS_FLOW[req.status] || STATUS_FLOW.PENDING;
                const timeStr = new Date(req.created_at).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });
                return (
                  <div key={req.id} className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
                    <div className="flex items-center justify-between px-4 py-2" style={{ background: sf.bg }}>
                      <span className="text-[11px] font-bold" style={{ color: sf.color }}>{sf.label}</span>
                      <span className="text-[10px] text-gray-400">{timeStr}</span>
                    </div>
                    <div className="p-3 flex items-center gap-3">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-gray-900">{req.customer_name || '이름 없음'}</p>
                        <p className="text-[11px] text-gray-400 truncate">{req.address}</p>
                        {req.details && <p className="text-[11px] text-blue-400 truncate">{req.details}</p>}
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {sf.next && (
                          <button onClick={() => onStatusChange(req.id, sf.next)} disabled={updatingId === req.id}
                            className="p-2 rounded-lg text-white disabled:opacity-50 transition-colors"
                            style={{ background: sf.next === 'COMPLETED' ? '#16a34a' : '#2563eb' }}
                            title={sf.nextLabel}>
                            {updatingId === req.id ? <Loader2 size={13} className="animate-spin" /> : <CheckCircle size={13} />}
                          </button>
                        )}
                        <a href={`tel:${req.customer_phone}`}
                          className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-white text-xs font-bold"
                          style={{ background: 'linear-gradient(135deg,#0a3d1f,#1a7a40)' }}>
                          <Phone size={13} />{req.customer_phone}
                        </a>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ── 업체정보 필드 컴포넌트 ── */
function Field({ label, value, editMode, onChange, type = 'text' }: {
  label: string; value?: string; editMode: boolean;
  onChange?: (v: string) => void; type?: string;
}) {
  return (
    <div>
      <label className="text-xs font-bold text-gray-500 mb-1.5 block">{label}</label>
      {editMode && onChange ? (
        <input type={type} value={value || ''} onChange={e => onChange(e.target.value)}
          className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-emerald-500 outline-none" />
      ) : (
        <p className="text-sm text-gray-700 bg-gray-50 rounded-xl px-4 py-2.5">{value || '—'}</p>
      )}
    </div>
  );
}
