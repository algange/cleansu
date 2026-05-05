/**
 * PoolJoinModal.tsx
 * 사용자가 공동 수거 풀에 참여 신청하는 모달
 */

import { useState, useRef } from 'react';
import { X, Package, MapPin, Phone, User as UserIcon, Camera, ChevronRight, CheckCircle, Loader2, Users, Truck } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { supabase } from '../../lib/supabase';
import { useDaumPostcodePopup } from 'react-daum-postcode';
import { notifyCollectionConfirm } from '../../lib/kakaoNotify';
import { awardPoints } from '../../lib/ecoPoints';

interface Pool {
  id: string;
  title: string;
  business_name: string;
  district: string;
  target_kg: number;
  current_kg: number;
  participant_count: number;
  remaining_kg: number;
  progress_pct: number;
}

interface Props {
  pool: Pool;
  session: any;
  onClose: () => void;
  onSuccess: () => void;
}

const KG_OPTIONS = [
  { label: '5kg 미만', value: 3 },
  { label: '5~10kg', value: 7 },
  { label: '10~20kg', value: 15 },
  { label: '20~30kg', value: 25 },
  { label: '30kg 이상', value: 35 },
];

export default function PoolJoinModal({ pool, session, onClose, onSuccess }: Props) {
  const [name, setName] = useState(session?.user?.user_metadata?.full_name || '');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [detailAddress, setDetailAddress] = useState('');
  const [quantityKg, setQuantityKg] = useState<number | null>(null);
  const [note, setNote] = useState('');
  const [images, setImages] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [newProgress, setNewProgress] = useState<number | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const openPostcode = useDaumPostcodePopup('https://t1.daumcdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js');

  const handleAddressSearch = () => {
    openPostcode({
      onComplete: (data: any) => {
        let full = data.address;
        if (data.addressType === 'R') {
          let extra = '';
          if (data.bname) extra += data.bname;
          if (data.buildingName) extra += (extra ? ', ' : '') + data.buildingName;
          if (extra) full += ` (${extra})`;
        }
        setAddress(full);
      }
    });
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).slice(0, 3 - images.length);
    const next = [...images, ...files].slice(0, 3);
    setImages(next);
    setPreviews(next.map(f => URL.createObjectURL(f)));
    e.target.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session || !phone || !address || !quantityKg) return;
    setIsSubmitting(true);

    try {
      const fullAddress = detailAddress ? `${address} ${detailAddress}` : address;

      // 이미지 업로드
      const urls: string[] = [];
      for (const file of images) {
        const name = `pool/${pool.id}/${Date.now()}_${Math.random().toString(36).slice(2)}`;
        const { error } = await supabase.storage.from('collection_images').upload(name, file, { upsert: false });
        if (!error) {
          const { data } = supabase.storage.from('collection_images').getPublicUrl(name);
          urls.push(data.publicUrl);
        }
      }

      // 참여 신청 저장
      const { error } = await supabase.from('pool_participants').insert({
        pool_id:     pool.id,
        user_id:     session.user.id,
        name,
        phone,
        address: fullAddress,
        quantity_kg: quantityKg,
        note,
        images:      urls,
      });

      if (error) {
        if (error.code === '23505') throw new Error('이미 이 공동 수거에 참여하셨습니다.');
        throw error;
      }

      // 업데이트된 풀 진행률 조회
      const { data: updated } = await supabase
        .from('pool_summary')
        .select('progress_pct, current_kg, status')
        .eq('id', pool.id)
        .single();

      setNewProgress(updated?.progress_pct ?? null);

      // 카카오 알림 (설정된 경우)
      await notifyCollectionConfirm({
        phone,
        requestId: `POOL-${pool.id.slice(0, 8).toUpperCase()}`,
        advertiserName: pool.business_name,
        advertiserPhone: '업체 확정 후 안내',
        address: fullAddress,
      }).catch(() => {/* 알림 실패 무시 */});

      setDone(true);
      awardPoints(session.user.id, 'pool_join', pool.id).catch(() => {});
    } catch (err: any) {
      alert(err.message || '참여 신청 중 오류가 발생했습니다.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const progressAfter = newProgress ?? Math.min(((pool.current_kg + (quantityKg || 0)) / pool.target_kg) * 100, 100);

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[1200] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4">
        <motion.div
          initial={{ opacity: 0, y: '100%' }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: '100%' }}
          transition={{ type: 'spring', damping: 28, stiffness: 320 }}
          className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
        >
          {/* 헤더 */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 shrink-0"
            style={{ background: 'linear-gradient(135deg, #0a3d1f, #1a7a40)' }}>
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center">
                <Users size={15} className="text-green-200" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-white leading-tight">공동 수거 참여 신청</h2>
                <p className="text-[10px] text-green-300">{pool.district} · {pool.business_name}</p>
              </div>
            </div>
            <button onClick={onClose} className="p-2 text-white/60 hover:text-white bg-white/10 rounded-full">
              <X size={16} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto">
            {!done ? (
              <form onSubmit={handleSubmit} className="p-5 space-y-4">

                {/* 현재 진행 상황 */}
                <div className="bg-gray-50 rounded-2xl p-4 border border-gray-100">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-xs font-bold text-gray-700">{pool.title}</span>
                    <span className="text-xs text-gray-500">{pool.current_kg}kg / {pool.target_kg}kg</span>
                  </div>
                  <div className="h-2 bg-gray-200 rounded-full overflow-hidden mb-1.5">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${Math.min(pool.progress_pct, 100)}%`,
                        background: 'linear-gradient(90deg, #3b82f6, #60a5fa)',
                      }}
                    />
                  </div>
                  {pool.remaining_kg > 0 && (
                    <p className="text-[11px] text-gray-500">
                      <span className="text-blue-600 font-semibold">{pool.remaining_kg}kg</span> 더 모이면 수거 출발
                      · <span className="text-gray-500">{pool.participant_count}명 참여 중</span>
                    </p>
                  )}
                </div>

                {/* 수거량 선택 */}
                <div>
                  <label className="text-sm font-bold text-gray-700 mb-2 flex items-center gap-1.5">
                    <Package size={14} className="text-gray-400" /> 내 수거 예정량 <span className="text-red-400">*</span>
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {KG_OPTIONS.map(({ label, value }) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setQuantityKg(value)}
                        className={`py-2.5 rounded-xl text-xs font-semibold border transition-all ${
                          quantityKg === value
                            ? 'border-emerald-500 text-emerald-700 bg-emerald-50'
                            : 'border-gray-200 text-gray-600 bg-gray-50 hover:border-emerald-300'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  {quantityKg && (
                    <p className="text-[11px] text-emerald-600 mt-1.5 font-semibold">
                      내 참여 후 예상 진행률: {Math.min(Math.round(progressAfter), 100)}%
                      {pool.current_kg + quantityKg >= pool.target_kg && ' 🎉 목표 달성!'}
                    </p>
                  )}
                </div>

                {/* 이름 */}
                <div>
                  <label className="text-sm font-bold text-gray-700 mb-1.5 flex items-center gap-1.5">
                    <UserIcon size={13} className="text-gray-400" /> 이름
                  </label>
                  <input value={name} onChange={e => setName(e.target.value)} placeholder="홍길동" className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-500" />
                </div>

                {/* 연락처 */}
                <div>
                  <label className="text-sm font-bold text-gray-700 mb-1.5 flex items-center gap-1.5">
                    <Phone size={13} className="text-gray-400" /> 연락처 <span className="text-red-400">*</span>
                  </label>
                  <input type="tel" value={phone} onChange={e => setPhone(e.target.value)} required placeholder="010-0000-0000" className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-500" />
                </div>

                {/* 수거 주소 */}
                <div>
                  <label className="text-sm font-bold text-gray-700 mb-1.5 flex items-center gap-1.5">
                    <MapPin size={13} className="text-gray-400" /> 수거 주소 <span className="text-red-400">*</span>
                  </label>
                  <div className="flex gap-2 mb-2">
                    <input value={address} readOnly placeholder="주소 검색" className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none" />
                    <button type="button" onClick={handleAddressSearch} className="bg-gray-800 text-white px-3 py-2.5 rounded-xl text-xs font-bold hover:bg-gray-900 transition-colors whitespace-nowrap">
                      검색
                    </button>
                  </div>
                  <input value={detailAddress} onChange={e => setDetailAddress(e.target.value)} placeholder="상세주소 (동/호수, 건물명 등)" className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-500" />
                  <p className="text-[11px] text-gray-400 mt-1">* {pool.district} 내 주소만 입력 가능합니다.</p>
                </div>

                {/* 사진 */}
                <div>
                  <label className="text-sm font-bold text-gray-700 mb-2 flex items-center gap-1.5">
                    <Camera size={13} className="text-gray-400" /> 물품 사진 <span className="text-gray-400 font-normal text-xs">(선택, 최대 3장)</span>
                  </label>
                  <div className="flex gap-2 flex-wrap">
                    {previews.map((src, i) => (
                      <div key={i} className="relative w-18 h-18 rounded-xl overflow-hidden border border-gray-200" style={{ width: 72, height: 72 }}>
                        <img src={src} alt="" className="w-full h-full object-cover" />
                        <button type="button" onClick={() => { const ni = images.filter((_,j)=>j!==i); setImages(ni); setPreviews(ni.map(f=>URL.createObjectURL(f))); }} className="absolute top-1 right-1 bg-black/50 text-white rounded-full p-0.5"><X size={9}/></button>
                      </div>
                    ))}
                    {previews.length < 3 && (
                      <button type="button" onClick={() => fileRef.current?.click()} className="border-2 border-dashed border-gray-300 hover:border-emerald-400 text-gray-400 hover:text-emerald-500 rounded-xl flex flex-col items-center justify-center transition-colors" style={{ width: 72, height: 72 }}>
                        <Camera size={16} /><span className="text-[9px] mt-1">추가</span>
                      </button>
                    )}
                  </div>
                  <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={handleImageChange} />
                </div>

                {/* 메모 */}
                <div>
                  <label className="text-sm font-bold text-gray-700 mb-1.5 block">요청 사항 (선택)</label>
                  <textarea value={note} onChange={e => setNote(e.target.value)} placeholder="현관 앞 보관, 방문 가능 시간 등" rows={2} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-500 resize-none" />
                </div>

                <button
                  type="submit"
                  disabled={!phone || !address || !quantityKg || isSubmitting}
                  className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl font-bold text-sm text-white transition-all disabled:opacity-40"
                  style={{ background: 'linear-gradient(135deg, #0a3d1f, #1a7a40)' }}
                >
                  {isSubmitting
                    ? <><Loader2 size={16} className="animate-spin" /> 처리 중...</>
                    : <><Users size={16} /> 공동 수거 참여하기 <ChevronRight size={15} /></>}
                </button>
              </form>
            ) : (
              /* 완료 화면 */
              <div className="p-8 flex flex-col items-center text-center space-y-4">
                <div className="w-16 h-16 rounded-2xl flex items-center justify-center"
                  style={{ background: 'linear-gradient(135deg, #0a3d1f, #1a7a40)' }}>
                  <CheckCircle size={32} className="text-white" />
                </div>
                <h3 className="text-xl font-bold text-gray-900">참여 완료!</h3>
                <p className="text-sm text-gray-500 leading-relaxed">
                  <strong className="text-gray-800">{pool.title}</strong>에<br />
                  참여 신청이 완료되었습니다.
                </p>

                {/* 새 진행률 표시 */}
                {newProgress !== null && (
                  <div className="w-full bg-gray-50 rounded-2xl p-4 border border-gray-100">
                    <div className="flex justify-between text-xs text-gray-500 mb-2">
                      <span>현재 진행률</span>
                      <span className="font-bold text-gray-900">{Math.min(Math.round(newProgress), 100)}%</span>
                    </div>
                    <div className="h-3 bg-gray-200 rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min(newProgress, 100)}%` }}
                        transition={{ duration: 1, delay: 0.3 }}
                        className="h-full rounded-full"
                        style={{ background: newProgress >= 100
                          ? 'linear-gradient(90deg, #16a34a, #4ade80)'
                          : 'linear-gradient(90deg, #0a3d1f, #22c55e)' }}
                      />
                    </div>
                    {newProgress >= 100 ? (
                      <p className="text-xs text-emerald-600 font-bold mt-2 flex items-center justify-center gap-1">
                        <CheckCircle size={12} /> 목표 달성! 업체가 곧 연락드립니다.
                      </p>
                    ) : (
                      <p className="text-xs text-gray-400 mt-2">
                        {pool.target_kg - Math.round((newProgress / 100) * pool.target_kg)}kg 더 모이면 수거 출발!
                      </p>
                    )}
                  </div>
                )}

                <div className="bg-blue-50 border border-blue-100 rounded-xl p-3 w-full text-left">
                  <p className="text-xs text-blue-700 font-bold mb-0.5">다음 안내</p>
                  <p className="text-xs text-blue-600">목표 달성 시 <strong>{phone}</strong>으로 업체에서 수거 일정 안내 문자를 드립니다.</p>
                </div>

                <div className="flex gap-2 w-full">
                  <button onClick={onSuccess} className="flex-1 py-3 bg-gray-900 hover:bg-gray-800 text-white rounded-xl text-sm font-bold transition-colors">
                    목록으로
                  </button>
                  <button onClick={onClose} className="flex-1 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-sm font-bold transition-colors">
                    닫기
                  </button>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
