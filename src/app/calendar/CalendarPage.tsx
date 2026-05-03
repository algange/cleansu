/**
 * /calendar/:city/:district
 * 지역별 분리수거 요일 달력
 * - 재방문 유도 핵심 기능
 * - "강남구 분리수거 요일" 검색 유입
 * - 북마크/홈 화면 추가 유도
 */

import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { ArrowLeft, Bell, BellOff, Share2, ChevronRight, CheckCircle } from 'lucide-react';
import AdBanner from '../../components/AdBanner';

// 지역별 분리수거 요일 데이터 (실제 운영 시 공공데이터 API 연동 권장)
const SCHEDULE_DATA: Record<string, {
  plastic: string[];   // 플라스틱·비닐
  paper: string[];     // 종이·박스
  glass: string[];     // 유리
  can: string[];       // 캔·고철
  food: string[];      // 음식물
  large: string;       // 대형폐기물 신청 방법
  note: string;        // 지역 특이사항
}> = {
  '강남구': { plastic: ['월', '목'], paper: ['화', '금'], glass: ['수'], can: ['수'], food: ['매일'], large: '인터넷 신청 후 스티커 부착 배출', note: '아파트 단지는 단지별로 다를 수 있으니 관리사무소 확인 필요' },
  '서초구': { plastic: ['화', '금'], paper: ['월', '목'], glass: ['수'], can: ['수'], food: ['매일'], large: '구청 방문 또는 온라인 신청', note: '반포·잠원 아파트 단지는 자체 수거 일정 운영' },
  '마포구': { plastic: ['월', '수', '금'], paper: ['화', '목'], glass: ['토'], can: ['토'], food: ['매일'], large: '온라인 신청 후 스티커 배부', note: '홍대·합정 상업지역은 수거 빈도가 더 높음' },
  '송파구': { plastic: ['화', '목'], paper: ['월', '금'], glass: ['수'], can: ['수'], food: ['매일'], large: '구청 또는 온라인 신청', note: '잠실 대단지 아파트는 단지 자체 일정 우선 확인' },
  '용산구': { plastic: ['월', '목'], paper: ['화', '금'], glass: ['수'], can: ['수'], food: ['매일'], large: '구청 신청 또는 스티커 배부', note: '이태원·한남동 상업지역 별도 수거 운영' },
  default:  { plastic: ['월', '목'], paper: ['화', '금'], glass: ['수'], can: ['수'], food: ['매일'], large: '지자체 홈페이지 또는 구청 신청', note: '지역에 따라 수거 요일이 다를 수 있어요. 주민센터에서 확인하세요.' },
};

const DAYS = ['일', '월', '화', '수', '목', '금', '토'];
const TODAY_IDX = new Date().getDay();

const WASTE_TYPES = [
  { key: 'plastic', label: '플라스틱·비닐', icon: '🧴', color: '#E6F1FB', textColor: '#0C447C', tip: '내용물 비우고 라벨 제거 후 배출' },
  { key: 'paper',   label: '종이·박스',    icon: '📦', color: '#FAEEDA', textColor: '#633806', tip: '테이프·스티커 제거, 묶어서 배출' },
  { key: 'glass',   label: '유리',         icon: '🍶', color: '#E1F5EE', textColor: '#085041', tip: '내용물 비우고 뚜껑 분리 후 배출' },
  { key: 'can',     label: '캔·고철',      icon: '🥫', color: '#FCEBEB', textColor: '#791F1F', tip: '내용물 비우고 찌그러뜨려 배출' },
  { key: 'food',    label: '음식물',       icon: '🥕', color: '#EAF3DE', textColor: '#27500A', tip: '물기 제거 후 음식물 봉투에 배출' },
];

