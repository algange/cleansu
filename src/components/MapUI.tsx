"use client";

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MapPin, Navigation, X, AlertCircle, LogIn, Bookmark, AlertTriangle, LogOut, ChevronDown, Menu, PlusCircle, Camera, User, Settings, Truck } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { Map, MapMarker, MarkerClusterer, useKakaoLoader } from 'react-kakao-maps-sdk';
import { useDaumPostcodePopup } from 'react-daum-postcode';
import { ClothingBin, Profile } from '../types';

import AiScannerModal from './AiScannerModal';
import AdBanner from './AdBanner';
import ProfileModal from './ProfileModal';
import CollectionRequestModal from './CollectionRequestModal';
import MapHeader from './MapHeader';
import EcoPointToast from './EcoPointToast';
import { awardPoints, checkAndAwardFirstLogin, checkStreakBonus } from '../lib/ecoPoints';

// 상태별 마커 SVG (data URI)
const STATUS_CONFIG = {
  NORMAL:  { color: '#16a34a', label: '수거 가능',  emoji: '🟢' },
  FULL:    { color: '#f59e0b', label: '가득 참',    emoji: '🟡' },
  REMOVED: { color: '#ef4444', label: '철거/파손',  emoji: '🔴' },
} as const;

function markerImage(status: string) {
  const color = STATUS_CONFIG[status as keyof typeof STATUS_CONFIG]?.color ?? STATUS_CONFIG.NORMAL.color;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="36" viewBox="0 0 28 36">
    <path d="M14 0C6.268 0 0 6.268 0 14c0 9.333 14 22 14 22S28 23.333 28 14C28 6.268 21.732 0 14 0z" fill="${color}"/>
    <circle cx="14" cy="14" r="7" fill="white" opacity="0.9"/>
  </svg>`;
  return {
    src: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`,
    size: { width: 28, height: 36 },
    options: { offset: { x: 14, y: 36 } },
  };
}

