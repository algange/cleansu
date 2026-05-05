/**
 * /pool/advertiser
 * 업체 전용 — 공동 수거 풀 관리 페이지
 * 업체가 새 풀 생성, 참여자 확인, 수거 일정 확정하는 화면
 */

import { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { Plus, Users, Package, CheckCircle, Clock, ChevronRight, Truck, ArrowLeft, Calendar, X, Loader2 } from 'lucide-react';

interface Pool {
  id: string;
  title: string;
  district: string;
  target_kg: number;
  current_kg: number;
  participant_count: number;
  status: string;
  scheduled_date: string | null;
  scheduled_note: string | null;
  expires_at: string;
  progress_pct: number;
}

interface Participant {
  id: string;
  name: string;
  phone: string;
  address: string;
  quantity_kg: number;
  note: string;
  status: string;
  created_at: string;
}

const DISTRICTS = ['강남구','서초구','송파구','마포구','용산구','종로구','성동구','광진구','노원구','강서구','영등포구','관악구','강동구','수원시','성남시','부평구','해운대구'];

export default function PoolAdvertiserPage() {
  const [session, setSession] = useState<any>(null);
  const [advertiser, setAdvertiser] = useState<any>(null);
  const [pools, setPools] = useState<Pool[]>([]);
  const [selectedPool, setSelectedPool] = useState<Pool | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [loading, setLoading] = useState(true);

  // 새 풀 폼 상태
  const [newTitle, setNewTitle] = useState('');
  const [newDistrict, setNewDistrict] = useState('');
  const [newTargetKg, setNewTargetKg] = useState(100);
  const [newExpireDays, setNewExpireDays] = useState(30);
  const [newScheduledNote, setNewScheduledNote] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  // 일정 확정 폼
  const [schedulingPoolId, setSchedulingPoolId] = useState<string | null>(null);
  const [scheduleDate, setScheduleDate] = useState('');
  const [scheduleNote, setScheduleNote] = useState('');

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      setSession(data.session);
      if (data.session) {
        const email = data.session.user.email || '';
        const userId = data.session.user.id;

        let adv = null;
        if (email) {
          const { data: d } = await supabase.from('advertiser').select('*').eq('owner_email', email).maybeSingle();
          adv = d;
        }
        if (!adv) {
          const { data: d } = await supabase.from('advertiser').select('*').eq('user_id', userId).maybeSingle();
          adv = d;
        }
        setAdvertiser(adv);
        if (adv) fetchPools(adv.id);
      }
      setLoading(false);
    });
  }, []);

  async function fetchPools(advId: string) {
    const { data } = await supabase
      .from('collection_pools')
      .select('*')
      .eq('advertiser_id', advId)
      .order('created_at', { ascending: false });
    setPools(data || []);
  }

  async function fetchParticipants(poolId: string) {
    const { data } = await supabase
      .from('pool_participants')
      .select('*')
      .eq('pool_id', poolId)
      .neq('status', 'CANCELLED')
      .order('created_at', { ascending: false });
    setParticipants(data || []);
  }

  async function handleCreatePool(e: React.FormEvent) {
    e.preventDefault();
    if (!advertiser || !newTitle || !newDistrict || !newTargetKg) return;
    setIsCreating(true);
    try {
      const { error } = await supabase.from('collection_pools').insert({
        advertiser_id: advertiser.id,
        city: '서울',
        district: newDistrict,
        title: newTitle,
        target_kg: newTargetKg,
        expires_at: new Date(Date.now() + newExpireDays * 86400000).toISOString(),
        scheduled_note: newScheduledNote || null,
      });
      if (error) throw error;
      setShowCreateForm(false);
      setNewTitle(''); setNewDistrict(''); setNewTargetKg(100); setNewExpireDays(30); setNewScheduledNote('');
      fetchPools(advertiser.id);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setIsCreating(false);
    }
  }

  async function handleConfirmSchedule(poolId: string) {
    if (!scheduleDate) return;
    const { error } = await supabase.from('collection_pools').update({
      status: 'SCHEDULED',
      scheduled_date: scheduleDate,
      scheduled_note: scheduleNote,
    }).eq('id', poolId);
    if (!error) {
      setSchedulingPoolId(null);
      fetchPools(advertiser.id);
    }
  }

  async function handleCancelPool(poolId: string) {
    if (!confirm('이 공동 수거 공고를 취소하시겠습니까?')) return;
    await supabase.from('collection_pools').update({ status: 'CANCELLED' }).eq('id', poolId);
    fetchPools(advertiser.id);
  }

  const statusMeta: Record<string, { label: string; color: string; bg: string }> = {
    OPEN:      { label: '모집 중',  color: '#0C447C', bg: '#E6F1FB' },
    CONFIRMED: { label: '목표 달성', color: '#27500A', bg: '#EAF3DE' },
    SCHEDULED: { label: '수거 예정', color: '#633806', bg: '#FAEEDA' },
    COMPLETED: { label: '완료',    color: '#444441', bg: '#F1EFE8' },
    CANCELLED: { label: '취소됨',  color: '#791F1F', bg: '#FCEBEB' },
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center"><Loader2 className="animate-spin text-emerald-500" size={32} /></div>;

  if (!session) return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 p-4">
      <p className="text-gray-600 font-semibold">업체 로그인이 필요합니다.</p>
      <Link to="/login" className="bg-gray-900 text-white px-6 py-3 rounded-xl font-bold text-sm">로그인하기</Link>
    </div>
  );

  if (!advertiser) return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 p-4 text-center">
      <Truck size={40} className="text-gray-200" />
      <p className="text-gray-700 font-bold">파트너 업체 등록이 필요합니다.</p>
      <p className="text-sm text-gray-400">공동 수거 공고는 파트너 업체만 등록할 수 있습니다.</p>
      <Link to="/partner" className="bg-emerald-600 text-white px-6 py-3 rounded-xl font-bold text-sm hover:bg-emerald-700 transition-colors">파트너 등록하기</Link>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50">
      <Helmet><title>공동 수거 관리 | 클린수거함 업체</title></Helmet>

      <header className="sticky top-0 z-10 bg-white border-b border-gray-100">
        <div className="max-w-2xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link to="/pool" className="p-2 -ml-2 rounded-full hover:bg-gray-100 text-gray-600"><ArrowLeft size={20} /></Link>
            <div>
              <h1 className="text-base font-bold text-gray-900">공동 수거 관리</h1>
              <p className="text-xs text-gray-400">{advertiser.business_name}</p>
            </div>
          </div>
          <button
            onClick={() => setShowCreateForm(true)}
            className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-2 rounded-xl text-xs font-bold transition-colors"
          >
            <Plus size={14} /> 새 공고
          </button>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-5 pb-16 space-y-4">

        {/* 새 풀 생성 폼 */}
        {showCreateForm && (
          <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-gray-900">새 공동 수거 공고</h2>
              <button onClick={() => setShowCreateForm(false)} className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100"><X size={16} /></button>
            </div>
            <form onSubmit={handleCreatePool} className="space-y-3">
              <div>
                <label className="text-xs font-bold text-gray-600 mb-1 block">공고 제목 *</label>
                <input value={newTitle} onChange={e => setNewTitle(e.target.value)} required placeholder="예: 강남구 5월 공동 수거" className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-500" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-gray-600 mb-1 block">수거 지역 *</label>
                  <select value={newDistrict} onChange={e => setNewDistrict(e.target.value)} required className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-500">
                    <option value="">선택</option>
                    {DISTRICTS.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-600 mb-1 block">최소 목표 (kg) *</label>
                  <input type="number" value={newTargetKg} onChange={e => setNewTargetKg(Number(e.target.value))} required min={10} max={1000} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-500" />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-gray-600 mb-1 block">모집 기간 (일)</label>
                <div className="flex gap-2">
                  {[7, 14, 30].map(d => (
                    <button key={d} type="button" onClick={() => setNewExpireDays(d)} className={`flex-1 py-2 rounded-xl text-xs font-bold border transition-all ${newExpireDays === d ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-gray-50 text-gray-600 border-gray-200'}`}>{d}일</button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-gray-600 mb-1 block">수거 안내 메시지 (선택)</label>
                <input value={newScheduledNote} onChange={e => setNewScheduledNote(e.target.value)} placeholder="예: 목표 달성 후 2~3일 내 개별 연락드립니다" className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-500" />
              </div>
              <button type="submit" disabled={isCreating} className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-300 text-white font-bold py-3 rounded-xl text-sm flex items-center justify-center gap-2 transition-all">
                {isCreating ? <Loader2 size={15} className="animate-spin" /> : <Plus size={15} />}
                공고 등록하기
              </button>
            </form>
          </div>
        )}

        {/* 풀 목록 */}
        {pools.length === 0 ? (
          <div className="bg-white rounded-2xl p-10 text-center border border-gray-100">
            <Package size={32} className="mx-auto mb-3 text-gray-200" />
            <p className="text-sm font-semibold text-gray-700 mb-1">아직 등록된 공동 수거 공고가 없어요</p>
            <p className="text-xs text-gray-400 mb-4">새 공고를 등록하면 동네 주민들이 참여할 수 있어요.</p>
            <button onClick={() => setShowCreateForm(true)} className="bg-emerald-600 text-white px-5 py-2.5 rounded-xl text-sm font-bold hover:bg-emerald-700 transition-colors">
              첫 공고 등록하기
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {pools.map(pool => {
              const meta = statusMeta[pool.status] || statusMeta.OPEN;
              const pct = Math.min((pool.current_kg / pool.target_kg) * 100, 100);
              return (
                <div key={pool.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                  <div className="p-4">
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span style={{ background: meta.bg, color: meta.color }} className="text-[10px] font-bold px-2 py-0.5 rounded-full">{meta.label}</span>
                          <span className="text-[11px] text-gray-400">{pool.district}</span>
                        </div>
                        <h3 className="text-sm font-bold text-gray-900">{pool.title}</h3>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-gray-500">
                        <Users size={12} /> {pool.participant_count}명
                      </div>
                    </div>

                    <div className="mb-3">
                      <div className="flex justify-between text-xs text-gray-500 mb-1.5">
                        <span><strong className="text-gray-900">{pool.current_kg}kg</strong> / {pool.target_kg}kg</span>
                        <span>{Math.round(pct)}%</span>
                      </div>
                      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                        <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: pct >= 100 ? 'linear-gradient(90deg,#16a34a,#4ade80)' : 'linear-gradient(90deg,#3b82f6,#60a5fa)' }} />
                      </div>
                    </div>

                    <div className="flex gap-2">
                      {/* 참여자 보기 */}
                      <button
                        onClick={async () => {
                          setSelectedPool(pool);
                          await fetchParticipants(pool.id);
                        }}
                        className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold bg-gray-50 border border-gray-200 text-gray-700 hover:bg-gray-100 transition-colors"
                      >
                        <Users size={13} /> 참여자 {pool.participant_count}명
                      </button>

                      {/* 수거 일정 확정 */}
                      {(pool.status === 'OPEN' || pool.status === 'CONFIRMED') && (
                        <button
                          onClick={() => setSchedulingPoolId(pool.id)}
                          className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold bg-amber-50 border border-amber-200 text-amber-700 hover:bg-amber-100 transition-colors"
                        >
                          <Calendar size={13} /> 일정 확정
                        </button>
                      )}

                      {/* 완료 처리 */}
                      {pool.status === 'SCHEDULED' && (
                        <button
                          onClick={async () => {
                            await supabase.from('collection_pools').update({ status: 'COMPLETED' }).eq('id', pool.id);
                            await supabase.from('pool_participants').update({ status: 'COLLECTED' }).eq('pool_id', pool.id).eq('status', 'WAITING');
                            fetchPools(advertiser.id);
                          }}
                          className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold bg-emerald-50 border border-emerald-200 text-emerald-700 hover:bg-emerald-100 transition-colors"
                        >
                          <CheckCircle size={13} /> 수거 완료
                        </button>
                      )}

                      {/* 취소 */}
                      {pool.status === 'OPEN' && (
                        <button onClick={() => handleCancelPool(pool.id)} className="px-3 py-2 rounded-xl text-xs text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors border border-gray-200">
                          <X size={13} />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* 일정 확정 인라인 폼 */}
                  {schedulingPoolId === pool.id && (
                    <div className="px-4 pb-4 border-t border-gray-100 pt-3 space-y-2.5">
                      <p className="text-xs font-bold text-gray-700">수거 일정 확정</p>
                      <input type="date" value={scheduleDate} onChange={e => setScheduleDate(e.target.value)} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-amber-400" />
                      <input value={scheduleNote} onChange={e => setScheduleNote(e.target.value)} placeholder="예: 오전 10시~12시 사이 개별 연락드립니다" className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-amber-400" />
                      <div className="flex gap-2">
                        <button onClick={() => setSchedulingPoolId(null)} className="flex-1 py-2 rounded-xl text-xs font-bold bg-gray-50 border border-gray-200 text-gray-600">취소</button>
                        <button onClick={() => handleConfirmSchedule(pool.id)} disabled={!scheduleDate} className="flex-1 py-2 rounded-xl text-xs font-bold bg-amber-500 text-white disabled:bg-gray-300 hover:bg-amber-600 transition-colors">확정 저장</button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* 참여자 시트 */}
        {selectedPool && (
          <div className="fixed inset-0 z-50 bg-black/40 flex items-end sm:items-center justify-center p-0 sm:p-4">
            <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl overflow-hidden max-h-[80vh] flex flex-col shadow-2xl">
              <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
                <div>
                  <h3 className="text-sm font-bold text-gray-900">{selectedPool.title} 참여자</h3>
                  <p className="text-xs text-gray-400">{participants.length}명 · {participants.reduce((s,p)=>s+p.quantity_kg,0)}kg</p>
                </div>
                <button onClick={() => setSelectedPool(null)} className="p-2 text-gray-400 hover:text-gray-600 bg-gray-50 rounded-full"><X size={16} /></button>
              </div>
              <div className="flex-1 overflow-y-auto">
                {participants.length === 0 ? (
                  <div className="p-10 text-center text-gray-400 text-sm">아직 참여자가 없습니다.</div>
                ) : (
                  <div className="divide-y divide-gray-50">
                    {participants.map((p, i) => (
                      <div key={p.id} className="px-5 py-3.5 flex items-start gap-3">
                        <div className="w-7 h-7 rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold flex items-center justify-center shrink-0">{i+1}</div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-semibold text-gray-900">{p.name || '이름 없음'}</p>
                            <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">{p.quantity_kg}kg</span>
                          </div>
                          <p className="text-xs text-gray-500 mt-0.5">{p.phone}</p>
                          <p className="text-xs text-gray-400 truncate">{p.address}</p>
                          {p.note && <p className="text-xs text-blue-500 mt-0.5">메모: {p.note}</p>}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
