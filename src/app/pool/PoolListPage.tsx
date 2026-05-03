/**
 * /pool
 * 동네 공동 수거 풀 목록 페이지
 * 사용자가 동네 공동 수거에 참여 신청하는 화면
 */

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { supabase } from '../../lib/supabase';
import { Truck, Users, Package, ChevronRight, MapPin, Clock, CheckCircle, Zap, ArrowLeft } from 'lucide-react';
import { motion } from 'motion/react';
import PoolJoinModal from './PoolJoinModal';
import AdBanner from '../../components/AdBanner';

interface Pool {
  id: string;
  business_name: string;
  contact_phone: string;
  tier: string;
  city: string;
  district: string;
  title: string;
  target_kg: number;
  current_kg: number;
  participant_count: number;
  status: string;
  scheduled_date: string | null;
  scheduled_note: string | null;
  expires_at: string;
  progress_pct: number;
  remaining_kg: number;
}

const STATUS_META: Record<string, { label: string; color: string; bg: string }> = {
  OPEN:      { label: '모집 중',   color: '#0C447C', bg: '#E6F1FB' },
  CONFIRMED: { label: '목표 달성!', color: '#27500A', bg: '#EAF3DE' },
  SCHEDULED: { label: '수거 예정', color: '#633806', bg: '#FAEEDA' },
  COMPLETED: { label: '완료',     color: '#444441', bg: '#F1EFE8' },
  CANCELLED: { label: '취소됨',   color: '#791F1F', bg: '#FCEBEB' },
};