function MapUI({ kakaoApiKey }: { kakaoApiKey: string }) {
  const [showAiScanner, setShowAiScanner] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showCollectionRequestModal, setShowCollectionRequestModal] = useState(false);
  const [map, setMap] = useState<any>(null);
  const [center, setCenter] = useState({ lat: 37.5665, lng: 126.9780 });
  const [currentLocation, setCurrentLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [selectedBin, setSelectedBin] = useState<ClothingBin | null>(null);
  const [bins, setBins] = useState<ClothingBin[]>([]);
  const [isLoadingLocation, setIsLoadingLocation] = useState(false);
  const [session, setSession] = useState<any>(null);
  const [showLoginPrompt, setShowLoginPrompt] = useState(false);
  const [loading, error] = useKakaoLoader({
    appkey: kakaoApiKey,
    libraries: ['services', 'clusterer'],
  });

  const openDaumPostcode = useDaumPostcodePopup('https://t1.daumcdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js');

  const handleRegisterAddressSearch = () => {
    const width = 500;
    const height = 600;
    const left = Math.ceil((window.innerWidth - width) / 2);
    const top = Math.ceil((window.innerHeight - height) / 2);

    openDaumPostcode({
      left,
      top,
      width,
      height,
      onComplete: (data) => {
        let fullAddress = data.address;
        let extraAddress = '';
        if (data.addressType === 'R') {
          if (data.bname !== '') extraAddress += data.bname;
          if (data.buildingName !== '') extraAddress += extraAddress !== '' ? `, ${data.buildingName}` : data.buildingName;
          fullAddress += extraAddress !== '' ? ` (${extraAddress})` : '';
        }
        setRegisterAddress(fullAddress);
      }
    });
  };

  const handleReservationAddressSearch = () => {
    const width = 500;
    const height = 600;
    const left = Math.ceil((window.innerWidth - width) / 2);
    const top = Math.ceil((window.innerHeight - height) / 2);

    openDaumPostcode({
      left,
      top,
      width,
      height,
      onComplete: (data: any) => {
        let fullAddress = data.address;
        let extraAddress = '';
        if (data.addressType === 'R') {
          if (data.bname !== '') extraAddress += data.bname;
          if (data.buildingName !== '') extraAddress += extraAddress !== '' ? `, ${data.buildingName}` : data.buildingName;
          fullAddress += extraAddress !== '' ? ` (${extraAddress})` : '';
        }
        const resAddressEl = document.getElementById('res_address') as HTMLInputElement;
        if (resAddressEl) {
          resAddressEl.value = fullAddress;
        }
      }
    });
  };
  
  // 등록 모드 상태 관리
  const [isRegisteringMode, setIsRegisteringMode] = useState(false);
  const [showRegisterForm, setShowRegisterForm] = useState(false);
  const [registerAddress, setRegisterAddress] = useState('');
  const [registerDetailAddress, setRegisterDetailAddress] = useState('');
  const [registerType, setRegisterType] = useState('의류수거함');
  const [registerCenter, setRegisterCenter] = useState<{lat: number, lng: number} | null>(null);
  const [registerErrorMsg, setRegisterErrorMsg] = useState('');

  // 이용가이드 모달 상태 관리
  const [showGuideModal, setShowGuideModal] = useState(false);
  
  // 예약조회 모달 상태 관리

  const [favorites, setFavorites] = useState<Set<string | number>>(new Set());
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);

  const [loadingSession, setLoadingSession] = useState(true);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [advertiser, setAdvertiser] = useState<{ id: string; business_name: string; tier: string } | null>(null);
  const [ecoToast, setEcoToast] = useState<{ points: number; label: string } | null>(null);

  const navigate = useNavigate();

  const confirmRegisterLocation = () => {
    if (!map || !window.kakao || !window.kakao.maps) return;
    const centerLatLng = map.getCenter();
    const lat = centerLatLng.getLat();
    const lng = centerLatLng.getLng();
    setRegisterCenter({ lat, lng });

    // 좌표를 주소로 변환
    const geocoder = new window.kakao.maps.services.Geocoder();
    geocoder.coord2Address(lng, lat, (result: any, status: any) => {
      if (status === window.kakao.maps.services.Status.OK) {
        const address = result[0].road_address?.address_name || result[0].address?.address_name || '';
        setRegisterAddress(address);
      }
      setIsRegisteringMode(false);
      setShowRegisterForm(true);
    });
  };

  const submitRegisterForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegisterErrorMsg('');
    if (!session) {
      setShowLoginPrompt(true);
      return;
    }
    if (!registerCenter) return;
    
    if (!registerAddress) {
      setRegisterErrorMsg('위치를 지도에서 선택하거나 주소를 검색해주세요.');
      return;
    }

    try {
      const CITY_MAP: Record<string, string> = {
        '서울특별시': '서울', '경기도': '경기', '부산광역시': '부산',
        '인천광역시': '인천', '대구광역시': '대구', '대전광역시': '대전',
        '광주광역시': '광주', '울산광역시': '울산', '강원특별자치도': '강원',
        '경상남도': '경남', '경상북도': '경북', '전라남도': '전남',
        '전북특별자치도': '전북', '충청남도': '충남', '충청북도': '충북',
        '제주특별자치도': '제주',
      };
      const parts = registerAddress.split(' ');
      const cityFull = parts[0] || '알수없음';
      const city = CITY_MAP[cityFull] || cityFull;
      let district = parts[1] || '알수없음';
      if (parts[2] && /[구시군]$/.test(parts[2])) {
        district = `${parts[1]} ${parts[2]}`;
      }

      const fullAddressString = registerDetailAddress
        ? `${registerAddress} ${registerDetailAddress}`
        : registerAddress;

      const { error } = await supabase.from('clothing_bin').insert({
        address:     fullAddressString,
        city,
        district,
        neighborhood: null,
        lat:         registerCenter.lat,
        lng:         registerCenter.lng,
        org:         `${registerType} (제보)`,
        status:      'NORMAL',
        is_approved: false,
        reported_by: session.user.id,
      });
      if (error) {
        console.error(error);
        setRegisterErrorMsg('등록 중 오류가 발생했습니다.');
      } else {
        setRegisterErrorMsg('');
        setShowRegisterForm(false);
        fetchNearbyBins(registerCenter.lat, registerCenter.lng);
        if (session) {
          awardPoints(session.user.id, 'bin_report', { district, city }).then(r => {
            setEcoToast({ points: r.points, label: '수거함 제보' });
          });
        }
      }
    } catch(err: any) {
      console.error(err);
      setRegisterErrorMsg('오류가 발생했습니다: ' + err.message);
    }
  };

  const loadFavorites = async (userId: string) => {
    try {
      const { data, error } = await (supabase as any).from('user_favorites').select('bin_id').eq('user_id', userId);
      if (!error && data) {
        setFavorites(new Set(data.map((fav: any) => window.isNaN(Number(fav.bin_id)) ? fav.bin_id : Number(fav.bin_id))));
      } else {
        // Fallback to local storage if table doesn't exist
        const localFavs = localStorage.getItem(`favs_${userId}`);
        if(localFavs) setFavorites(new Set(JSON.parse(localFavs)));
      }
    } catch(e) {
      console.error("Failed to load favorites", e);
    }
  };

  const toggleFavorite = async (binId: string | number) => {
    if (!session) {
      setShowLoginPrompt(true);
      return;
    }
    const binIdStr = String(binId);
    let newFavs: Set<string | number>;
    if (favorites.has(binId)) {
      newFavs = new Set(favorites);
      newFavs.delete(binId);
      setFavorites(newFavs);
      const { error } = await (supabase as any).from('user_favorites').delete().eq('user_id', session.user.id).eq('bin_id', binIdStr);
      if(error) localStorage.setItem(`favs_${session.user.id}`, JSON.stringify(Array.from(newFavs)));
    } else {
      newFavs = new Set<string | number>(favorites).add(binId);
      setFavorites(newFavs);
      const { error } = await (supabase as any).from('user_favorites').insert({ user_id: session.user.id, bin_id: binIdStr });
      if(error) localStorage.setItem(`favs_${session.user.id}`, JSON.stringify(Array.from(newFavs)));
    }
  };

  // 로그인 상태 확인
  useEffect(() => {
    // OAuth 팝업 콜백 처리
    if (window.opener && window.location.hash.includes('access_token')) {
       window.opener.postMessage({ type: 'OAUTH_AUTH_SUCCESS', hash: window.location.hash }, '*');
       window.close();
       return;
    }

    supabase.auth.getSession().then(({ data, error }) => {
      if (!error && data.session) {
        setSession(data.session);
        loadFavorites(data.session.user.id);
        fetchProfile(data.session.user.id);
        fetchAdvertiser(data.session.user.email || '');
      }
    }).finally(() => {
      setLoadingSession(false);
    });

    const { data: authListener } = supabase.auth.onAuthStateChange((_, session) => {
      setSession(session);
      if (session) {
        loadFavorites(session.user.id);
        fetchProfile(session.user.id);
        fetchAdvertiser(session.user.email || '');
        setShowLoginPrompt(false);
        checkAndAwardFirstLogin(session.user.id);
        checkStreakBonus(session.user.id);
      }
      else {
        setFavorites(new Set());
        setProfile(null);
        setAdvertiser(null);
      }
      setLoadingSession(false);
    });

    const handleMessage = async (event: MessageEvent) => {
      if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
        const hash = event.data.hash;
        if (hash) {
          const params = new URLSearchParams(hash.substring(1));
          const access_token = params.get('access_token');
          const refresh_token = params.get('refresh_token');
          if (access_token && refresh_token) {
            await supabase.auth.setSession({ access_token, refresh_token });
          }
        }
        setShowLoginPrompt(false);
      }
    };
    window.addEventListener('message', handleMessage);

    return () => {
      authListener.subscription.unsubscribe();
      window.removeEventListener('message', handleMessage);
    };
  }, []);

  const fetchProfile = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (!error && data) {
        setProfile(data);
      }
    } catch (err) {
      console.error('Profile fetch error:', err);
    }
  };

  const fetchAdvertiser = async (email: string) => {
    if (!email) return;
    try {
      const { data } = await supabase
        .from('advertiser')
        .select('id, business_name, tier')
        .eq('owner_email', email)
        .maybeSingle();
      setAdvertiser(data || null);
      if (data) navigate('/partner/dashboard');
    } catch {
      setAdvertiser(null);
    }
  };

  const signInWithKakao = async () => {
    try {
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'kakao',
        options: {
          scopes: 'profile_nickname,profile_image',
          redirectTo: window.location.origin,
          skipBrowserRedirect: true
        }
      });
      if (data?.url) {
        const authWindow = window.open(data.url, 'oauth_popup', 'width=600,height=700');
        if (!authWindow) alert('팝업 차단이 설정되어 있습니다.');
      }
      if (error) throw error;
    } catch (e) { console.error("Kakao login error", e); }
  };

  const signInWithNaver = async () => {
    try {
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'naver' as any,
        options: {
          redirectTo: window.location.origin,
          skipBrowserRedirect: true
        }
      });
      if (data?.url) {
        const authWindow = window.open(data.url, 'oauth_popup', 'width=600,height=700');
        if (!authWindow) alert('팝업 차단이 설정되어 있습니다.');
      }
      if (error) throw error;
    } catch (e) { console.error("Naver login error", e); }
  };
  useEffect(() => {
    if (map && window.kakao && window.kakao.maps) {
      findMyLocation();
    }
  }, [map]);

  // '내 주변 찾기': 현재 위치 가져오기
  const findMyLocation = () => {
    if (!map || !window.kakao || !window.kakao.maps) return;
    setIsLoadingLocation(true);
    
    const fallbackLat = 37.5665;
    const fallbackLng = 126.9780;

    const fallbackToDefault = () => {
      setCenter({ lat: fallbackLat, lng: fallbackLng });
      try {
        map.panTo(new window.kakao.maps.LatLng(fallbackLat, fallbackLng));
      } catch (e) {}
      fetchNearbyBins(fallbackLat, fallbackLng);
      setIsLoadingLocation(false);
    };

    try {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            const lat = position.coords.latitude;
            const lng = position.coords.longitude;
            
            setCurrentLocation({ lat, lng });
            setCenter({ lat, lng });
            try {
              map.panTo(new window.kakao.maps.LatLng(lat, lng));
            } catch (e) {}
            
            // 임시 데이터 렌더링
            fetchNearbyBins(lat, lng);
            setIsLoadingLocation(false);
          },
          (error) => {
            console.warn("Geolocation 에러 (권한 거부 또는 시간 초과):", error);
            fallbackToDefault();
          },
          { enableHighAccuracy: false, timeout: 5000, maximumAge: 60000 }
        );
      } else {
        fallbackToDefault();
      }
    } catch (e) {
      console.error("Geolocation 실행 중 에러 발생:", e);
      fallbackToDefault();
    }
  };

  // 반경 내 의류 수거함 불러오기 및 마커 렌더링
  const fetchNearbyBins = async (lat: number, lng: number) => {
    try {
      const latDelta = 0.2; // 반경 대략 20km (더 넓게)
      const lngDelta = 0.2;

      console.log(`Fetching bins around lat: ${lat}, lng: ${lng}`);

      let { data, error } = await supabase
        .from('clothing_bin')
        .select('*')
        .eq('is_approved', true)
        .gte('lat', lat - latDelta)
        .lte('lat', lat + latDelta)
        .gte('lng', lng - lngDelta)
        .lte('lng', lng + lngDelta)
        .order('id', { ascending: false })
        .limit(300);

      if (error) console.error("Supabase 데이터 조회 에러:", error.message);

      if (!data || data.length === 0) {
        const fallback = await supabase.from('clothing_bin').select('*').eq('is_approved', true).limit(100);
        data = fallback.data as any[];
      }

      if (data && data.length > 0) {
        setBins(data);
      } else {
        setBins([]);
      }
    } catch (error) {
      console.error("데이터 패치 에러:", error);
    }
  };

  const jumpToRecentData = async () => {
    try {
      const { data, error } = await supabase
        .from('clothing_bin')
        .select('*')
        .order('updated_at', { ascending: false })
        .limit(1);
        
      if (!error && data && data.length > 0) {
        const recent = data[0];
        if (recent.lat && recent.lng && map) {
           map.setCenter(new window.kakao.maps.LatLng(recent.lat, recent.lng));
           map.setLevel(4);
           fetchNearbyBins(recent.lat, recent.lng);
        }
      }
    } catch(e) {}
  };

  // 보호된 액션 처리
  const handleProtectedAction = (actionName: string) => {
    if (!session) {
      setShowLoginPrompt(true);
      return;
    }
    alert(`${actionName} 기능이 정상 처리되었습니다!`);
  };

  return (
    <div className="relative w-full h-[100dvh] flex flex-col bg-gray-100 overflow-hidden">
      <MapHeader
        session={session}
        profile={profile}
        loadingSession={loadingSession}
        isLoadingLocation={isLoadingLocation}
        showFavoritesOnly={showFavoritesOnly}
        onFindLocation={findMyLocation}
        onToggleFavorites={() => setShowFavoritesOnly(v => !v)}
        onOpenRegister={() => setIsRegisteringMode(true)}
        onOpenGuide={() => setShowGuideModal(true)}
        onOpenAiScanner={() => setShowAiScanner(true)}
        onOpenCollectionRequest={() => setShowCollectionRequestModal(true)}
        onOpenProfile={() => setShowProfileModal(true)}
        onShowLogin={() => setShowLoginPrompt(true)}
        onJumpRecent={jumpToRecentData}
        advertiser={advertiser}
        onSearchArea={(lat, lng) => {
          if (map) {
            map.setCenter(new window.kakao.maps.LatLng(lat, lng));
            map.setLevel(4);
          }
          fetchNearbyBins(lat, lng);
        }}
      />

      {/* 지도 영역 */}
      <div className="flex-1 w-full h-full relative z-0">
        
        {!kakaoApiKey || kakaoApiKey === 'YOUR_KAKAO_MAP_API_KEY' ? (
          <div className="absolute inset-0 flex items-center justify-center bg-gray-200 z-20 p-4 text-center">
             <div className="bg-white p-6 rounded-2xl shadow-xl border border-gray-300 max-w-sm pointer-events-auto">
               <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
               <h3 className="text-lg font-bold text-gray-900 mb-2 mt-1">지도를 불러올 수 없습니다</h3>
               <p className="text-gray-600 text-[13px] leading-relaxed text-left mt-3">
                 <strong>VITE_KAKAO_MAP_API_KEY</strong> 환경 변수가 설정되지 않았습니다.<br/>
                 카카오 디벨로퍼스에서 발급받은 JavaScript 키를 설정해주세요.
               </p>
               <a 
                 href="https://developers.kakao.com/console/app/1179783/config/platform" 
                 target="_blank" 
                 rel="noreferrer"
                 className="mt-4 inline-flex flex-1 items-center justify-center w-full px-4 py-3 bg-[#FEE500] hover:bg-[#FDD800] text-black font-bold rounded-xl transition-colors text-sm"
               >
                 카카오 개발자센터 이동하기
               </a>
             </div>
          </div>
        ) : error ? (
          <div className="absolute inset-0 flex items-center justify-center bg-gray-200 z-20 p-4 text-center overflow-auto">
            <div className="bg-white p-6 rounded-2xl shadow-xl border border-gray-300 max-w-sm pointer-events-auto">
              <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
              <h3 className="text-lg font-bold text-gray-900 mb-2 mt-1">카카오맵 스크립트 로드 실패</h3>
              <p className="text-gray-600 text-[13px] leading-relaxed text-left">
                지도를 불러오지 못했습니다. 아래 두 가지 원인 중 하나입니다:
              </p>
              <ul className="text-left text-xs text-red-600 mt-2 list-disc pl-4 space-y-1 font-medium bg-red-50 p-3 rounded-lg border border-red-100">
                <li>입력한 JavaScript 키가 올바르지 않음</li>
                <li>카카오 콘솔에 <strong>웹 도메인</strong>이 미등록 됨</li>
              </ul>
              
              <div className="text-left bg-gray-50 p-3 mt-4 rounded-lg text-xs text-gray-600 space-y-2 border border-gray-100 max-h-48 overflow-y-auto">
                <p className="font-bold text-gray-800">[카카오 콘솔에 등록해야 할 도메인]</p>
                <div className="bg-white p-1.5 rounded border border-gray-200">
                  <p className="break-all font-mono text-blue-600 select-all text-[11px]">https://ais-dev-agmqmljrvxgcm4idkp5qpr-723285481362.asia-east1.run.app</p>
                </div>
                {typeof window !== 'undefined' && (
                  <div className="bg-white p-1.5 rounded border border-gray-200">
                    <p className="break-all font-mono text-blue-600 select-all text-[11px]">{window.location.origin}</p>
                  </div>
                )}
                <p className="pt-2"><strong>앱 &gt; 제품 링크 관리 &gt; 웹 도메인</strong>에 위 URL들을 등록하세요.</p>
              </div>
              <div className="mt-5">
                <a 
                  href="https://developers.kakao.com/console/app" 
                  target="_blank" 
                  rel="noreferrer"
                  className="inline-flex items-center justify-center w-full px-4 py-3 bg-[#FEE500] hover:bg-[#FDD800] text-black font-bold rounded-xl transition-colors text-sm"
                >
                  카카오 콘솔 이동
                </a>
              </div>
            </div>
          </div>
        ) : loading ? (
          <div className="absolute inset-0 flex items-center justify-center bg-gray-100 z-20">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
          </div>
        ) : (
          <div className="absolute inset-0 w-full h-full">
            <Map
              center={center}
              style={{ width: "100%", height: "100%" }}
              level={4} // 확대 레벨
              onCreate={setMap}
              onDragEnd={(map) => {
                const center = map.getCenter();
                fetchNearbyBins(center.getLat(), center.getLng());
              }}
              onZoomChanged={(map) => {
                const center = map.getCenter();
                fetchNearbyBins(center.getLat(), center.getLng());
              }}
            >
                {currentLocation && (
                  <MapMarker
                    position={currentLocation}
                  image={{
                    src: 'https://t1.daumcdn.net/localimg/localimages/07/mapapidoc/markerStar.png',
                    size: { width: 24, height: 35 }
                  }}
                  title="내 위치"
                />
              )}
              <MarkerClusterer
                averageCenter={true} // 클러스터에 포함된 마커들의 평균 위치를 클러스터 마커 위치로 설정
                minLevel={5} // 클러스터 할 최소 지도 레벨
              >
                {(showFavoritesOnly ? bins.filter(b => favorites.has(b.id)) : bins).map((bin) => (
                  <MapMarker
                    key={bin.id}
                    position={{ lat: Number(bin.lat) || 0, lng: Number(bin.lng) || 0 }}
                    title={bin.address}
                    image={markerImage(bin.status)}
                    onClick={(marker) => {
                      setSelectedBin(bin);
                      map.panTo(marker.getPosition());
                    }}
                  />
                ))}
              </MarkerClusterer>
            </Map>
            
            {/* 등록 모드 오버레이 (십자선과 버튼) */}
            {isRegisteringMode && (
              <>
                <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-gray-900/80 text-white px-5 py-2.5 rounded-full shadow-lg z-20 whitespace-nowrap text-[14px] font-medium backdrop-blur-sm">
                  지도를 움직여 수거함 위치를 맞추세요
                </div>
                {/* 십자선 */}
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none z-20">
                   <div className="w-10 h-10 border-2 border-green-500 rounded-full flex items-center justify-center relative">
                     <span className="w-1.5 h-1.5 bg-green-500 rounded-full absolute" />
                     <div className="absolute w-[1px] h-3 bg-green-500 top-0 -mt-1" />
                     <div className="absolute w-[1px] h-3 bg-green-500 bottom-0 -mb-1" />
                     <div className="absolute h-[1px] w-3 bg-green-500 left-0 -ml-1" />
                     <div className="absolute h-[1px] w-3 bg-green-500 right-0 -mr-1" />
                   </div>
                </div>
                {/* 하단 버튼 */}
                <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20 w-full max-w-[300px] px-4">
                   <button 
                     onClick={confirmRegisterLocation}
                     className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3.5 rounded-2xl shadow-xl transition-all"
                   >
                     여기에 수거함 등록
                   </button>
                   <button 
                     onClick={() => setIsRegisteringMode(false)}
                     className="w-full mt-2 bg-white/90 text-gray-700 font-semibold py-2.5 rounded-xl shadow-sm border border-gray-200"
                   >
                     취소
                   </button>
                </div>
              </>
            )}
            
            {/* 수거함 등록 폼 모달 */}
            <AnimatePresence>
              {showRegisterForm && (
                <>
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 bg-black/50 z-[60]"
                    onClick={() => setShowRegisterForm(false)}
                  />
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: 20 }}
                    className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white rounded-3xl shadow-2xl z-[70] w-[90%] max-w-[340px] p-6"
                  >
                    <button onClick={() => setShowRegisterForm(false)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600">
                      <X size={20} />
                    </button>
                    <h3 className="text-xl font-bold text-gray-900 mb-5">수거함 정보 입력</h3>
                    
                    <form onSubmit={submitRegisterForm} className="space-y-4">

                      {/* 수거함 종류 선택 */}
                      <div>
                        <label className="block text-sm font-bold text-gray-700 mb-2">수거함 종류</label>
                        <div className="grid grid-cols-2 gap-2">
                          {[
                            { value: '의류수거함',      emoji: '🧥', label: '의류수거함' },
                            { value: '재활용 분리수거함', emoji: '♻️', label: '재활용 분리수거함' },
                            { value: '폐형광등 수거함',  emoji: '💡', label: '폐형광등' },
                            { value: '폐건전지 수거함',  emoji: '🔋', label: '폐건전지' },
                            { value: '의약품 수거함',    emoji: '💊', label: '의약품' },
                            { value: '일반 쓰레기통',    emoji: '🗑️', label: '일반쓰레기통' },
                          ].map(({ value, emoji, label }) => (
                            <button
                              key={value}
                              type="button"
                              onClick={() => setRegisterType(value)}
                              className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border-2 text-sm font-semibold transition-all text-left ${
                                registerType === value
                                  ? 'border-green-500 bg-green-50 text-green-800'
                                  : 'border-gray-200 bg-gray-50 text-gray-600 hover:border-gray-300'
                              }`}
                            >
                              <span className="text-lg shrink-0">{emoji}</span>
                              <span className="truncate text-xs">{label}</span>
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* 주소 */}
                      <div>
                        <label className="block text-sm font-bold text-gray-700 mb-1.5">주소</label>
                        <div className="flex gap-2 mb-2">
                          <input
                            type="text"
                            value={registerAddress}
                            readOnly
                            placeholder="지도 핀 위치로 자동 설정됩니다"
                            className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none text-gray-700"
                          />
                          <button
                            type="button"
                            onClick={handleRegisterAddressSearch}
                            className="shrink-0 bg-gray-800 text-white px-3 py-2.5 rounded-xl text-xs font-bold hover:bg-gray-900 transition-colors"
                          >
                            검색
                          </button>
                        </div>
                        <input
                          type="text"
                          value={registerDetailAddress}
                          onChange={(e) => setRegisterDetailAddress(e.target.value)}
                          className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-green-500"
                          placeholder="상세 위치 (예: 아파트 입구, 편의점 옆)"
                        />
                      </div>

                      {registerErrorMsg && (
                        <p className="text-sm text-red-500 font-medium">{registerErrorMsg}</p>
                      )}

                      <div className="bg-blue-50 p-3 rounded-xl border border-blue-100 flex items-start gap-2">
                        <AlertCircle className="text-blue-500 w-4 h-4 shrink-0 mt-0.5" />
                        <p className="text-xs text-blue-700 leading-relaxed">
                          제보 즉시 지도에 반영되며 에코 포인트 +10P 가 적립됩니다.
                        </p>
                      </div>

                      <button
                        type="submit"
                        disabled={!registerAddress}
                        className="w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-300 disabled:text-gray-400 text-white font-bold py-3.5 rounded-xl shadow-md transition-all"
                      >
                        제보 등록하기
                      </button>
                    </form>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* 바텀 시트 (마커 클릭 시) */}
      <AnimatePresence>
        {selectedBin && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => window.innerWidth < 768 && setSelectedBin(null)}
              className="absolute inset-0 bg-black/20 md:bg-transparent z-20 md:pointer-events-none"
            />
            
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="absolute bottom-0 md:bottom-auto md:top-6 left-0 md:left-6 right-0 md:right-auto md:w-[400px] w-full bg-white rounded-t-3xl md:rounded-2xl shadow-2xl z-30 pb-safe md:pb-2 border-t md:border border-gray-100"
            >
              <div className="flex justify-center pt-3 pb-1 w-full cursor-pointer md:hidden" onClick={() => setSelectedBin(null)}>
                <div className="w-12 h-1.5 bg-gray-300 rounded-full" />
              </div>
              
              <div className="px-5 py-3 md:pt-4">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <h3 className="text-lg font-bold text-gray-900 leading-tight">
                      {selectedBin.org && selectedBin.org.includes('(제보)') 
                        ? selectedBin.org.replace(' (제보)', '') 
                        : '의류 수거함'}
                    </h3>
                    <p className="text-gray-500 text-xs leading-relaxed max-w-[280px] mt-0.5">{selectedBin.address}</p>
                  </div>
                  <button 
                    onClick={() => setSelectedBin(null)}
                    className="p-1.5 bg-gray-50 rounded-full hover:bg-gray-100 transition-colors"
                  >
                    <X size={18} className="text-gray-500" />
                  </button>
                </div>
                
                <div className="flex gap-2 mb-4">
                  <span className="px-2 py-0.5 text-xs font-semibold rounded flex items-center gap-1"
                    style={{ background: `${STATUS_CONFIG[selectedBin.status as keyof typeof STATUS_CONFIG]?.color ?? '#16a34a'}18`, color: STATUS_CONFIG[selectedBin.status as keyof typeof STATUS_CONFIG]?.color ?? '#16a34a' }}>
                    <span className="w-1.5 h-1.5 rounded-full" style={{ background: STATUS_CONFIG[selectedBin.status as keyof typeof STATUS_CONFIG]?.color ?? '#16a34a' }} />
                    {STATUS_CONFIG[selectedBin.status as keyof typeof STATUS_CONFIG]?.label ?? '수거 가능'}
                  </span>
                  {selectedBin.org && (
                    <span className="px-2 py-0.5 bg-gray-100 text-gray-600 text-[11px] font-medium rounded">
                      {selectedBin.org.includes('(제보)') ? '사용자 등록' : `${selectedBin.org} 관리`}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 mb-4">
                  <button 
                    onClick={() => {
                      if (!session) {
                        setShowLoginPrompt(true);
                        return;
                      }
                      setShowCollectionRequestModal(true);
                    }}
                    className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-bold py-3.5 rounded-xl transition-all shadow-md text-[14px]"
                  >
                    <Truck size={18} /> 방문 수거
                  </button>
                  <button 
                    onClick={() => toggleFavorite(selectedBin.id)}
                    className={`flex items-center justify-center gap-2 font-bold py-3.5 rounded-xl transition-all border ${
                      favorites.has(selectedBin.id) 
                        ? 'bg-yellow-50 border-yellow-200 text-yellow-700' 
                        : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'
                    } text-[14px]`}
                  >
                    <Bookmark size={18} className={favorites.has(selectedBin.id) ? 'fill-yellow-500' : ''} />
                    {favorites.has(selectedBin.id) ? '단골 해제' : '단골 등록'}
                  </button>
                </div>
                
                {/* 상태 신고 */}
                <div className="mb-3">
                  <p className="text-[11px] text-gray-400 mb-2 font-medium">현재 상태 신고</p>
                  <div className="flex gap-2">
                    {(Object.entries(STATUS_CONFIG) as [string, typeof STATUS_CONFIG[keyof typeof STATUS_CONFIG]][]).map(([key, cfg]) => (
                      <button
                        key={key}
                        onClick={async () => {
                          if (selectedBin.status === key) return;
                          await supabase.from('clothing_bin').update({ status: key, updated_at: new Date().toISOString() }).eq('id', selectedBin.id);
                          setSelectedBin({ ...selectedBin, status: key } as any);
                          setBins(prev => prev.map(b => b.id === selectedBin.id ? { ...b, status: key } : b));
                          if (session) {
                            awardPoints(session.user.id, 'status_update').then(r => {
                              setEcoToast({ points: r.points, label: '상태 업데이트' });
                            });
                          }
                        }}
                        className={`flex-1 flex items-center justify-center gap-1 py-2 rounded-xl text-[11px] font-bold border transition-all ${
                          selectedBin.status === key
                            ? 'text-white border-transparent'
                            : 'bg-gray-50 border-gray-200 text-gray-600 hover:border-gray-300'
                        }`}
                        style={selectedBin.status === key ? { background: cfg.color, borderColor: cfg.color } : {}}
                      >
                        {cfg.emoji} {cfg.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 길찾기 버튼 */}
                <button
                  onClick={() => {
                    const name = selectedBin.org && selectedBin.org.includes('(제보)')
                        ? '의류수거함'
                        : (selectedBin.org || '의류수거함');
                    const url = `https://map.kakao.com/link/to/${encodeURIComponent(name)},${selectedBin.lat},${selectedBin.lng}`;
                    window.open(url, '_blank');
                  }}
                  className="w-full bg-gray-900 text-white font-bold py-2.5 mt-1 rounded-xl flex items-center justify-center gap-2 shadow-md hover:bg-gray-800 transition-colors text-sm"
                >
                  <Navigation size={16} />
                  길찾기
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* 지연된 회원가입 모달 (Login Wall 방지) */}
      <AnimatePresence>
        {showLoginPrompt && (
           <>
           <motion.div
             initial={{ opacity: 0 }}
             animate={{ opacity: 1 }}
             exit={{ opacity: 0 }}
             className="absolute inset-0 bg-black/40 z-[60]"
             onClick={() => setShowLoginPrompt(false)}
           />
           <motion.div
             initial={{ opacity: 0, scale: 0.95, y: 20 }}
             animate={{ opacity: 1, scale: 1, y: 0 }}
             exit={{ opacity: 0, scale: 0.95, y: 20 }}
             className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white rounded-3xl shadow-2xl z-[70] w-full max-w-[320px] p-6"
           >
             <button onClick={() => setShowLoginPrompt(false)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600">
               <X size={20} />
             </button>
             <div className="text-center mb-6 mt-2">
               <div className="w-14 h-14 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-blue-100">
                 <Bookmark size={26} className="text-blue-600" />
               </div>
               <h3 className="text-xl font-bold text-gray-900 mb-2">로그인이 필요해요!</h3>
               <p className="text-sm text-gray-500 px-2 leading-relaxed">
                 자주 가는 단골 수거함 저장과<br/>탄소 저감 포인트 적립은<br/>로그인 후 이용할 수 있어요.
               </p>
               <a href="/partner" className="mt-3 w-full flex items-center gap-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 px-4 py-2.5 rounded-xl text-xs font-bold transition-colors"><Truck size={14} /> 수거 업체이신가요? 파트너 무료 등록 →</a>
             </div>
             
             <button 
                onClick={async () => {
                  try {
                    const { data, error } = await supabase.auth.signInWithOAuth({
                      provider: 'kakao',
                      options: {
                        scopes: 'profile_nickname,profile_image',
                        redirectTo: window.location.origin,
                        skipBrowserRedirect: true
                      }
                    });
                    if (data?.url) {
                      const authWindow = window.open(data.url, 'oauth_popup', 'width=600,height=700');
                      if (!authWindow) {
                        alert('팝업 차단이 설정되어 있습니다. 팝업 차단을 해제해주세요.');
                      }
                    }
                    if (error) console.error("Kakao login error", error);
                  } catch (e) {
                    console.error(e);
                  }
                }}
                className="w-full bg-[#FEE500] hover:bg-[#FDD800] tracking-tight text-black font-bold py-3.5 rounded-xl flex items-center justify-center gap-2 mb-3 mt-4 transition-colors shadow-sm"
             >
                <svg viewBox="0 0 24 28" focusable="false" className="w-[18px] h-[18px]">
                  <path fill="currentColor" fillRule="evenodd" clipRule="evenodd" d="M12 4C5.373 4 0 7.822 0 12.536C0 15.548 2.054 18.2 5.289 19.743C5.109 20.354 3.753 24.819 3.69 25.04C3.627 25.26 3.743 25.334 3.86 25.268C3.978 25.202 8.7 20.573 9.4 19.992C10.231 20.147 11.103 20.229 12 20.229C18.627 20.229 24 16.407 24 11.693C24 6.979 18.627 4 12 4Z" />
                </svg>
                카카오로 1초 만에 시작
             </button>
             <button 
                onClick={() => setShowLoginPrompt(false)}
                className="w-full py-2 text-sm text-gray-400 font-medium hover:text-gray-600"
             >
                다음에 할게요
             </button>
           </motion.div>
         </>
        )}
      </AnimatePresence>

      {/* 🌟 이용 가이드 모달 */}
      <AnimatePresence>
        {showGuideModal && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          >
            <motion.div 
              initial={{ y: 20, opacity: 0, scale: 0.95 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: -20, opacity: 0, scale: 0.95 }}
              className="bg-white w-full max-w-md rounded-3xl overflow-hidden shadow-2xl flex flex-col"
            >
              <div className="bg-gradient-to-br from-blue-600 to-indigo-700 p-6 relative overflow-hidden">
                <div className="absolute top-0 right-0 -mr-8 -mt-8 w-32 h-32 rounded-full bg-white opacity-10 blur-2xl"></div>
                <div className="absolute bottom-0 left-0 -ml-8 -mb-8 w-24 h-24 rounded-full bg-white opacity-10 blur-xl"></div>
                <button 
                  onClick={() => setShowGuideModal(false)} 
                  className="absolute top-4 right-4 p-1.5 rounded-full text-white/70 hover:text-white hover:bg-white/20 transition-colors"
                >
                  <X size={20} />
                </button>
                <div className="flex items-center gap-3 relative z-10">
                  <div className="bg-white/20 p-2.5 rounded-xl backdrop-blur-md">
                    <MapPin className="text-white h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="font-bold text-white text-xl tracking-tight">서비스 이용 가이드</h3>
                    <p className="text-blue-100 text-sm mt-0.5">클린수거함 200% 활용하는 방법</p>
                  </div>
                </div>
              </div>
              
              <div className="p-6 space-y-6 max-h-[60vh] overflow-y-auto w-full">
                <div className="flex gap-4">
                  <div className="bg-blue-50 text-blue-600 w-10 h-10 rounded-full flex items-center justify-center shrink-0 font-bold">1</div>
                  <div>
                    <h4 className="font-bold text-gray-900 text-lg">내 주변 찾기</h4>
                    <p className="text-gray-600 text-sm mt-1 leading-relaxed">
                      상단의 '내 주변 찾기' 버튼을 클릭하면 현재 계신 곳 근처의 수거함 위치를 지도에 표시해 드립니다. 위치 정보 동의가 필요합니다.
                    </p>
                  </div>
                </div>

                <div className="flex gap-4">
                  <div className="bg-emerald-50 text-emerald-600 w-10 h-10 rounded-full flex items-center justify-center shrink-0 font-bold">2</div>
                  <div>
                    <h4 className="font-bold text-gray-900 text-lg">최근 데이터 활용</h4>
                    <p className="text-gray-600 text-sm mt-1 leading-relaxed">
                      지도를 움직이면서 수거함을 찾을 수 있으며, '최근 데이터 위치'를 누르면 가장 최신 등록된 수거함 지역으로 이동합니다.
                    </p>
                  </div>
                </div>

                <div className="flex gap-4">
                  <div className="bg-indigo-50 text-indigo-600 w-10 h-10 rounded-full flex items-center justify-center shrink-0 font-bold">3</div>
                  <div>
                    <h4 className="font-bold text-gray-900 text-lg">상태 확인 및 단골 수거함</h4>
                    <p className="text-gray-600 text-sm mt-1 leading-relaxed">
                      지도상의 마커를 클릭하여 수거함의 상세 위치와 포화 상태를 확인할 수 있습니다. 자주 이용하는 수거함은 '단골'로 등록하여 빠르게 찾아보세요.
                    </p>
                  </div>
                </div>
                
                <div className="bg-gray-50 rounded-2xl p-4 border border-gray-100 flex items-start gap-3 mt-4">
                  <AlertCircle size={18} className="text-blue-500 shrink-0 mt-0.5" />
                  <p className="text-[13px] text-gray-600 leading-relaxed">
                    본 데이터는 공공데이터 포털을 기반으로 제공되며, 수거함의 실제 철거 혹은 위치 변경으로 인해 차이가 있을 수 있습니다.
                  </p>
                </div>
              </div>

              <div className="p-4 bg-gray-50 border-t border-gray-100 space-y-2">
                <button
                  onClick={() => setShowGuideModal(false)}
                  className="w-full py-3 bg-gray-900 text-white rounded-xl font-bold text-[14px] hover:bg-gray-800 transition-colors shadow-sm"
                >
                  확인했습니다
                </button>
                <p className="text-center text-xs text-gray-400">
                  더 궁금한 점은 우측 하단{' '}
                  <span className="text-emerald-600 font-semibold">💬 AI 도우미</span>
                  에게 물어보세요
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AiScannerModal 
        isOpen={showAiScanner} 
        onClose={() => setShowAiScanner(false)} 
        session={session}
      />

      <ProfileModal
        isOpen={showProfileModal}
        onClose={() => setShowProfileModal(false)}
        session={session}
        profile={profile}
        onProfileUpdate={() => session && fetchProfile(session.user.id)}
      />

      <CollectionRequestModal
        isOpen={showCollectionRequestModal}
        onClose={() => setShowCollectionRequestModal(false)}
        session={session}
        profile={profile}
      />

      {/* 에코 포인트 토스트 */}
      {ecoToast && (
        <EcoPointToast
          points={ecoToast.points}
          label={ecoToast.label}
          onDone={() => setEcoToast(null)}
        />
      )}

      {/* 💰 하단 파트너 CTA (수거 업체 모집) */}
      {!session && (
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-10 w-[min(calc(100%-32px),380px)] pointer-events-auto">
          <a
            href="/partner"
            className="flex items-center justify-between bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl shadow-xl px-4 py-3 transition-all group"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-white/20 rounded-xl flex items-center justify-center shrink-0">
                <Truck className="w-5 h-5 text-white" />
              </div>
              <div>
                <p className="text-[11px] text-emerald-100 font-medium">수거 업체이신가요?</p>
                <p className="text-sm font-bold">파트너 무료 등록하기 →</p>
              </div>
            </div>
            <span className="text-[10px] bg-white/20 text-white px-2 py-1 rounded-lg font-bold shrink-0">무료</span>
          </a>
        </div>
      )}

    </div>
  );
}

export default MapUI;
