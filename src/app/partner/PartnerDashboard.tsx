/**
 * /dashboard
 * 파트너 업체 전용 대시보드
 * - 이번 달 매칭 현황 & 한도 시각화
 * - FREE 10건 초과 시 업그레이드 배너 강조
 * - 최근 매칭 신청 목록
 * - 플랜 업그레이드 모달
 */

import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { supabase } from '../../lib/supabase';
import {
  Truck, Users, TrendingUp, AlertTriangle, CheckCircle,
  ChevronRight, Phone, MapPin, Clock, Zap, ArrowLeft,
  Star, BarChart2, RefreshCw, Loader2, X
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

const PLAN_META: Record<string, { label: string; color: string; bg: string; nextPlan?: string }> = {
  FREE:   { label: '무료', color: '#5F5E5A', bg: '#F1EFE8', nextPlan: 'SILVER' },
  SILVER: { label: '실버', color: '#185FA5', bg: '#E6F1FB', nextPlan: 'GOLD' },
  GOLD:   { label: '골드', color: '#633806', bg: '#FAEEDA' },
};

const STATUS_META: Record<string, { label: string; color: string }> = {
  PENDING:   { label: '대기', color: 'text-amber-600' },
  MATCHED:   { label: '매칭됨', color: 'text-blue-600' },
  COMPLETED: { label: '완료', color: 'text-green-600' },
  CANCELLED: { label: '취소', color: 'text-gray-400' },
};

export default function PartnerDashboard() {
  const navigate = useNavigate();
  const [session, setSession] = useState<any>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [requests, setRequests] = useState<Request[]>([]);
  const [loading, setLoading] = useState(true);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [selectedUpgrade, setSelectedUpgrade] = useState('SILVER');

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      if (!data.session) { navigate('/login'); return; }
      setSession(data.session);
      await loadData(data.session.user.id);
    });
  }, []);

  async function loadData(userId: string) {
    setLoading(true);
    try {
      // 업체 통계 조회
      const { data: advData } = await supabase
        .from('advertiser_stats')
        .select('*')
        .eq('id', (await supabase.from('advertiser').select('id').eq('user_id', userId).single()).data?.id)
        .single();

      if (!advData) { navigate('/partner'); return; }
      setStats(advData);

      // FREE 10건 초과 시 업그레이드 모달 자동 표시
      if (advData.tier === 'FREE' && advData.monthly_match_count >= 8) {
        setShowUpgradeModal(true);
      }

      // 최근 매칭 신청 목록
      const { data: reqData } = await supabase
        .from('collection_requests')
        .select('id,customer_name,customer_phone,address,details,status,created_at')
        .eq('advertiser_id', advData.id)
        .order('created_at', { ascending: false })
        .limit(10);
      setRequests(reqData || []);
    } finally {
      setLoading(false);
    }
  }

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <Loader2 className="animate-spin text-emerald-500" size={32} />
    </div>
  );

  if (!stats) return null;

  const meta = PLAN_META[stats.tier] || PLAN_META.FREE;
  const usagePct = Math.min((stats.monthly_match_count / stats.monthly_limit) * 100, 100);
  const isNearLimit = stats.tier === 'FREE' && stats.monthly_match_count >= 8;
  const isAtLimit = stats.tier === 'FREE' && stats.monthly_match_count >= stats.monthly_limit;

  return (
    <div className="min-h-screen bg-gray-50">
      <Helmet><title>파트너 대시보드 | 클린수거함</title></Helmet>

      {/* 헤더 */}
      <header className="sticky top-0 z-10 bg-white border-b border-gray-100">
        <div className="max-w-2xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link to="/" className="p-2 -ml-2 rounded-full hover:bg-gray-100 text-gray-600"><ArrowLeft size={18} /></Link>
            <div>
              <h1 className="text-sm font-bold text-gray-900 leading-tight">{stats.business_name}</h1>
              <span style={{ background: meta.bg, color: meta.color }} className="text-[10px] font-bold px-2 py-0.5 rounded-full">{meta.label} 플랜</span>
            </div>
          </div>
          <button onClick={() => loadData(session.user.id)} className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-50">
            <RefreshCw size={16} />
          </button>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-5 pb-20 space-y-4">

        {/* ── 한도 초과 경고 배너 ── */}
        <AnimatePresence>
          {isAtLimit && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-red-50 border border-red-200 rounded-2xl p-4 flex items-start gap-3"
            >
              <AlertTriangle size={18} className="text-red-500 shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-bold text-red-700">이번 달 매칭 한도 초과</p>
                <p className="text-xs text-red-600 mt-0.5">FREE 플랜은 월 10건이 한도입니다. 신규 매칭 신청이 더 이상 배정되지 않습니다.</p>
              </div>
              <button
                onClick={() => setShowUpgradeModal(true)}
                className="shrink-0 text-xs font-bold text-white bg-red-500 hover:bg-red-600 px-3 py-1.5 rounded-lg transition-colors"
              >
                업그레이드
              </button>
            </motion.div>
          )}
          {isNearLimit && !isAtLimit && (
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
              className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-center gap-3">
              <Zap size={16} className="text-amber-500 shrink-0" />
              <p className="text-xs text-amber-700 flex-1">이번 달 한도까지 <strong>{stats.monthly_limit - stats.monthly_match_count}건</strong> 남았습니다. 지금 업그레이드하면 무제한으로 받을 수 있어요.</p>
              <button onClick={() => setShowUpgradeModal(true)} className="shrink-0 text-xs font-bold text-white bg-amber-500 px-3 py-1.5 rounded-lg">업그레이드</button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── 이번 달 매칭 현황 ── */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-gray-900">이번 달 매칭 현황</h2>
            <span className="text-xs text-gray-400">{new Date().getMonth() + 1}월</span>
          </div>

          <div className="flex items-end justify-between mb-2">
            <div>
              <span className="text-4xl font-black text-gray-900">{stats.monthly_match_count}</span>
              <span className="text-gray-400 text-sm ml-1">
                / {stats.monthly_limit >= 999999 ? '무제한' : `${stats.monthly_limit}건`}
              </span>
            </div>
            <span className="text-sm font-bold" style={{ color: meta.color }}>{Math.round(usagePct)}%</span>
          </div>

          <div className="h-3 bg-gray-100 rounded-full overflow-hidden mb-2">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${usagePct}%` }}
              transition={{ duration: 0.8 }}
              className="h-full rounded-full"
              style={{
                background: usagePct >= 100 ? '#ef4444'
                  : usagePct >= 80 ? '#f59e0b'
                  : 'linear-gradient(90deg, #0a3d1f, #1a7a40)',
              }}
            />
          </div>

          {stats.tier === 'FREE' && (
            <p className="text-xs text-gray-400">
              {stats.monthly_limit - stats.monthly_match_count > 0
                ? `${stats.monthly_limit - stats.monthly_match_count}건 더 받을 수 있어요`
                : '한도를 모두 사용했습니다'}
              {' · '}
              <button onClick={() => setShowUpgradeModal(true)} className="text-emerald-600 font-bold underline">무제한으로 업그레이드 →</button>
            </p>
          )}
        </div>

        {/* ── 통계 카드 ── */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: '총 매칭', value: stats.total_matches, icon: <Truck size={15} className="text-emerald-600" /> },
            { label: '완료', value: stats.completed_matches, icon: <CheckCircle size={15} className="text-blue-600" /> },
            { label: '이번 달', value: stats.this_month_matches, icon: <TrendingUp size={15} className="text-purple-600" /> },
          ].map(({ label, value, icon }) => (
            <div key={label} className="bg-white rounded-xl border border-gray-100 p-3 text-center shadow-sm">
              <div className="flex justify-center mb-1">{icon}</div>
              <p className="text-xl font-black text-gray-900">{value}</p>
              <p className="text-[11px] text-gray-400">{label}</p>
            </div>
          ))}
        </div>

        {/* ── 최근 매칭 신청 ── */}
        <div>
          <h2 className="text-sm font-bold text-gray-700 mb-2">최근 매칭 신청</h2>
          {requests.length === 0 ? (
            <div className="bg-white rounded-2xl border border-gray-100 p-8 text-center">
              <Truck size={28} className="mx-auto mb-2 text-gray-200" />
              <p className="text-sm text-gray-400">아직 매칭된 수거 신청이 없어요</p>
              <p className="text-xs text-gray-300 mt-1">지역 내 사용자가 신청하면 여기에 표시됩니다</p>
            </div>
          ) : (
            <div className="space-y-2">
              {requests.map(req => {
                const sm = STATUS_META[req.status] || STATUS_META.PENDING;
                return (
                  <div key={req.id} className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5">
                          <span className={`text-[10px] font-bold ${sm.color}`}>{sm.label}</span>
                          <span className="text-[10px] text-gray-400">{new Date(req.created_at).toLocaleDateString('ko-KR', { month: 'short', day: 'numeric' })}</span>
                        </div>
                        <p className="text-sm font-semibold text-gray-900">{req.customer_name || '이름 없음'}</p>
                        <p className="text-xs text-gray-400 truncate mt-0.5">{req.address}</p>
                        {req.details && <p className="text-xs text-blue-500 mt-0.5 truncate">{req.details}</p>}
                      </div>
                      <a href={`tel:${req.customer_phone}`}
                        className="shrink-0 flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-100 px-2.5 py-2 rounded-xl hover:bg-emerald-100 transition-colors">
                        <Phone size={12} /> {req.customer_phone}
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* ── 빠른 링크 ── */}
        <div className="grid grid-cols-2 gap-2">
          <Link to="/pool/advertiser" className="bg-white rounded-xl border border-gray-100 p-4 flex items-center gap-2 hover:border-emerald-200 transition-colors shadow-sm">
            <Users size={16} className="text-emerald-600" />
            <div>
              <p className="text-xs font-bold text-gray-900">공동 수거 관리</p>
              <p className="text-[10px] text-gray-400">공고 등록 & 참여자 확인</p>
            </div>
          </Link>
          {meta.nextPlan && (
            <button onClick={() => setShowUpgradeModal(true)} className="bg-white rounded-xl border border-gray-100 p-4 flex items-center gap-2 hover:border-amber-200 transition-colors shadow-sm text-left">
              <Star size={16} className="text-amber-500" />
              <div>
                <p className="text-xs font-bold text-gray-900">{meta.nextPlan} 업그레이드</p>
                <p className="text-[10px] text-gray-400">무제한 매칭 & 우선 노출</p>
              </div>
            </button>
          )}
        </div>
      </main>

      {/* ── 업그레이드 모달 ── */}
      <AnimatePresence>
        {showUpgradeModal && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 40 }}
              className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden"
            >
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
                    <p className="text-xs text-red-600 font-semibold">이번 달 10건 한도를 모두 사용했습니다. 업그레이드해야 신청을 더 받을 수 있어요.</p>
                  </div>
                )}

                {['SILVER', 'GOLD'].map(planId => {
                  const planPrice = planId === 'SILVER' ? 49000 : 99000;
                  const features = planId === 'SILVER'
                    ? ['지역 3개', '무제한 매칭', '우선 노출', '카카오 알림톡']
                    : ['지역 무제한', '무제한 매칭', '최상단 노출', '전담 매니저'];
                  return (
                    <div
                      key={planId}
                      onClick={() => setSelectedUpgrade(planId)}
                      className={`p-4 rounded-2xl border-2 cursor-pointer transition-all ${selectedUpgrade === planId ? 'border-emerald-500 bg-emerald-50' : 'border-gray-100 hover:border-gray-300'}`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${selectedUpgrade === planId ? 'border-emerald-500 bg-emerald-500' : 'border-gray-300'}`}>
                            {selectedUpgrade === planId && <div className="w-2 h-2 rounded-full bg-white" />}
                          </div>
                          <span className="text-sm font-bold text-gray-900">{planId === 'SILVER' ? '실버' : '골드'}</span>
                          {planId === 'GOLD' && <span className="text-[10px] bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded font-bold">추천</span>}
                        </div>
                        <div className="text-right">
                          <span className="text-sm font-black text-gray-900">₩{planPrice.toLocaleString()}/월</span>
                          <p className="text-[10px] text-gray-400">연간 결제 시 14% 할인</p>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-1.5 ml-6">
                        {features.map(f => (
                          <span key={f} className="text-[10px] bg-white border border-gray-200 text-gray-600 px-2 py-0.5 rounded-full">{f}</span>
                        ))}
                      </div>
                    </div>
                  );
                })}

                <Link
                  to="/partner"
                  onClick={() => setShowUpgradeModal(false)}
                  className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl text-sm font-bold text-white"
                  style={{ background: 'linear-gradient(135deg,#0a3d1f,#1a7a40)' }}
                >
                  {selectedUpgrade === 'SILVER' ? '실버' : '골드'}로 업그레이드 <ChevronRight size={15} />
                </Link>
                <button onClick={() => setShowUpgradeModal(false)} className="w-full py-3 text-sm text-gray-400 font-medium">
                  나중에 업그레이드
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
