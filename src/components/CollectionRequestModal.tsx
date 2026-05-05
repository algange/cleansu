import React, { useState, useEffect, useRef } from 'react';
import { X, Truck, MapPin, Phone, User as UserIcon, Camera, CheckCircle, Loader2, Package, ChevronRight, Star, Clock } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { supabase } from '../lib/supabase';
import { useDaumPostcodePopup } from 'react-daum-postcode';

interface CollectionRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: any;
  profile: any;
}

interface MatchedAdvertiser {
  id: string;
  business_name: string;
  contact_phone: string;
  tier: string;
  description: string;
  service_areas: string[];
}

type Step = 'form' | 'matching' | 'matched' | 'success';

export default function CollectionRequestModal({ isOpen, onClose, session, profile }: CollectionRequestModalProps) {
  const [step, setStep] = useState<Step>('form');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [address, setAddress] = useState('');
  const [detailAddress, setDetailAddress] = useState('');
  const [details, setDetails] = useState('');
  const [quantity, setQuantity] = useState('');
  const [images, setImages] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [matchedAdvertiser, setMatchedAdvertiser] = useState<MatchedAdvertiser | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const openDaumPostcode = useDaumPostcodePopup('https://t1.daumcdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js');

  useEffect(() => {
    if (profile && isOpen) {
      setCustomerName(profile.full_name || session?.user?.user_metadata?.full_name || '');
      setCustomerPhone(profile.phone || '');
      const saved = profile.default_address || '';
      const splitIdx = saved.lastIndexOf('|');
      if (splitIdx !== -1) {
        setAddress(saved.slice(0, splitIdx));
        setDetailAddress(saved.slice(splitIdx + 1));
      } else {
        setAddress(saved);
      }
    }
  }, [profile, isOpen, session]);

  useEffect(() => {
    if (!isOpen) {
      setStep('form');
      setImages([]);
      setImagePreviews([]);
      setMatchedAdvertiser(null);
      setDetailAddress('');
    }
  }, [isOpen]);

  const handleAddressSearch = () => {
    openDaumPostcode({
      onComplete: (data: any) => {
        let fullAddress = data.address;
        let extraAddress = '';
        if (data.addressType === 'R') {
          if (data.bname !== '') extraAddress += data.bname;
          if (data.buildingName !== '') extraAddress += extraAddress !== '' ? `, ${data.buildingName}` : data.buildingName;
          fullAddress += extraAddress !== '' ? ` (${extraAddress})` : '';
        }
        setAddress(fullAddress);
      }
    });
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const newImages = [...images, ...files].slice(0, 3);
    setImages(newImages);
    setImagePreviews(newImages.map(f => URL.createObjectURL(f)));
  };

  const removeImage = (idx: number) => {
    const ni = images.filter((_, i) => i !== idx);
    setImages(ni);
    setImagePreviews(ni.map(f => URL.createObjectURL(f)));
  };

  const uploadImages = async (): Promise<string[]> => {
    if (images.length === 0) return [];
    const urls: string[] = [];
    for (const file of images) {
      const ext = file.name.split('.').pop();
      const fileName = `${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`;
      const { error } = await supabase.storage.from('collection_images').upload(fileName, file, { cacheControl: '3600', upsert: false });
      if (!error) {
        const { data } = supabase.storage.from('collection_images').getPublicUrl(fileName);
        urls.push(data.publicUrl);
      }
    }
    return urls;
  };

  const findMatchingAdvertiser = async (addr: string): Promise<MatchedAdvertiser | null> => {
    try {
      const parts = addr.split(' ');
      const city = parts[0] || '';
      const district = parts[1] || '';

      // GOLD → SILVER → FREE 순으로, 한도 초과 업체는 제외
      const findInArea = async (area: string) => {
        const { data } = await supabase
          .from('advertiser')
          .select('id, business_name, contact_phone, tier, description, service_areas, monthly_match_count')
          .eq('is_approved', true)
          .contains('service_areas', [area])
          .order('tier', { ascending: false })
          .limit(5); // 여러 개 가져와서 한도 체크

        if (!data) return null;

        // 한도 미초과 업체 필터링
        return data.find(adv => {
          const limit = adv.tier === 'FREE' ? 10 : 999999;
          return (adv.monthly_match_count || 0) < limit;
        }) || null;
      };

      return (await findInArea(district)) || (await findInArea(city)) || null;
    } catch { return null; }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session || !customerPhone || !address) return;

    setIsSubmitting(true);
    setStep('matching');

    try {
      const imageUrls = await uploadImages();
      const matched = await findMatchingAdvertiser(address);

      const fullAddress = detailAddress ? `${address} ${detailAddress}` : address;
      const { error } = await supabase.from('collection_requests').insert({
        user_id: session.user.id,
        advertiser_id: matched?.id || null,
        customer_name: customerName,
        customer_phone: customerPhone,
        address: fullAddress,
        details: `${quantity ? `[수량: ${quantity}] ` : ''}${details}`,
        images: imageUrls,
        status: matched ? 'MATCHED' : 'PENDING'
      });

      if (error) throw error;

      if (!profile?.phone && customerPhone) {
        await supabase.from('profiles').upsert({ id: session.user.id, phone: customerPhone });
      }

      if (matched) {
        await supabase.from('phone_click_log').insert({ advertiser_id: matched.id, user_id: session.user.id });
        setMatchedAdvertiser(matched);
        setStep('matched');
      } else {
        setStep('success');
      }
    } catch (err) {
      console.error(err);
      alert('오류가 발생했습니다. 잠시 후 다시 시도해 주세요.');
      setStep('form');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 z-[1100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.95, opacity: 0, y: 20 }}
          className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden max-h-[90vh] flex flex-col"
          onClick={e => e.stopPropagation()}
        >

          {step === 'form' && (
            <>
              <div className="p-5 border-b border-gray-100 flex justify-between items-center bg-gradient-to-r from-emerald-600 to-teal-600 text-white shrink-0">
                <div className="flex items-center gap-2">
                  <Truck className="w-5 h-5" />
                  <h2 className="text-base font-bold">무료 방문 수거 신청</h2>
                </div>
                <button onClick={onClose} className="text-white/70 hover:text-white"><X size={22} /></button>
              </div>
              <div className="overflow-y-auto flex-1">
                <form onSubmit={handleSubmit} className="p-5 space-y-4">
                  <div className="bg-emerald-50 p-3 rounded-2xl border border-emerald-100 flex items-start gap-2">
                    <Package size={15} className="text-emerald-600 shrink-0 mt-0.5" />
                    <p className="text-[12px] text-emerald-700 leading-relaxed">
                      헌 옷·신발·가방 등 <strong>20kg(라면박스 3~4개) 이상</strong> 무료 수거. 사진을 첨부하면 더 빠르게 매칭됩니다.
                    </p>
                  </div>

                  <div>
                    <label className="text-sm font-bold text-gray-700 mb-2 flex items-center gap-1.5">
                      <Camera size={14} className="text-gray-400" /> 수거 물품 사진 <span className="text-gray-400 font-normal text-xs">(최대 3장)</span>
                    </label>
                    <div className="flex gap-2 flex-wrap">
                      {imagePreviews.map((src, i) => (
                        <div key={i} className="relative w-20 h-20 rounded-xl overflow-hidden border border-gray-200">
                          <img src={src} alt="" className="w-full h-full object-cover" />
                          <button type="button" onClick={() => removeImage(i)} className="absolute top-1 right-1 bg-black/50 text-white rounded-full p-0.5"><X size={10} /></button>
                        </div>
                      ))}
                      {imagePreviews.length < 3 && (
                        <button type="button" onClick={() => fileInputRef.current?.click()} className="w-20 h-20 rounded-xl border-2 border-dashed border-gray-300 flex flex-col items-center justify-center text-gray-400 hover:border-emerald-400 hover:text-emerald-500 transition-colors">
                          <Camera size={18} /><span className="text-[10px] mt-1">사진 추가</span>
                        </button>
                      )}
                    </div>
                    <input ref={fileInputRef} type="file" accept="image/*" multiple className="hidden" onChange={handleImageSelect} />
                  </div>

                  <div>
                    <label className="text-sm font-bold text-gray-700 mb-2 block">예상 수거량</label>
                    <div className="grid grid-cols-4 gap-2">
                      {['1박스', '2~3박스', '4~5박스', '6박스+'].map(q => (
                        <button key={q} type="button" onClick={() => setQuantity(q)} className={`py-2 rounded-xl text-xs font-semibold border transition-all ${quantity === q ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-gray-50 text-gray-600 border-gray-200 hover:border-emerald-400'}`}>{q}</button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="text-sm font-bold text-gray-700 mb-1.5 flex items-center gap-1.5"><UserIcon size={14} className="text-gray-400" /> 이름</label>
                    <input type="text" value={customerName} onChange={e => setCustomerName(e.target.value)} placeholder="신청자 성함" className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-emerald-500 outline-none" />
                  </div>
                  <div>
                    <label className="text-sm font-bold text-gray-700 mb-1.5 flex items-center gap-1.5"><Phone size={14} className="text-gray-400" /> 연락처 <span className="text-red-400">*</span></label>
                    <input type="tel" value={customerPhone} onChange={e => setCustomerPhone(e.target.value)} placeholder="010-0000-0000" required className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-emerald-500 outline-none" />
                  </div>
                  <div>
                    <label className="text-sm font-bold text-gray-700 mb-1.5 flex items-center gap-1.5"><MapPin size={14} className="text-gray-400" /> 수거 주소 <span className="text-red-400">*</span></label>
                    <div className="flex gap-2 mb-2">
                      <input type="text" value={address} readOnly placeholder="주소 검색" className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none" />
                      <button type="button" onClick={handleAddressSearch} className="bg-gray-800 text-white px-3 py-2.5 rounded-xl text-xs font-bold hover:bg-gray-900 transition-colors whitespace-nowrap">검색</button>
                    </div>
                    <input type="text" value={detailAddress} onChange={e => setDetailAddress(e.target.value)} placeholder="상세주소 (동/호수, 건물명 등)" className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-emerald-500 outline-none" />
                  </div>
                  <div>
                    <label className="text-sm font-bold text-gray-700 mb-1.5 block">요청 사항 (선택)</label>
                    <textarea value={details} onChange={e => setDetails(e.target.value)} placeholder="문 앞 보관, 희망 날짜 등" rows={2} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-emerald-500 outline-none resize-none" />
                  </div>

                  <button type="submit" disabled={!customerPhone || !address} className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-300 disabled:text-gray-400 text-white font-bold py-3.5 rounded-xl transition-all shadow-md flex items-center justify-center gap-2">
                    <Truck size={18} /> 업체 매칭 신청하기 <ChevronRight size={16} />
                  </button>
                </form>
              </div>
            </>
          )}

          {step === 'matching' && (
            <div className="p-12 text-center flex flex-col items-center justify-center space-y-4 min-h-[300px]">
              <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center">
                <Loader2 className="text-emerald-500 w-8 h-8 animate-spin" />
              </div>
              <h2 className="text-lg font-bold text-gray-900">주변 수거 업체 찾는 중...</h2>
              <p className="text-sm text-gray-400">사진 업로드 및 업체 매칭 진행 중</p>
            </div>
          )}

          {step === 'matched' && matchedAdvertiser && (
            <div className="flex flex-col">
              <div className="p-5 bg-gradient-to-r from-emerald-600 to-teal-600 text-white flex justify-between items-center">
                <div className="flex items-center gap-2"><CheckCircle size={18} /><h2 className="text-base font-bold">매칭 완료!</h2></div>
                <button onClick={onClose} className="text-white/70 hover:text-white"><X size={22} /></button>
              </div>
              <div className="p-6 space-y-4">
                <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${matchedAdvertiser.tier === 'GOLD' ? 'bg-amber-100 text-amber-700' : matchedAdvertiser.tier === 'SILVER' ? 'bg-gray-100 text-gray-700' : 'bg-emerald-100 text-emerald-700'}`}>{matchedAdvertiser.tier}</span>
                        <span className="text-[11px] text-gray-400">인증 파트너</span>
                      </div>
                      <h3 className="text-lg font-bold text-gray-900">{matchedAdvertiser.business_name}</h3>
                      {matchedAdvertiser.description && <p className="text-xs text-gray-500 mt-1">{matchedAdvertiser.description}</p>}
                    </div>
                    <div className="flex gap-0.5">{[1,2,3,4,5].map(s => <Star key={s} size={12} className="text-amber-400 fill-amber-400" />)}</div>
                  </div>
                  <div className="mt-3 flex items-center gap-2 text-xs text-gray-500"><Clock size={12} /><span>평균 2시간 내 연락</span></div>
                </div>
                <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4">
                  <p className="text-xs text-blue-600 font-bold mb-1">신청이 완료되었습니다</p>
                  <p className="text-sm text-blue-800"><strong>{matchedAdvertiser.business_name}</strong>에서 <strong>{customerPhone}</strong>으로 빠른 시간 내 연락드릴 예정입니다.</p>
                </div>
                {matchedAdvertiser.contact_phone && (
                  <a href={`tel:${matchedAdvertiser.contact_phone}`} className="w-full bg-gray-900 text-white font-bold py-3.5 rounded-xl flex items-center justify-center gap-2 hover:bg-gray-800 transition-colors">
                    <Phone size={16} /> {matchedAdvertiser.contact_phone} 직접 전화
                  </a>
                )}
                <button onClick={onClose} className="w-full py-3 text-sm text-gray-400 hover:text-gray-600 font-medium">닫기</button>
              </div>
            </div>
          )}

          {step === 'success' && (
            <div className="p-12 text-center flex flex-col items-center justify-center space-y-4 min-h-[300px]">
              <div className="w-16 h-16 bg-green-50 rounded-full flex items-center justify-center"><CheckCircle className="text-green-500 w-10 h-10" /></div>
              <h2 className="text-xl font-bold text-gray-900">신청 완료</h2>
              <p className="text-sm text-gray-500 max-w-[240px] leading-relaxed">수거 신청이 접수되었습니다. 담당자 확인 후 <strong>{customerPhone}</strong>으로 연락드립니다.</p>
              <div className="w-full bg-amber-50 border border-amber-100 rounded-2xl p-4 text-left">
                <p className="text-xs text-amber-700 font-bold mb-1">알림</p>
                <p className="text-xs text-amber-600">현재 해당 지역 파트너 업체가 없어 직접 배정됩니다. 1~2 영업일 내 연락드릴게요.</p>
              </div>
              <button onClick={onClose} className="mt-2 px-8 py-3 bg-gray-900 text-white rounded-xl font-bold text-sm hover:bg-gray-800 transition-colors">확인</button>
            </div>
          )}

        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