export default function CalendarPage() {
  const { city, district } = useParams<{ city: string; district: string }>();
  const [notifOn, setNotifOn] = useState(false);
  const [shareToast, setShareToast] = useState(false);

  const C = decodeURIComponent(city || '');
  const D = decodeURIComponent(district || '');
  const schedule = SCHEDULE_DATA[D] || SCHEDULE_DATA.default;

  const title = `${C} ${D} 분리수거 요일 달력`;
  const desc = `${C} ${D} 분리수거 배출 요일을 한눈에 확인하세요. 플라스틱·종이·유리·캔·음식물 쓰레기 수거 일정.`;

  const handleNotif = async () => {
    if (!('Notification' in window)) { alert('이 브라우저는 알림을 지원하지 않습니다.'); return; }
    if (Notification.permission === 'default') {
      const perm = await Notification.requestPermission();
      if (perm === 'granted') { setNotifOn(true); new Notification('클린수거함', { body: `${D} 분리수거 알림을 설정했어요!` }); }
    } else if (Notification.permission === 'granted') {
      setNotifOn(v => !v);
    } else {
      alert('브라우저 설정에서 알림을 허용해 주세요.');
    }
  };

  const handleShare = async () => {
    const text = `${D} 분리수거 요일 🗓️\n플라스틱: ${schedule.plastic.join('·')}요일\n종이: ${schedule.paper.join('·')}요일\n음식물: 매일\n\nhttps://cleansu.kr/calendar/${encodeURIComponent(C)}/${encodeURIComponent(D)}`;
    if (navigator.share) { try { await navigator.share({ title, text }); return; } catch { /* noop */ } }
    await navigator.clipboard.writeText(text).catch(() => {});
    setShareToast(true);
    setTimeout(() => setShareToast(false), 2000);
  };

  // 이번 주 수거 일정 계산
  const getNextDay = (dayNames: string[]) => {
    if (dayNames.includes('매일')) return '오늘 포함 매일';
    const dayIdxs = dayNames.map(d => DAYS.indexOf(d));
    const upcoming = dayIdxs
      .map(d => (d - TODAY_IDX + 7) % 7)
      .sort((a, b) => a - b);
    if (upcoming[0] === 0) return '오늘!';
    if (upcoming[0] === 1) return '내일';
    return `${upcoming[0]}일 후 (${DAYS[(TODAY_IDX + upcoming[0]) % 7]}요일)`;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Helmet>
        <title>{title} | 클린수거함</title>
        <meta name="description" content={desc} />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={desc} />
        <link rel="canonical" href={`https://cleansu.kr/calendar/${encodeURIComponent(C)}/${encodeURIComponent(D)}`} />
      </Helmet>

      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link to="/" className="p-2 -ml-2 rounded-full hover:bg-gray-100 text-gray-600"><ArrowLeft size={20} /></Link>
            <div>
              <h1 className="text-base font-bold text-gray-900 leading-tight">{D} 분리수거 달력</h1>
              <p className="text-xs text-gray-400">{C}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={handleNotif} className={`p-2 rounded-xl transition-colors ${notifOn ? 'bg-blue-100 text-blue-600' : 'bg-gray-50 text-gray-500 hover:bg-gray-100'}`} title="알림 설정">
              {notifOn ? <Bell size={18} /> : <BellOff size={18} />}
            </button>
            <button onClick={handleShare} className="p-2 bg-gray-50 hover:bg-gray-100 rounded-xl text-gray-500 transition-colors">
              <Share2 size={18} />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-5 pb-16 space-y-5">

        {/* 이번 주 요약 */}
        <section>
          <h2 className="text-base font-bold text-gray-900 mb-3">이번 주 수거 일정</h2>
          <div className="grid grid-cols-7 gap-1 mb-4">
            {DAYS.map((day, i) => {
              const typesOnDay = WASTE_TYPES.filter(t => {
                const s = schedule[t.key as keyof typeof schedule];
                return Array.isArray(s) ? (s.includes('매일') || s.includes(day)) : false;
              });
              const isToday = i === TODAY_IDX;
              return (
                <div key={day} className={`rounded-xl p-2 text-center transition-all ${isToday ? 'bg-blue-600 text-white' : 'bg-white border border-gray-100'}`}>
                  <p className={`text-xs font-bold mb-1 ${isToday ? 'text-blue-100' : 'text-gray-400'}`}>{day}</p>
                  <div className="space-y-0.5 min-h-[24px]">
                    {typesOnDay.map(t => (
                      <div key={t.key} className="text-sm leading-none">{t.icon}</div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 품목별 수거 요일 */}
        <section>
          <h2 className="text-base font-bold text-gray-900 mb-3">품목별 배출 요일</h2>
          <div className="space-y-2.5">
            {WASTE_TYPES.map(type => {
              const days = schedule[type.key as keyof typeof schedule];
              const dayArr = Array.isArray(days) ? days : [days];
              const next = getNextDay(dayArr);
              return (
                <div key={type.key} className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">{type.icon}</span>
                      <div>
                        <p className="text-sm font-bold text-gray-900">{type.label}</p>
                        <p className="text-xs text-gray-400 mt-0.5">{type.tip}</p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="flex flex-wrap gap-1 justify-end mb-1">
                        {dayArr.map(d => (
                          <span key={d} style={{ background: type.color, color: type.textColor }} className="text-xs font-bold px-2 py-0.5 rounded-full">{d}</span>
                        ))}
                      </div>
                      <p className="text-[11px] text-gray-400">{next}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 광고 */}
        <AdBanner slot="calendar-mid" format="auto" />

        {/* 대형폐기물 */}
        <section className="bg-amber-50 border border-amber-100 rounded-2xl p-4">
          <h3 className="text-sm font-bold text-gray-900 mb-2">🛋️ 대형폐기물 배출 방법</h3>
          <p className="text-sm text-gray-600 leading-relaxed mb-3">{schedule.large}</p>
          <a href="https://www.bulkygarbage.co.kr" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-700 bg-white border border-amber-200 px-3 py-2 rounded-lg hover:bg-amber-50 transition-colors">
            대형폐기물 스티커 신청 →
          </a>
        </section>

        {/* 지역 특이사항 */}
        <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 flex gap-3">
          <CheckCircle size={16} className="text-blue-500 shrink-0 mt-0.5" />
          <p className="text-sm text-blue-700 leading-relaxed">{schedule.note}</p>
        </div>

        {/* 북마크 유도 */}
        <section className="bg-gray-100 rounded-2xl p-4 text-center">
          <p className="text-sm font-bold text-gray-800 mb-1">📌 자주 확인하세요</p>
          <p className="text-xs text-gray-500 mb-3">브라우저 즐겨찾기에 추가하면 매주 빠르게 확인할 수 있어요</p>
          <button onClick={handleShare} className="inline-flex items-center gap-2 bg-gray-800 hover:bg-gray-900 text-white text-sm font-bold px-4 py-2.5 rounded-xl transition-all">
            <Share2 size={14} /> 공유하기
          </button>
        </section>

        {/* 인근 지역 링크 */}
        <section>
          <h2 className="text-base font-bold text-gray-900 mb-2">인근 지역 달력</h2>
          <div className="flex flex-wrap gap-2">
            {getNearby(C, D).map(({ city: nc, district: nd }) => (
              <Link key={nd} to={`/calendar/${encodeURIComponent(nc)}/${encodeURIComponent(nd)}`} className="text-sm text-blue-600 bg-blue-50 hover:bg-blue-100 border border-blue-100 px-3 py-1.5 rounded-lg font-medium transition-colors">
                {nd}
              </Link>
            ))}
          </div>
        </section>

        <AdBanner slot="calendar-bottom" format="auto" />

        <footer className="text-center text-xs text-gray-400 pt-2 space-x-3">
          <Link to="/privacy" className="hover:text-gray-600">개인정보처리방침</Link>
          <span>·</span>
          <Link to="/terms" className="hover:text-gray-600">이용약관</Link>
        </footer>
      </main>

      {shareToast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-gray-900 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-xl z-50 whitespace-nowrap">
          클립보드에 복사됐어요!
        </div>
      )}
    </div>
  );
}

function getNearby(city: string, district: string) {
  const map: Record<string, string[]> = {
    강남구:['서초구','송파구','강동구'], 서초구:['강남구','동작구','관악구'],
    마포구:['서대문구','은평구','용산구'], 송파구:['강동구','강남구','광진구'],
    용산구:['종로구','마포구','중구'],
  };
  return (map[district] || ['강남구','서초구','마포구']).map(d => ({ city, district: d }));
}
