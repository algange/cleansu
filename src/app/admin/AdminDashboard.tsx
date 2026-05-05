import React, { useEffect, useRef, useState } from 'react';
import {
  Truck, Users, Phone, TrendingUp, CheckCircle, Clock, AlertCircle,
  RefreshCw, MapPin, Upload, Trash2, Zap, Leaf, BarChart2,
  Activity, ShoppingBag, Bell, Database, Globe, Crown,
  Edit3, X, Eye, Navigation, ExternalLink, Check, Ban, Search,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';

type Tab = 'overview' | 'reports' | 'requests' | 'advertisers' | 'bins' | 'eco' | 'pools';

const STATUS_MAP: Record<string, { label: string; color: string }> = {
  PENDING:   { label: '대기',   color: 'bg-amber-100 text-amber-700' },
  MATCHED:   { label: '매칭됨', color: 'bg-blue-100 text-blue-700' },
  CONFIRMED: { label: '확인됨', color: 'bg-purple-100 text-purple-700' },
  COMPLETED: { label: '완료',   color: 'bg-green-100 text-green-700' },
  CANCELLED: { label: '취소',   color: 'bg-gray-100 text-gray-500' },
};

function KpiCard({ label, value, sub, icon: Icon, color = 'text-gray-900', badge }: {
  label: string; value: string | number; sub?: string;
  icon: React.ElementType; color?: string; badge?: number;
}) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm relative">
      {badge != null && badge > 0 && (
        <span className="absolute top-3 right-3 w-5 h-5 bg-red-500 text-white text-[10px] font-black rounded-full flex items-center justify-center">{badge}</span>
      )}
      <div className="flex items-center gap-2 mb-2">
        <Icon size={14} className={color} />
        <span className="text-xs text-gray-400">{label}</span>
      </div>
      <p className={`text-2xl font-black ${color}`}>{typeof value === 'number' ? value.toLocaleString() : value}</p>
      {sub && <p className="text-[10px] text-gray-400 mt-0.5">{sub}</p>}
    </div>
  );
}

