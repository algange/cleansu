import React, { useState, useEffect } from 'react';
import { X, MapPin, Home, Save, User as UserIcon, Loader2, Leaf } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { supabase } from '../lib/supabase';
import { useDaumPostcodePopup } from 'react-daum-postcode';
import EcoProfileCard from './EcoProfileCard';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: any;
  profile: any;
  onProfileUpdate: () => void;
}

export default function ProfileModal({ isOpen, onClose, session, profile, onProfileUpdate }: ProfileModalProps) {
  const [activeTab, setActiveTab] = useState<'profile' | 'eco'>('profile');
  const [interestedRegion, setInterestedRegion] = useState('');
  const [defaultAddress, setDefaultAddress] = useState('');
  const [detailAddress, setDetailAddress] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  
  const openDaumPostcode = useDaumPostcodePopup('https://t1.daumcdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js');

  useEffect(() => {
    if (profile) {
      setInterestedRegion(profile.interested_region || '');
      const saved = profile.default_address || '';
      const splitIdx = saved.lastIndexOf('|');
      if (splitIdx !== -1) {
        setDefaultAddress(saved.slice(0, splitIdx));
        setDetailAddress(saved.slice(splitIdx + 1));
      } else {
        setDefaultAddress(saved);
        setDetailAddress('');
      }
    }
  }, [profile, isOpen]);

  const handleAddressSearch = () => {
    openDaumPostcode({
      onComplete: (data) => {
        let fullAddress = data.address;
        let extraAddress = '';
        if (data.addressType === 'R') {
          if (data.bname !== '') extraAddress += data.bname;
          if (data.buildingName !== '') extraAddress += extraAddress !== '' ? `, ${data.buildingName}` : data.buildingName;
          fullAddress += extraAddress !== '' ? ` (${extraAddress})` : '';
        }
        setDefaultAddress(fullAddress);
        
        // 동네 정보를 관심 지역으로 자동 제안
        if (data.bname && !interestedRegion) {
          setInterestedRegion(data.bname);
        }
      }
    });
  };

  const handleSave = async () => {
    if (!session) return;
    setIsSaving(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .upsert({
          id: session.user.id,
          interested_region: interestedRegion,
          default_address: detailAddress ? `${defaultAddress}|${detailAddress}` : defaultAddress,
          updated_at: new Date().toISOString()
        });
      
      if (error) throw error;
      onProfileUpdate();
      alert('프로필 정보가 저장되었습니다.');
      onClose();
    } catch (err) {
      console.error('Error saving profile:', err);
      alert('저장 중 오류가 발생했습니다.');
    } finally {
      setIsSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.95, opacity: 0, y: 20 }}
          className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden max-h-[90vh] flex flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50 shrink-0">
            <div className="flex gap-1 bg-gray-100 p-1 rounded-xl">
              <button onClick={() => setActiveTab('profile')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${activeTab === 'profile' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'}`}>
                <UserIcon size={13} /> 프로필
              </button>
              <button onClick={() => setActiveTab('eco')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${activeTab === 'eco' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'}`}>
                <Leaf size={13} /> 에코 활동
              </button>
            </div>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600 p-1">
              <X size={20} />
            </button>
          </div>

          <div className="overflow-y-auto flex-1">
            {activeTab === 'eco' ? (
              <div className="p-5">
                <EcoProfileCard userId={session.user.id} userName={session.user.user_metadata?.full_name || '사용자'} />
              </div>
            ) : (
              <div className="p-6 space-y-6">
                <div className="flex items-center gap-4 mb-2">
                  <img
                    src={session.user.user_metadata.avatar_url || 'https://via.placeholder.com/150'}
                    alt="Avatar"
                    className="w-16 h-16 rounded-2xl object-cover border-2 border-white shadow-md"
                  />
                  <div>
                    <p className="font-bold text-gray-900 text-lg">{session.user.user_metadata.full_name || '사용자'}</p>
                    <p className="text-sm text-gray-500">{session.user.email}</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="flex items-center gap-2 text-sm font-bold text-gray-700 mb-2">
                      <MapPin size={16} className="text-blue-500" />
                      관심 지역 (우리 동네)
                    </label>
                    <input
                      type="text"
                      value={interestedRegion}
                      onChange={(e) => setInterestedRegion(e.target.value)}
                      placeholder="예: 역삼동, 한남동"
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                    <p className="text-[11px] text-gray-400 mt-1.5 ml-1">관심 지역 설정 시 해당 지역의 수거함 정보를 먼저 보여드려요.</p>
                  </div>

                  <div>
                    <label className="flex items-center gap-2 text-sm font-bold text-gray-700 mb-2">
                      <Home size={16} className="text-blue-500" />
                      기본 수거 주소
                    </label>
                    <div className="flex gap-2 mb-2">
                      <input
                        type="text"
                        value={defaultAddress}
                        readOnly
                        placeholder="방문 수거 시 사용할 기본 주소"
                        className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm outline-none"
                      />
                      <button
                        onClick={handleAddressSearch}
                        className="bg-gray-800 text-white px-4 py-3 rounded-xl text-sm font-bold hover:bg-gray-900 transition-colors whitespace-nowrap"
                      >
                        검색
                      </button>
                    </div>
                    <input
                      type="text"
                      value={detailAddress}
                      onChange={e => setDetailAddress(e.target.value)}
                      placeholder="상세주소 (동/호수, 건물명 등)"
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                    <p className="text-[11px] text-gray-400 mt-1.5 ml-1">주소를 등록하면 방문 수거 신청 시 자동 입력됩니다.</p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {activeTab === 'profile' && (
            <div className="p-6 bg-gray-50 border-t border-gray-100 shrink-0">
              <button
                onClick={handleSave}
                disabled={isSaving}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-bold py-3.5 rounded-xl transition-all shadow-md flex items-center justify-center gap-2"
              >
                {isSaving ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />}
                설정 저장하기
              </button>
            </div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