export default function PoolListPage() {
  const [pools, setPools] = useState<Pool[]>([]);
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<any>(null);
  const [selectedPool, setSelectedPool] = useState<Pool | null>(null);
  const [filterDistrict, setFilterDistrict] = useState('전체');

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    fetchPools();
  }, []);

  async function fetchPools() {
    setLoading(true);
    const { data } = await supabase
      .from('pool_summary')
      .select('*')
      .in('status', ['OPEN', 'CONFIRMED', 'SCHEDULED'])
      .order('status', { ascending: true })
      .order('progress_pct', { ascending: false });
    setPools(data || []);
    setLoading(false);
  }

  const districts = ['전체', ...Array.from(new Set(pools.map(p => p.district)))];
  const filtered = filterDistrict === '전체' ? pools : pools.filter(p => p.district === filterDistrict);

  return (
    <div className="min-h-screen bg-gray-50">
      <Helmet>
        <title>동네 공동 수거 — 우리 동네 헌옷 함께 모으기 | 클린수거함</title>
        <meta name="description" content="혼자서는 수거 기준량이 안 될 때, 이웃과 함께 모아서 무료 방문 수거를 신청하세요." />
      </Helmet>

      {/* 헤더 */}
      <header className="sticky top-0 z-10 bg-white border-b border-gray-100">
        <div className="max-w-2xl mx-auto px-4 h-14 flex items-center gap-3">
          <Link to="/" className="p-2 -ml-2 rounded-full hover:bg-gray-100 text-gray-600"><ArrowLeft size={20} /></Link>
          <div>
            <h1 className="text-base font-bold text-gray-900">동네 공동 수거</h1>
            <p className="text-xs text-gray-400">이웃과 함께 모아서 무료 방문 수거</p>
          </div>
          <Link to="/pool/advertiser" className="ml-auto text-xs text-emerald-700 font-bold bg-emerald-50 border border-emerald-100 px-3 py-1.5 rounded-xl hover:bg-emerald-100 transition-colors">
            업체용 관리
          </Link>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-5 pb-16 space-y-4">

        {/* 히어로 */}
        <section className="rounded-2xl overflow-hidden"
          style={{ background: 'linear-gradient(135deg, #0a3d1f 0%, #1a7a40 100%)' }}>
          <div className="p-5 text-white">
            <div className="flex items-center gap-2 mb-2">
              <Users size={16} className="text-green-300" />
              <span className="text-xs font-bold text-green-300 uppercase tracking-widest">공동 수거</span>
            </div>
            <h2 className="text-xl font-bold mb-1">혼자선 기준량이 안 되나요?</h2>
            <p className="text-sm text-green-100 leading-relaxed">이웃과 함께 모으면 됩니다. 업체가 설정한 목표 kg에 도달하면 방문 수거가 출발합니다.</p>
            <div className="flex gap-3 mt-4">
              {[
                { icon: <Package size={14} />, text: '개인 한계 없음' },
                { icon: <Truck size={14} />, text: '목표 달성 시 무료 수거' },
                { icon: <Zap size={14} />, text: '달성 즉시 알림' },
              ].map(({ icon, text }) => (
                <div key={text} className="flex items-center gap-1.5 text-xs text-green-200">
                  {icon}{text}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 지역 필터 */}
        {districts.length > 2 && (
          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
            {districts.map(d => (
              <button
                key={d}
                onClick={() => setFilterDistrict(d)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all border ${
                  filterDistrict === d
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-white text-gray-600 border-gray-200 hover:border-emerald-400'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        )}

        {/* 광고 */}
        <AdBanner slot="pool-top" format="auto" />

        {/* 풀 목록 */}
        {loading ? (
          <div className="space-y-3">
            {[1,2,3].map(i => (
              <div key={i} className="bg-white rounded-2xl h-36 animate-pulse border border-gray-100" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-2xl p-10 text-center border border-gray-100">
            <Truck size={32} className="mx-auto mb-3 text-gray-200" />
            <p className="text-sm font-semibold text-gray-700 mb-1">현재 모집 중인 공동 수거가 없어요</p>
            <p className="text-xs text-gray-400">파트너 업체가 공고를 올리면 여기에 표시됩니다.</p>
            <Link to="/partner" className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-100 px-4 py-2 rounded-xl hover:bg-emerald-100 transition-colors">
              수거 업체로 참여하기 →
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((pool, i) => {
              const meta = STATUS_META[pool.status] || STATUS_META.OPEN;
              const pct = Math.min(pool.progress_pct, 100);
              const daysLeft = Math.max(0, Math.ceil((new Date(pool.expires_at).getTime() - Date.now()) / 86400000));

              return (
                <motion.div
                  key={pool.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden"
                >
                  <div className="p-4">
                    {/* 상단 */}
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span style={{ background: meta.bg, color: meta.color }} className="text-[10px] font-bold px-2 py-0.5 rounded-full">
                            {meta.label}
                          </span>
                          <span className="text-[11px] text-gray-400 flex items-center gap-1">
                            <MapPin size={10} /> {pool.district}
                          </span>
                          {pool.tier === 'GOLD' && (
                            <span className="text-[10px] bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded font-bold">GOLD</span>
                          )}
                        </div>
                        <h3 className="text-sm font-bold text-gray-900 truncate">{pool.title}</h3>
                        <p className="text-xs text-gray-500 mt-0.5">{pool.business_name}</p>
                      </div>
                      {pool.status === 'SCHEDULED' && pool.scheduled_date && (
                        <div className="text-right shrink-0">
                          <p className="text-[10px] text-amber-600 font-bold">수거 예정일</p>
                          <p className="text-xs font-bold text-gray-900">{new Date(pool.scheduled_date).toLocaleDateString('ko-KR', { month: 'short', day: 'numeric' })}</p>
                        </div>
                      )}
                    </div>

                    {/* 진행률 바 */}
                    <div className="mb-3">
                      <div className="flex justify-between items-center mb-1.5">
                        <div className="flex items-center gap-2 text-xs text-gray-600">
                          <Package size={12} className="text-gray-400" />
                          <span>
                            <strong className="text-gray-900">{pool.current_kg}kg</strong>
                            <span className="text-gray-400"> / 목표 {pool.target_kg}kg</span>
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-gray-400">
                          <Users size={11} /> {pool.participant_count}명 참여
                          {pool.status === 'OPEN' && <span>· {daysLeft}일 남음</span>}
                        </div>
                      </div>
                      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${pct}%` }}
                          transition={{ duration: 0.8, delay: i * 0.05 + 0.2 }}
                          className="h-full rounded-full"
                          style={{
                            background: pct >= 100
                              ? 'linear-gradient(90deg, #16a34a, #4ade80)'
                              : pct >= 70
                              ? 'linear-gradient(90deg, #0f6e56, #22c55e)'
                              : 'linear-gradient(90deg, #3b82f6, #60a5fa)',
                          }}
                        />
                      </div>
                      {pool.status === 'OPEN' && pool.remaining_kg > 0 && (
                        <p className="text-[11px] text-gray-400 mt-1">
                          <span className="text-blue-600 font-semibold">{pool.remaining_kg}kg</span> 더 모이면 수거 출발!
                        </p>
                      )}
                      {pool.status === 'CONFIRMED' && (
                        <p className="text-[11px] text-emerald-600 font-semibold mt-1 flex items-center gap-1">
                          <CheckCircle size={11} /> 목표 달성! 업체에서 일정 확인 중입니다.
                        </p>
                      )}
                    </div>

                    {/* 수거 일정 안내 */}
                    {pool.scheduled_note && (
                      <div className="bg-amber-50 border border-amber-100 rounded-xl px-3 py-2 mb-3">
                        <p className="text-xs text-amber-700 flex items-center gap-1.5">
                          <Clock size={11} /> {pool.scheduled_note}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* 참여 버튼 */}
                  {pool.status === 'OPEN' && (
                    <button
                      onClick={() => setSelectedPool(pool)}
                      className="w-full flex items-center justify-between px-4 py-3 transition-colors"
                      style={{ background: 'linear-gradient(135deg, #0a3d1f, #1a7a40)', color: '#fff' }}
                    >
                      <span className="text-sm font-bold">참여 신청하기</span>
                      <ChevronRight size={16} />
                    </button>
                  )}
                  {pool.status === 'CONFIRMED' && (
                    <button
                      onClick={() => setSelectedPool(pool)}
                      className="w-full flex items-center justify-between px-4 py-3 bg-emerald-600 hover:bg-emerald-700 text-white transition-colors"
                    >
                      <span className="text-sm font-bold">아직 참여 가능 — 신청하기</span>
                      <ChevronRight size={16} />
                    </button>
                  )}
                  {pool.status === 'SCHEDULED' && (
                    <div className="px-4 py-3 bg-amber-50 flex items-center gap-2">
                      <Clock size={14} className="text-amber-600" />
                      <span className="text-sm font-semibold text-amber-700">수거 일정이 확정되었습니다</span>
                    </div>
                  )}
                </motion.div>
              );
            })}
          </div>
        )}

        <AdBanner slot="pool-bottom" format="auto" />

        {/* 업체 모집 배너 */}
        <Link to="/partner" className="flex items-center justify-between bg-white border border-gray-100 rounded-2xl p-4 hover:border-emerald-200 transition-colors">
          <div>
            <p className="text-xs text-gray-400 mb-0.5">수거 업체이신가요?</p>
            <p className="text-sm font-bold text-gray-900">공동 수거 공고 올리기 →</p>
          </div>
          <Truck size={20} className="text-emerald-500" />
        </Link>
      </main>

      {/* 참여 신청 모달 */}
      {selectedPool && (
        <PoolJoinModal
          pool={selectedPool}
          session={session}
          onClose={() => setSelectedPool(null)}
          onSuccess={() => { setSelectedPool(null); fetchPools(); }}
        />
      )}
    </div>
  );
}