// 로드뷰 뷰어 모달
function RoadViewModal({ bin, onClose, onApprove, onReject }: {
  bin: any; onClose: () => void;
  onApprove: () => void; onReject: (reason: string) => void;
}) {
  const [rejectReason, setRejectReason] = useState('');
  const [showRejectInput, setShowRejectInput] = useState(false);

  const kakaoRoadView = `https://map.kakao.com/link/roadview/${bin.lat},${bin.lng}`;
  const naverRoadView = `https://map.naver.com/v5/street?c=${bin.lng},${bin.lat},17,0,0,0`;
  const kakaoMap      = `https://map.kakao.com/link/map/${encodeURIComponent(bin.address)},${bin.lat},${bin.lng}`;

  return (
    <div className="fixed inset-0 z-[200] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden" onClick={e => e.stopPropagation()}>
        {/* 헤더 */}
        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between"
          style={{ background: 'linear-gradient(135deg, #0a3d1f, #1a7a40)' }}>
          <div>
            <p className="text-xs text-green-300 font-bold mb-0.5">수거함 제보 검토</p>
            <p className="text-sm font-bold text-white truncate max-w-xs">{bin.address}</p>
          </div>
          <button onClick={onClose} className="p-2 text-white/60 hover:text-white bg-white/10 rounded-full"><X size={16} /></button>
        </div>

        <div className="p-5 space-y-4">
          {/* 정보 */}
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="bg-gray-50 rounded-xl p-3">
              <p className="text-[10px] text-gray-400 mb-0.5">종류</p>
              <p className="font-bold text-gray-800">{bin.org?.replace(' (제보)', '') || '의류수거함'}</p>
            </div>
            <div className="bg-gray-50 rounded-xl p-3">
              <p className="text-[10px] text-gray-400 mb-0.5">지역</p>
              <p className="font-bold text-gray-800">{bin.city} {bin.district}</p>
            </div>
            <div className="bg-gray-50 rounded-xl p-3">
              <p className="text-[10px] text-gray-400 mb-0.5">좌표</p>
              <p className="font-mono text-xs text-gray-700">{bin.lat?.toFixed(6)}, {bin.lng?.toFixed(6)}</p>
            </div>
            <div className="bg-gray-50 rounded-xl p-3">
              <p className="text-[10px] text-gray-400 mb-0.5">제보일</p>
              <p className="text-xs text-gray-700">{new Date(bin.created_at).toLocaleDateString('ko-KR')}</p>
            </div>
          </div>

          {/* 지도/로드뷰 링크 */}
          <div>
            <p className="text-xs font-bold text-gray-500 mb-2">현장 확인</p>
            <div className="flex gap-2">
              <a href={kakaoRoadView} target="_blank" rel="noreferrer"
                className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold text-yellow-800 bg-yellow-50 hover:bg-yellow-100 border border-yellow-200 transition-colors">
                <Navigation size={13} /> 카카오 로드뷰
              </a>
              <a href={naverRoadView} target="_blank" rel="noreferrer"
                className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold text-green-800 bg-green-50 hover:bg-green-100 border border-green-200 transition-colors">
                <Navigation size={13} /> 네이버 로드뷰
              </a>
              <a href={kakaoMap} target="_blank" rel="noreferrer"
                className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold text-blue-800 bg-blue-50 hover:bg-blue-100 border border-blue-200 transition-colors">
                <MapPin size={13} /> 지도 확인
              </a>
            </div>
          </div>

          {/* 승인/거절 */}
          {showRejectInput ? (
            <div className="space-y-2">
              <input value={rejectReason} onChange={e => setRejectReason(e.target.value)}
                placeholder="거절 사유 입력 (예: 위치 불명확, 중복 등록)"
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-red-300" />
              <div className="flex gap-2">
                <button onClick={() => setShowRejectInput(false)} className="flex-1 py-2.5 rounded-xl text-sm font-bold bg-gray-100 text-gray-600">취소</button>
                <button onClick={() => onReject(rejectReason)} disabled={!rejectReason.trim()}
                  className="flex-1 py-2.5 rounded-xl text-sm font-bold bg-red-500 text-white hover:bg-red-600 disabled:opacity-40 transition-colors">
                  거절 확정
                </button>
              </div>
            </div>
          ) : (
            <div className="flex gap-2">
              <button onClick={() => setShowRejectInput(true)}
                className="flex-1 flex items-center justify-center gap-1.5 py-3 rounded-xl text-sm font-bold bg-red-50 text-red-600 hover:bg-red-100 border border-red-200 transition-colors">
                <Ban size={14} /> 거절
              </button>
              <button onClick={onApprove}
                className="flex-1 flex items-center justify-center gap-1.5 py-3 rounded-xl text-sm font-bold text-white transition-colors"
                style={{ background: 'linear-gradient(135deg, #0a3d1f, #1a7a40)' }}>
                <Check size={14} /> 승인
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// 수거함 편집 모달
function BinEditModal({ bin, onClose, onSave }: {
  bin: any; onClose: () => void; onSave: (data: any) => void;
}) {
  const [address, setAddress] = useState(bin.address || '');
  const [org, setOrg]         = useState(bin.org || '');
  const [status, setStatus]   = useState(bin.status || 'NORMAL');

  return (
    <div className="fixed inset-0 z-[200] bg-black/60 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-5" onClick={e => e.stopPropagation()}>
        <h3 className="text-sm font-bold text-gray-900 mb-4">수거함 정보 수정</h3>
        <div className="space-y-3">
          <div>
            <label className="text-xs font-bold text-gray-500 mb-1 block">주소</label>
            <input value={address} onChange={e => setAddress(e.target.value)} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-400" />
          </div>
          <div>
            <label className="text-xs font-bold text-gray-500 mb-1 block">관리 기관</label>
            <input value={org} onChange={e => setOrg(e.target.value)} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-400" />
          </div>
          <div>
            <label className="text-xs font-bold text-gray-500 mb-1 block">상태</label>
            <select value={status} onChange={e => setStatus(e.target.value)} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none">
              <option value="NORMAL">수거 가능</option>
              <option value="FULL">가득 참</option>
              <option value="REMOVED">철거/파손</option>
            </select>
          </div>
        </div>
        <div className="flex gap-2 mt-4">
          <button onClick={onClose} className="flex-1 py-2.5 rounded-xl text-sm font-bold bg-gray-100 text-gray-600">취소</button>
          <button onClick={() => onSave({ address, org, status })} className="flex-1 py-2.5 rounded-xl text-sm font-bold text-white" style={{ background: 'linear-gradient(135deg,#0a3d1f,#1a7a40)' }}>저장</button>
        </div>
      </div>
    </div>
  );
}

// 파트너 편집 모달
function AdvertiserEditModal({ adv, onClose, onSave }: {
  adv: any; onClose: () => void; onSave: (data: any) => void;
}) {
  const [businessName, setBusinessName] = useState(adv.business_name || '');
  const [tier, setTier]                 = useState(adv.tier || 'FREE');
  const [contactPhone, setContactPhone] = useState(adv.contact_phone || '');
  const [description, setDescription]   = useState(adv.description || '');

  return (
    <div className="fixed inset-0 z-[200] bg-black/60 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-5" onClick={e => e.stopPropagation()}>
        <h3 className="text-sm font-bold text-gray-900 mb-4">파트너 정보 수정</h3>
        <div className="space-y-3">
          <div>
            <label className="text-xs font-bold text-gray-500 mb-1 block">업체명</label>
            <input value={businessName} onChange={e => setBusinessName(e.target.value)} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-400" />
          </div>
          <div>
            <label className="text-xs font-bold text-gray-500 mb-1 block">플랜</label>
            <select value={tier} onChange={e => setTier(e.target.value)} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none">
              <option value="FREE">FREE</option>
              <option value="SILVER">SILVER</option>
              <option value="GOLD">GOLD</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-bold text-gray-500 mb-1 block">고객 연락처</label>
            <input value={contactPhone} onChange={e => setContactPhone(e.target.value)} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-400" />
          </div>
          <div>
            <label className="text-xs font-bold text-gray-500 mb-1 block">업체 소개</label>
            <textarea value={description} onChange={e => setDescription(e.target.value)} rows={2} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-400 resize-none" />
          </div>
        </div>
        <div className="flex gap-2 mt-4">
          <button onClick={onClose} className="flex-1 py-2.5 rounded-xl text-sm font-bold bg-gray-100 text-gray-600">취소</button>
          <button onClick={() => onSave({ business_name: businessName, tier, contact_phone: contactPhone, description })} className="flex-1 py-2.5 rounded-xl text-sm font-bold text-white" style={{ background: 'linear-gradient(135deg,#0a3d1f,#1a7a40)' }}>저장</button>
        </div>
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const [tab, setTab] = useState<Tab>('overview');
  const [loading, setLoading] = useState(true);
  const [lastRefresh, setLastRefresh] = useState(new Date());

  const [requests, setRequests]   = useState<any[]>([]);
  const [advertisers, setAdv]     = useState<any[]>([]);
  // 지역별 통계: approved + pending 분리
  const [binRegionStats, setBinRegionStats] = useState<{ city: string; approved: number; pending: number; total: number }[]>([]);
  const [binTotal, setBinTotal]   = useState(0);
  const [binStatusStats, setBinStatusStats] = useState<Record<string, number>>({});
  const [pendingBins, setPendingBins] = useState<any[]>([]);
  // 선택된 지역 + 검색 + 페이징
  const [selectedCity, setSelectedCity]   = useState<string | null>(null);
  const [regionBins, setRegionBins]       = useState<any[]>([]);
  const [regionLoading, setRegionLoading] = useState(false);
  const [binSearch, setBinSearch]         = useState('');
  const [binPage, setBinPage]             = useState(1);
  const [binPageSize, setBinPageSize]     = useState(20);
  const [binTotalCount, setBinTotalCount] = useState(0);
  const [ecoStats, setEcoStats]   = useState<any>(null);
  const [topUsers, setTopUsers]   = useState<any[]>([]);
  const [pools, setPools]         = useState<any[]>([]);
  const [recentActivity, setRecentActivity] = useState<any[]>([]);

  // 모달
  const [reviewBin, setReviewBin]   = useState<any>(null);
  const [editBin, setEditBin]       = useState<any>(null);
  const [editAdv, setEditAdv]       = useState<any>(null);

  // CSV
  const [csvImporting, setCsvImporting] = useState(false);
  const [csvResult, setCsvResult]       = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [
        { data: reqs },
        { data: advs },
        { data: bins },          // 전체 (approved + pending)
        { data: pending },
        { data: ecoAgg },
        { data: top },
        { data: poolData },
        { data: actLog },
      ] = await Promise.all([
        supabase.from('collection_requests').select('*, advertiser:advertiser_id(business_name,tier)').order('created_at', { ascending: false }).limit(100),
        supabase.from('advertiser').select('*').order('created_at', { ascending: false }),
        supabase.rpc('get_bin_region_stats'),   // DB 집계 (row limit 우회)
        supabase.from('clothing_bin').select('*').eq('is_approved', false).order('id', { ascending: false }),
        supabase.from('user_eco_stats').select('total_points, co2_saved_grams, bin_reports, status_updates, ai_scans, quiz_completions, pool_joins'),
        supabase.from('eco_ranking').select('*').order('this_month_points', { ascending: false }).limit(10),
        supabase.from('collection_pools').select('*').order('created_at', { ascending: false }).limit(30),
        supabase.from('eco_points').select('action, created_at').order('created_at', { ascending: false }).limit(40),
      ]);

      if (reqs)  setRequests(reqs);
      if (advs)  setAdv(advs);
      if (pending) setPendingBins(pending);

      // 지역별 통계 — DB RPC 집계 결과 사용 (정확한 전체 카운트)
      if (bins) {
        const stats = bins as { city: string; approved: number; pending: number; total: number }[];
        setBinRegionStats(stats);
        setBinTotal(stats.reduce((s, r) => s + Number(r.total), 0));
      }

      // 상태별 통계도 RPC로 가져오기
      const { data: statusData } = await supabase.rpc('get_bin_status_stats');
      if (statusData) {
        const sc: Record<string, number> = {};
        (statusData as { status: string; cnt: number }[]).forEach(r => { sc[r.status] = Number(r.cnt); });
        setBinStatusStats(sc);
      }

      if (ecoAgg && ecoAgg.length > 0) {
        const agg = ecoAgg.reduce((acc, r) => ({
          total_points:     (acc.total_points || 0)    + (r.total_points || 0),
          co2_saved_grams:  (acc.co2_saved_grams || 0) + (r.co2_saved_grams || 0),
          bin_reports:      (acc.bin_reports || 0)     + (r.bin_reports || 0),
          status_updates:   (acc.status_updates || 0)  + (r.status_updates || 0),
          ai_scans:         (acc.ai_scans || 0)        + (r.ai_scans || 0),
          quiz_completions: (acc.quiz_completions || 0)+ (r.quiz_completions || 0),
          pool_joins:       (acc.pool_joins || 0)      + (r.pool_joins || 0),
          user_count:       (acc.user_count || 0)      + 1,
        }), {} as any);
        setEcoStats(agg);
      }

      if (top)      setTopUsers(top);
      if (poolData) setPools(poolData);
      if (actLog) {
        const ACTION_LABELS: Record<string, string> = {
          bin_report:'📍 수거함 제보', status_update:'🔄 상태 업데이트',
          pool_join:'🤝 공동 수거', ai_scan:'🤖 AI 스캔',
          quiz_complete:'✅ 퀴즈', first_login:'🌱 첫 로그인', streak_7:'🔥 7일 연속',
        };
        setRecentActivity(actLog.map((l: any) => ({ label: ACTION_LABELS[l.action] || l.action, time: new Date(l.created_at) })));
      }
    } finally {
      setLoading(false);
      setLastRefresh(new Date());
    }
  };

  useEffect(() => { fetchAll(); }, []);

  // ── 지역 수거함 로드 (검색 + 페이징)
  const loadRegionBins = async (
    city: string,
    search: string,
    page: number,
    pageSize: number,
  ) => {
    setRegionLoading(true);
    const from = (page - 1) * pageSize;
    const to   = from + pageSize - 1;

    let q = supabase
      .from('clothing_bin')
      .select('*', { count: 'exact' })
      .eq('city', city)
      .order('is_approved', { ascending: true })
      .order('id', { ascending: false });

    if (search.trim()) {
      q = q.or(
        `address.ilike.%${search}%,district.ilike.%${search}%,org.ilike.%${search}%`
      );
    }

    const { data, count } = await q.range(from, to);
    setRegionBins(data || []);
    setBinTotalCount(count ?? 0);
    setRegionLoading(false);
  };

  const selectCity = async (city: string) => {
    if (selectedCity === city) {
      setSelectedCity(null); setRegionBins([]); setBinTotalCount(0);
      setBinSearch(''); setBinPage(1);
      return;
    }
    setSelectedCity(city);
    setBinSearch(''); setBinPage(1);
    loadRegionBins(city, '', 1, binPageSize);
  };

  // ── 수거함 제보 승인
  const approveBin = async (id: number) => {
    await supabase.from('clothing_bin').update({ is_approved: true, approved_at: new Date().toISOString() }).eq('id', id);
    setPendingBins(prev => prev.filter(b => b.id !== id));
    setReviewBin(null);
  };

  const rejectBin = async (id: number, reason: string) => {
    await supabase.from('clothing_bin').delete().eq('id', id);
    setPendingBins(prev => prev.filter(b => b.id !== id));
    setReviewBin(null);
  };

  // ── 수거함 편집
  const saveBin = async (id: number, data: any) => {
    const { error } = await supabase.from('clothing_bin').update(data).eq('id', id);
    if (error) { alert(`저장 실패: ${error.message}`); return; }
    setRegionBins(prev => prev.map(b => b.id === id ? { ...b, ...data } : b));
    setEditBin(null);
  };

  const deleteBin = async (id: number) => {
    if (!confirm('이 수거함을 삭제하시겠습니까?')) return;
    const { error } = await supabase.from('clothing_bin').delete().eq('id', id);
    if (error) { alert(`삭제 실패: ${error.message}`); return; }
    setRegionBins(prev => prev.filter(b => b.id !== id));
    setBinRegionStats(prev => prev.map(r =>
      r.city === selectedCity ? { ...r, total: r.total - 1, approved: r.approved - 1 } : r
    ));
    setBinTotal(t => t - 1);
  };

  const approveReportedBin = async (id: number) => {
    await supabase.from('clothing_bin').update({ is_approved: true, approved_at: new Date().toISOString() }).eq('id', id);
    setRegionBins(prev => prev.map(b => b.id === id ? { ...b, is_approved: true } : b));
    setPendingBins(prev => prev.filter(b => b.id !== id));
    setBinRegionStats(prev => prev.map(r =>
      r.city === selectedCity ? { ...r, approved: r.approved + 1, pending: r.pending - 1 } : r
    ));
  };

  // ── 파트너 관리
  const approveAdv = async (id: string) => {
    const { error } = await supabase.from('advertiser').update({ is_approved: true }).eq('id', id);
    if (error) { alert(`승인 실패: ${error.message}`); return; }
    setAdv(prev => prev.map(a => a.id === id ? { ...a, is_approved: true } : a));
  };

  const saveAdv = async (id: string, data: any) => {
    const { error } = await supabase.from('advertiser').update(data).eq('id', id);
    if (error) { alert(`저장 실패: ${error.message}`); return; }
    setAdv(prev => prev.map(a => a.id === id ? { ...a, ...data } : a));
    setEditAdv(null);
  };

  const deleteAdv = async (id: string) => {
    if (!confirm('이 파트너 업체를 삭제하시겠습니까?')) return;
    const { error } = await supabase.from('advertiser').delete().eq('id', id);
    if (error) { alert(`삭제 실패: ${error.message}`); return; }
    setAdv(prev => prev.filter(a => a.id !== id));
  };

  // ── 수거 신청 관리
  const updateReqStatus = async (id: string, status: string) => {
    const { error } = await supabase.from('collection_requests').update({ status }).eq('id', id);
    if (error) { alert(`상태 변경 실패: ${error.message}`); return; }
    setRequests(prev => prev.map(r => r.id === id ? { ...r, status } : r));
  };

  const deleteReq = async (id: string) => {
    if (!confirm('이 수거 신청을 삭제하시겠습니까?')) return;
    const { error } = await supabase.from('collection_requests').delete().eq('id', id);
    if (error) { alert(`삭제 실패: ${error.message}`); return; }
    setRequests(prev => prev.filter(r => r.id !== id));
  };

  // ── 공동 수거 관리
  const updatePoolStatus = async (id: string, status: string) => {
    const { error } = await supabase.from('collection_pools').update({ status }).eq('id', id);
    if (error) { alert(`상태 변경 실패: ${error.message}`); return; }
    setPools(prev => prev.map(p => p.id === id ? { ...p, status } : p));
  };

  const deletePool = async (id: string) => {
    if (!confirm('이 공동 수거 풀을 삭제하시겠습니까?')) return;
    const { error } = await supabase.from('collection_pools').delete().eq('id', id);
    if (error) { alert(`삭제 실패: ${error.message}`); return; }
    setPools(prev => prev.filter(p => p.id !== id));
  };

  // ── CSV 업로드
  const handleCSVUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    setCsvImporting(true); setCsvResult(null);
    try {
      const text = await file.text();
      const lines = text.replace(/\r\n/g,'\n').split('\n').filter(l=>l.trim());
      if (lines.length < 2) throw new Error('데이터가 없습니다.');
      const delimiter = lines[0].includes('\t') ? '\t' : ',';
      const headers = lines[0].split(delimiter).map(h => h.trim().replace(/^"|"$|^﻿/g,''));
      const norm = (h: string) => h.replace(/\s/g,'').toLowerCase();
      const find = (c: string[]) => headers.findIndex(h => c.some(x => norm(h) === norm(x)));
      const latIdx = find(['위도','lat','y좌표']); const lngIdx = find(['경도','lng','x좌표']);
      const roadIdx = find(['도로명주소','소재지도로명주소','설치위치','설치주소','위치주소','설치도로명주소']);
      const jibunIdx = find(['지번주소','소재지지번주소','설치장소','주소','소재지주소','소재지']);
      const CITY_MAP: Record<string,string> = {'서울특별시':'서울','경기도':'경기','부산광역시':'부산','인천광역시':'인천','대구광역시':'대구','대전광역시':'대전','광주광역시':'광주','경상남도':'경남','경상북도':'경북','전라남도':'전남','전북특별자치도':'전북','충청남도':'충남','충청북도':'충북','강원특별자치도':'강원','제주특별자치도':'제주'};
      if (latIdx<0||lngIdx<0) throw new Error('위도/경도 컬럼 없음');
      const records: any[] = [];
      for (let i=1;i<lines.length;i++){
        const cells = lines[i].split(delimiter).map(c=>c.trim().replace(/^"|"$/g,''));
        const lat = parseFloat(cells[latIdx]); const lng = parseFloat(cells[lngIdx]);
        if (isNaN(lat)||isNaN(lng)||lat<33||lat>39||lng<124||lng>132) continue;
        let address = (roadIdx>=0?cells[roadIdx]:'')||(jibunIdx>=0?cells[jibunIdx]:'')||'';
        if (!address.trim()) continue;
        const parts = address.trim().split(/\s+/);
        const city = CITY_MAP[parts[0]]||parts[0].replace(/특별시|광역시|특별자치시|특별자치도|도$/,'');
        const district = /[구시군]$/.test(parts[1]||'')?parts[1]:parts[1]||'';
        records.push({ address:address.trim(), city, district, lat, lng, status:'NORMAL', is_approved:true });
      }
      let inserted = 0;
      for (let i=0;i<records.length;i+=100){
        const { error } = await supabase.from('clothing_bin').upsert(records.slice(i,i+100),{onConflict:'address,lat,lng',ignoreDuplicates:true});
        if (!error) inserted += Math.min(100, records.length-i);
      }
      setCsvResult(`✅ ${records.length}건 처리 → ${inserted}건 삽입`);
      fetchAll();
    } catch (err: any) {
      setCsvResult(`❌ ${err.message}`);
    } finally {
      setCsvImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const deleteByCity = async (city: string) => {
    if (!confirm(`${city} 수거함을 모두 삭제할까요?`)) return;
    await supabase.from('clothing_bin').delete().eq('city', city);
    fetchAll();
  };

  const totalRevenue = advertisers.filter(a=>a.is_approved&&a.tier!=='FREE').reduce((s,a)=>s+(a.tier==='GOLD'?99000:49000),0);
  const pendingAdvs  = advertisers.filter(a=>!a.is_approved);

  const TABS: { id: Tab; label: string; icon: React.ElementType; badge?: number }[] = [
    { id:'overview',    label:'개요',      icon: Activity },
    { id:'reports',     label:'수거함 제보', icon: MapPin,   badge: pendingBins.length },
    { id:'requests',    label:'수거 신청',  icon: Truck,    badge: requests.filter(r=>r.status==='PENDING').length },
    { id:'advertisers', label:'파트너',    icon: ShoppingBag, badge: pendingAdvs.length },
    { id:'bins',        label:'수거함 DB', icon: Database },
    { id:'eco',         label:'에코/사용자', icon: Leaf },
    { id:'pools',       label:'공동 수거', icon: Users },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* 헤더 */}
      <header className="sticky top-0 z-10 bg-white border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Globe size={18} className="text-emerald-600" />
            <h1 className="text-base font-black text-gray-900">클린수거함 관리자</h1>
            <span className="text-[10px] text-gray-400">{lastRefresh.toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit',second:'2-digit'})}</span>
          </div>
          <button onClick={fetchAll} className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800 px-3 py-2 rounded-xl hover:bg-gray-100">
            <RefreshCw size={14} className={loading?'animate-spin':''} /> 새로고침
          </button>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 py-5">
        {/* 탭 */}
        <div className="flex gap-1.5 mb-5 overflow-x-auto scrollbar-none">
          {TABS.map(({ id, label, icon: Icon, badge }) => (
            <button key={id} onClick={() => setTab(id)}
              className={`relative flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${tab===id?'bg-emerald-600 text-white':'bg-white text-gray-500 hover:bg-gray-50 border border-gray-100'}`}>
              <Icon size={13} /> {label}
              {badge!=null&&badge>0&&(
                <span className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-red-500 text-white text-[9px] font-black rounded-full flex items-center justify-center">{badge}</span>
              )}
            </button>
          ))}
        </div>

        {/* ── 개요 ── */}
        {tab==='overview' && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <KpiCard label="수거함 제보 대기" value={pendingBins.length} sub="승인 필요" icon={MapPin} color="text-orange-500" badge={pendingBins.length} />
              <KpiCard label="수거 신청 대기" value={requests.filter(r=>r.status==='PENDING').length} sub={`총 ${requests.length}건`} icon={Truck} color="text-blue-600" />
              <KpiCard label="파트너 승인 대기" value={pendingAdvs.length} sub={`총 ${advertisers.length}개`} icon={ShoppingBag} color="text-purple-600" />
              <KpiCard label="월 예상 수익" value={`₩${totalRevenue.toLocaleString()}`} sub={`유료 ${advertisers.filter(a=>a.is_approved&&a.tier!=='FREE').length}개`} icon={BarChart2} color="text-amber-600" />
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <KpiCard label="총 수거함" value={binTotal.toLocaleString()} sub={`정상 ${binStatusStats['NORMAL']||0} · 만차 ${binStatusStats['FULL']||0}`} icon={Database} color="text-emerald-600" />
              <KpiCard label="활동 사용자" value={ecoStats?.user_count||0} sub={`CO₂ ${((ecoStats?.co2_saved_grams||0)/1000).toFixed(1)}kg 절감`} icon={Leaf} color="text-green-600" />
              <KpiCard label="공동 수거 풀" value={pools.filter(p=>p.status==='OPEN').length} sub={`전체 ${pools.length}개`} icon={Users} color="text-indigo-600" />
              <KpiCard label="AI 스캔" value={ecoStats?.ai_scans||0} sub="누적" icon={Activity} color="text-cyan-600" />
            </div>

            <div className="grid md:grid-cols-2 gap-5">
              <div className="bg-white rounded-2xl border border-gray-100 p-5">
                <h2 className="text-sm font-bold text-gray-700 mb-3 flex items-center gap-2"><Activity size={14} className="text-emerald-500"/> 실시간 활동</h2>
                <div className="space-y-1.5 max-h-56 overflow-y-auto">
                  {recentActivity.length===0?<p className="text-sm text-gray-400 text-center py-4">활동 없음</p>:
                  recentActivity.map((a,i)=>(
                    <div key={i} className="flex items-center justify-between py-1.5 border-b border-gray-50 last:border-0 text-xs">
                      <span className="text-gray-700">{a.label}</span>
                      <span className="text-gray-400">{a.time.toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit'})}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-gray-100 p-5">
                <h2 className="text-sm font-bold text-gray-700 mb-3 flex items-center gap-2"><Database size={14} className="text-blue-500"/> 수거함 상태</h2>
                <div className="space-y-3">
                  {[{key:'NORMAL',label:'수거 가능',color:'#16a34a'},{key:'FULL',label:'가득 참',color:'#f59e0b'},{key:'REMOVED',label:'철거/파손',color:'#ef4444'}].map(({key,label,color})=>{
                    const count = binStatusStats[key]||0;
                    const pct = binTotal>0?Math.round((count/binTotal)*100):0;
                    return <div key={key}>
                      <div className="flex justify-between text-xs mb-1"><span className="font-semibold text-gray-700">{label}</span><span className="text-gray-400">{count.toLocaleString()}개 ({pct}%)</span></div>
                      <div className="h-2 bg-gray-100 rounded-full overflow-hidden"><div className="h-full rounded-full" style={{width:`${pct}%`,background:color}}/></div>
                    </div>;
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── 수거함 제보 ── */}
        {tab==='reports' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-gray-700">승인 대기 제보 <span className="text-orange-500">{pendingBins.length}건</span></h2>
            </div>
            {pendingBins.length===0?(
              <div className="bg-white rounded-2xl border border-gray-100 p-10 text-center">
                <CheckCircle size={32} className="mx-auto mb-2 text-green-300"/>
                <p className="text-sm text-gray-400">모든 제보가 처리됐습니다</p>
              </div>
            ):(
              <div className="space-y-2">
                {pendingBins.map(bin=>(
                  <div key={bin.id} className="bg-white rounded-2xl border border-gray-100 p-4 flex items-center gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-bold px-2 py-0.5 rounded bg-orange-50 text-orange-700">{bin.org?.replace(' (제보)','')||'의류수거함'}</span>
                        <span className="text-xs text-gray-400">{bin.city} {bin.district}</span>
                        <span className="text-[10px] text-gray-400">{new Date(bin.created_at).toLocaleDateString('ko-KR')}</span>
                      </div>
                      <p className="text-sm font-semibold text-gray-800 truncate">{bin.address}</p>
                      <p className="text-[11px] text-gray-400 font-mono">위도 {bin.lat?.toFixed(5)} · 경도 {bin.lng?.toFixed(5)}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button onClick={()=>setReviewBin(bin)}
                        className="flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold bg-blue-50 text-blue-700 hover:bg-blue-100 transition-colors">
                        <Eye size={12}/> 검토
                      </button>
                      <button onClick={()=>approveBin(bin.id)}
                        className="flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold bg-green-50 text-green-700 hover:bg-green-100 transition-colors">
                        <Check size={12}/> 승인
                      </button>
                      <button onClick={()=>rejectBin(bin.id,'관리자 거절')}
                        className="flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold bg-red-50 text-red-600 hover:bg-red-100 transition-colors">
                        <Ban size={12}/> 거절
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── 수거 신청 ── */}
        {tab==='requests' && (
          <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
            <div className="px-5 py-3 border-b border-gray-50 text-xs font-bold text-gray-500">
              총 {requests.length}건 · 대기 {requests.filter(r=>r.status==='PENDING').length}건
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-gray-50">
                  <tr>{['날짜','이름','연락처','주소','상태','매칭 업체','관리'].map(h=><th key={h} className="text-left px-4 py-3 font-bold text-gray-500">{h}</th>)}</tr>
                </thead>
                <tbody>
                  {requests.map(req=>(
                    <tr key={req.id} className="border-t border-gray-50 hover:bg-gray-50">
                      <td className="px-4 py-2.5 text-gray-400 whitespace-nowrap">{new Date(req.created_at).toLocaleDateString('ko-KR',{month:'2-digit',day:'2-digit'})}</td>
                      <td className="px-4 py-2.5 font-semibold text-gray-800">{req.customer_name||'-'}</td>
                      <td className="px-4 py-2.5"><a href={`tel:${req.customer_phone}`} className="flex items-center gap-1 text-blue-600"><Phone size={10}/>{req.customer_phone}</a></td>
                      <td className="px-4 py-2.5 text-gray-500 max-w-[120px] truncate">{req.address}</td>
                      <td className="px-4 py-2.5">
                        <select value={req.status} onChange={e=>updateReqStatus(req.id,e.target.value)} className="border border-gray-200 rounded-lg px-1.5 py-1 outline-none bg-white text-xs">
                          {Object.entries(STATUS_MAP).map(([v,{label}])=><option key={v} value={v}>{label}</option>)}
                        </select>
                      </td>
                      <td className="px-4 py-2.5 text-gray-500">{req.advertiser?.business_name||<span className="text-amber-500">미매칭</span>}</td>
                      <td className="px-4 py-2.5">
                        <button onClick={()=>deleteReq(req.id)} className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg"><Trash2 size={12}/></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── 파트너 ── */}
        {tab==='advertisers' && (
          <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
            <div className="px-5 py-3 border-b border-gray-50 text-xs font-bold text-gray-500">
              총 {advertisers.length}개 · 승인 {advertisers.filter(a=>a.is_approved).length}개 · 대기 {pendingAdvs.length}개
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-gray-50">
                  <tr>{['업체명','플랜','담당자','연락처','지역','상태','관리'].map(h=><th key={h} className="text-left px-4 py-3 font-bold text-gray-500">{h}</th>)}</tr>
                </thead>
                <tbody>
                  {advertisers.map(adv=>(
                    <tr key={adv.id} className="border-t border-gray-50 hover:bg-gray-50">
                      <td className="px-4 py-2.5 font-semibold text-gray-800">{adv.business_name}</td>
                      <td className="px-4 py-2.5"><span className={`px-2 py-0.5 rounded font-bold text-[10px] ${adv.tier==='GOLD'?'bg-amber-100 text-amber-700':adv.tier==='SILVER'?'bg-gray-100 text-gray-700':'bg-green-100 text-green-700'}`}>{adv.tier}</span></td>
                      <td className="px-4 py-2.5 text-gray-600">{adv.owner_name||'-'}</td>
                      <td className="px-4 py-2.5 text-gray-500">{adv.owner_phone}</td>
                      <td className="px-4 py-2.5 text-gray-400 max-w-[100px] truncate">{(adv.service_areas||[]).slice(0,2).join(', ')}</td>
                      <td className="px-4 py-2.5"><span className={`px-2 py-0.5 rounded font-bold text-[10px] ${adv.is_approved?'bg-green-100 text-green-700':'bg-red-100 text-red-600'}`}>{adv.is_approved?'승인':'대기'}</span></td>
                      <td className="px-4 py-2.5 flex items-center gap-1">
                        {!adv.is_approved && <button onClick={()=>approveAdv(adv.id)} className="p-1.5 text-green-600 hover:bg-green-50 rounded-lg"><Check size={12}/></button>}
                        <button onClick={()=>setEditAdv(adv)} className="p-1.5 text-blue-500 hover:bg-blue-50 rounded-lg"><Edit3 size={12}/></button>
                        <button onClick={()=>deleteAdv(adv.id)} className="p-1.5 text-red-400 hover:bg-red-50 rounded-lg"><Trash2 size={12}/></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── 수거함 DB ── */}
        {tab==='bins' && (
          <div className="space-y-4">
            {/* CSV 업로드 */}
            <div className="bg-white rounded-2xl border border-gray-100 p-4 flex items-center gap-4">
              <div className="flex-1">
                <p className="text-sm font-bold text-gray-800">CSV 일괄 업로드</p>
                {csvResult && <p className={`text-xs mt-1 font-semibold ${csvResult.startsWith('✅')?'text-green-600':'text-red-500'}`}>{csvResult}</p>}
                <p className="text-[10px] text-gray-400 mt-0.5">대량: <code className="bg-gray-100 px-1 rounded">npm run import-bins</code></p>
              </div>
              <button onClick={()=>fileInputRef.current?.click()} disabled={csvImporting}
                className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700 disabled:opacity-50 shrink-0">
                {csvImporting?'처리 중...':'파일 선택'}
              </button>
              <input ref={fileInputRef} type="file" accept=".csv,.CSV" className="hidden" onChange={handleCSVUpload}/>
            </div>

            {/* 지역별 현황 — 클릭으로 해당 지역 수거함 보기 */}
            <div className="bg-white rounded-2xl border border-gray-100 p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-bold text-gray-700">
                  지역별 현황
                  <span className="text-gray-400 font-normal ml-2">승인 {binRegionStats.reduce((s,r)=>s+r.approved,0).toLocaleString()}개</span>
                  {binRegionStats.some(r=>r.pending>0) && (
                    <span className="text-orange-500 font-normal ml-1">· 대기 {binRegionStats.reduce((s,r)=>s+r.pending,0)}개</span>
                  )}
                </h2>
                {selectedCity && (
                  <button onClick={()=>{setSelectedCity(null);setRegionBins([]);}}
                    className="text-xs text-gray-400 hover:text-gray-600 flex items-center gap-1">
                    <X size={12}/> 선택 해제
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
                {binRegionStats.map(({city, approved, pending, total})=>(
                  <button key={city}
                    onClick={()=>selectCity(city)}
                    className={`flex items-start justify-between rounded-xl px-3 py-2.5 text-left transition-all border ${
                      selectedCity===city
                        ? 'bg-emerald-50 border-emerald-400 ring-1 ring-emerald-400'
                        : 'bg-gray-50 border-transparent hover:border-gray-200'
                    }`}>
                    <div>
                      <p className="text-sm font-bold text-gray-800">{city}</p>
                      <p className="text-[10px] text-gray-500">{approved.toLocaleString()}개</p>
                      {pending > 0 && <p className="text-[10px] text-orange-500 font-bold">대기 {pending}</p>}
                    </div>
                    <button onClick={e=>{e.stopPropagation();deleteByCity(city);}}
                      className="p-1 text-red-300 hover:text-red-500 mt-0.5 opacity-0 hover:opacity-100 group-hover:opacity-100">
                      <Trash2 size={11}/>
                    </button>
                  </button>
                ))}
              </div>
            </div>

            {/* 선택된 지역 수거함 목록 */}
            {selectedCity ? (
              <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
                {/* 검색 + 페이지 크기 */}
                <div className="px-4 py-3 border-b border-gray-100 flex flex-col sm:flex-row items-start sm:items-center gap-3">
                  <div className="flex-1 flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2">
                    <Search size={13} className="text-gray-400 shrink-0" />
                    <input
                      value={binSearch}
                      onChange={e => {
                        setBinSearch(e.target.value);
                        setBinPage(1);
                        loadRegionBins(selectedCity, e.target.value, 1, binPageSize);
                      }}
                      placeholder="주소, 구/시, 관리기관 검색..."
                      className="flex-1 bg-transparent outline-none text-sm text-gray-700 placeholder-gray-400"
                    />
                    {binSearch && (
                      <button onClick={() => { setBinSearch(''); setBinPage(1); loadRegionBins(selectedCity, '', 1, binPageSize); }}>
                        <X size={13} className="text-gray-400 hover:text-gray-600" />
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs text-gray-400">페이지당</span>
                    <select
                      value={binPageSize}
                      onChange={e => {
                        const s = Number(e.target.value);
                        setBinPageSize(s); setBinPage(1);
                        loadRegionBins(selectedCity, binSearch, 1, s);
                      }}
                      className="border border-gray-200 rounded-lg px-2 py-1.5 text-xs outline-none bg-white"
                    >
                      {[10, 20, 50, 100].map(n => <option key={n} value={n}>{n}개</option>)}
                    </select>
                    {regionLoading && <RefreshCw size={13} className="animate-spin text-gray-400" />}
                  </div>
                </div>

                {/* 결과 요약 */}
                <div className="px-5 py-2 bg-gray-50 border-b border-gray-100 flex items-center justify-between text-xs text-gray-500">
                  <span>
                    <span className="font-bold text-gray-800">{selectedCity}</span>
                    {binSearch && <span className="ml-1 text-blue-600">"{binSearch}" 검색결과</span>}
                    <span className="ml-2">총 <strong>{binTotalCount.toLocaleString()}</strong>개</span>
                    {regionBins.filter(b => !b.is_approved).length > 0 && (
                      <span className="ml-2 text-orange-500 font-bold">미승인 {regionBins.filter(b => !b.is_approved).length}개 포함</span>
                    )}
                  </span>
                  <span>{(binPage - 1) * binPageSize + 1}–{Math.min(binPage * binPageSize, binTotalCount)} / {binTotalCount.toLocaleString()}</span>
                </div>

                {/* 테이블 */}
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-gray-50">
                      <tr>{['주소','구/시/군','상태','승인','관리 기관','관리'].map(h => (
                        <th key={h} className="text-left px-4 py-3 font-bold text-gray-500">{h}</th>
                      ))}</tr>
                    </thead>
                    <tbody>
                      {regionBins.length === 0 ? (
                        <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-400">
                          {binSearch ? '검색 결과가 없습니다' : '수거함 데이터가 없습니다'}
                        </td></tr>
                      ) : regionBins.map(bin => (
                        <tr key={bin.id} className={`border-t border-gray-50 hover:bg-gray-50 ${!bin.is_approved ? 'bg-orange-50/40' : ''}`}>
                          <td className="px-4 py-2.5 text-gray-800 max-w-[220px] truncate" title={bin.address}>{bin.address}</td>
                          <td className="px-4 py-2.5 text-gray-500 whitespace-nowrap">{bin.district}</td>
                          <td className="px-4 py-2.5">
                            <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${bin.status==='NORMAL'?'bg-green-50 text-green-700':bin.status==='FULL'?'bg-amber-50 text-amber-700':'bg-red-50 text-red-600'}`}>
                              {bin.status==='NORMAL'?'정상':bin.status==='FULL'?'만차':'철거'}
                            </span>
                          </td>
                          <td className="px-4 py-2.5">
                            {bin.is_approved
                              ? <span className="text-[10px] text-green-600 font-bold">승인됨</span>
                              : <button onClick={() => approveReportedBin(bin.id)}
                                  className="text-[10px] text-orange-600 font-bold bg-orange-50 px-2 py-0.5 rounded hover:bg-orange-100">
                                  대기 · 승인
                                </button>}
                          </td>
                          <td className="px-4 py-2.5 text-gray-400 max-w-[100px] truncate">{bin.org || '-'}</td>
                          <td className="px-4 py-2.5">
                            <div className="flex gap-1">
                              <a href={`https://map.kakao.com/link/roadview/${bin.lat},${bin.lng}`} target="_blank" rel="noreferrer"
                                className="p-1.5 text-yellow-500 hover:bg-yellow-50 rounded-lg" title="카카오 로드뷰">
                                <Navigation size={12} />
                              </a>
                              <button onClick={() => setEditBin(bin)} className="p-1.5 text-blue-500 hover:bg-blue-50 rounded-lg"><Edit3 size={12} /></button>
                              <button onClick={() => deleteBin(bin.id)} className="p-1.5 text-red-400 hover:bg-red-50 rounded-lg"><Trash2 size={12} /></button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* 페이지네이션 */}
                {binTotalCount > binPageSize && (() => {
                  const totalPages = Math.ceil(binTotalCount / binPageSize);
                  const pages = Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
                    if (totalPages <= 7) return i + 1;
                    if (binPage <= 4) return i + 1;
                    if (binPage >= totalPages - 3) return totalPages - 6 + i;
                    return binPage - 3 + i;
                  });
                  return (
                    <div className="px-5 py-3 border-t border-gray-100 flex items-center justify-between">
                      <button
                        disabled={binPage === 1}
                        onClick={() => { const p = binPage - 1; setBinPage(p); loadRegionBins(selectedCity, binSearch, p, binPageSize); }}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold bg-gray-100 text-gray-600 hover:bg-gray-200 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                      >← 이전</button>
                      <div className="flex gap-1">
                        {pages.map(p => (
                          <button key={p}
                            onClick={() => { setBinPage(p); loadRegionBins(selectedCity, binSearch, p, binPageSize); }}
                            className={`w-8 h-8 rounded-lg text-xs font-bold transition-colors ${binPage === p ? 'text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
                            style={binPage === p ? { background: 'linear-gradient(135deg,#0a3d1f,#1a7a40)' } : {}}
                          >{p}</button>
                        ))}
                      </div>
                      <button
                        disabled={binPage === totalPages}
                        onClick={() => { const p = binPage + 1; setBinPage(p); loadRegionBins(selectedCity, binSearch, p, binPageSize); }}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold bg-gray-100 text-gray-600 hover:bg-gray-200 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                      >다음 →</button>
                    </div>
                  );
                })()}
              </div>
            ) : (
              <div className="bg-gray-50 rounded-2xl p-6 text-center text-sm text-gray-400">
                위 지역 카드를 클릭하면 해당 지역 수거함 목록이 표시됩니다
              </div>
            )}
          </div>
        )}

        {/* ── 에코/사용자 ── */}
        {tab==='eco' && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <KpiCard label="활동 사용자" value={ecoStats?.user_count||0} icon={Users} color="text-emerald-600"/>
              <KpiCard label="총 포인트" value={`${((ecoStats?.total_points||0)/1000).toFixed(1)}K`} icon={Zap} color="text-amber-500"/>
              <KpiCard label="CO₂ 절감" value={`${((ecoStats?.co2_saved_grams||0)/1000).toFixed(1)}kg`} icon={Leaf} color="text-green-600"/>
              <KpiCard label="수거함 제보" value={ecoStats?.bin_reports||0} icon={MapPin} color="text-orange-500"/>
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              <div className="bg-white rounded-2xl border border-gray-100 p-5">
                <h2 className="text-sm font-bold text-gray-700 mb-4">활동별 통계</h2>
                {[
                  {label:'수거함 제보',value:ecoStats?.bin_reports||0,color:'#f97316'},
                  {label:'상태 업데이트',value:ecoStats?.status_updates||0,color:'#3b82f6'},
                  {label:'공동 수거',value:ecoStats?.pool_joins||0,color:'#8b5cf6'},
                  {label:'AI 스캐너',value:ecoStats?.ai_scans||0,color:'#06b6d4'},
                  {label:'퀴즈 완료',value:ecoStats?.quiz_completions||0,color:'#10b981'},
                ].map(({label,value,color})=>{
                  const max = Math.max(1,ecoStats?.bin_reports||0,ecoStats?.status_updates||0,ecoStats?.pool_joins||0,ecoStats?.ai_scans||0,ecoStats?.quiz_completions||0);
                  return <div key={label} className="mb-3">
                    <div className="flex justify-between text-xs mb-1"><span className="text-gray-600">{label}</span><span className="font-bold">{value.toLocaleString()}건</span></div>
                    <div className="h-2 bg-gray-100 rounded-full overflow-hidden"><div className="h-full rounded-full" style={{width:`${(value/max)*100}%`,background:color}}/></div>
                  </div>;
                })}
              </div>
              <div className="bg-white rounded-2xl border border-gray-100 p-5">
                <h2 className="text-sm font-bold text-gray-700 mb-4 flex items-center gap-2"><Crown size={14} className="text-yellow-500"/> TOP 10</h2>
                <div className="space-y-2">
                  {topUsers.map((u,i)=>(
                    <div key={u.user_id} className="flex items-center gap-3">
                      <span className="text-xs font-black w-5 text-gray-400">{i+1}</span>
                      <img src={u.avatar_url||`https://api.dicebear.com/7.x/thumbs/svg?seed=${u.user_id}`} className="w-7 h-7 rounded-lg" alt=""/>
                      <div className="flex-1 min-w-0"><p className="text-xs font-semibold text-gray-800 truncate">{u.full_name||'익명'}</p><p className="text-[10px] text-gray-400">{u.district||'-'}</p></div>
                      <span className="text-xs font-black text-emerald-600">{(u.this_month_points||0).toLocaleString()}P</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── 공동 수거 ── */}
        {tab==='pools' && (
          <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
            <div className="px-5 py-3 border-b border-gray-50 text-xs font-bold text-gray-500">
              전체 {pools.length}개 · 모집중 {pools.filter(p=>p.status==='OPEN').length}개
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-gray-50"><tr>{['제목','지역','진행률','참여','상태','만료일','관리'].map(h=><th key={h} className="text-left px-4 py-3 font-bold text-gray-500">{h}</th>)}</tr></thead>
                <tbody>
                  {pools.map(p=>{
                    const pct=Math.min(Math.round((p.current_kg/p.target_kg)*100),100);
                    return <tr key={p.id} className="border-t border-gray-50 hover:bg-gray-50">
                      <td className="px-4 py-2.5 font-semibold text-gray-800 max-w-[130px] truncate">{p.title}</td>
                      <td className="px-4 py-2.5 text-gray-500">{p.district}</td>
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-2">
                          <div className="w-14 h-1.5 bg-gray-100 rounded-full overflow-hidden"><div className="h-full bg-emerald-500 rounded-full" style={{width:`${pct}%`}}/></div>
                          <span className="text-gray-400">{pct}%</span>
                        </div>
                      </td>
                      <td className="px-4 py-2.5 text-gray-500">{p.participant_count}명</td>
                      <td className="px-4 py-2.5">
                        <select value={p.status} onChange={e=>updatePoolStatus(p.id,e.target.value)} className="border border-gray-200 rounded-lg px-1.5 py-1 text-xs outline-none bg-white">
                          {['OPEN','CONFIRMED','SCHEDULED','COMPLETED','CANCELLED'].map(s=><option key={s} value={s}>{s}</option>)}
                        </select>
                      </td>
                      <td className="px-4 py-2.5 text-gray-400">{new Date(p.expires_at).toLocaleDateString('ko-KR')}</td>
                      <td className="px-4 py-2.5">
                        <button onClick={()=>deletePool(p.id)} className="p-1.5 text-red-400 hover:bg-red-50 rounded-lg"><Trash2 size={12}/></button>
                      </td>
                    </tr>;
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* 모달들 */}
      {reviewBin && (
        <RoadViewModal bin={reviewBin} onClose={()=>setReviewBin(null)}
          onApprove={()=>approveBin(reviewBin.id)}
          onReject={(reason)=>rejectBin(reviewBin.id, reason)} />
      )}
      {editBin && (
        <BinEditModal bin={editBin} onClose={()=>setEditBin(null)}
          onSave={(data)=>saveBin(editBin.id, data)} />
      )}
      {editAdv && (
        <AdvertiserEditModal adv={editAdv} onClose={()=>setEditAdv(null)}
          onSave={(data)=>saveAdv(editAdv.id, data)} />
      )}
    </div>
  );
}
