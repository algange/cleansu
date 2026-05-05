import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { ArrowLeft, Trophy, Crown } from 'lucide-react';
import { getNationalRanking, getDistrictRanking, getLevel } from '../../lib/ecoPoints';
import { supabase } from '../../lib/supabase';

type Tab = 'national' | 'district';

export default function RankingPage() {
  const [tab, setTab] = useState<Tab>('national');
  const [national, setNational]   = useState<any[]>([]);
  const [district, setDistrict]   = useState<any[]>([]);
  const [myDistrict, setMyDistrict] = useState('');
  const [loading, setLoading]     = useState(true);
  const [myUserId, setMyUserId]   = useState('');

  useEffect(() => {
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        setMyUserId(session.user.id);
        const { data: profile } = await supabase
          .from('user_eco_stats')
          .select('district')
          .eq('user_id', session.user.id)
          .maybeSingle();
        if (profile?.district) setMyDistrict(profile.district);
      }
      const [nat] = await Promise.all([getNationalRanking(50)]);
      setNational(nat);
      setLoading(false);
    })();
  }, []);

  useEffect(() => {
    if (tab === 'district' && myDistrict) {
      getDistrictRanking(myDistrict, 50).then(setDistrict);
    }
  }, [tab, myDistrict]);

  const list = tab === 'national' ? national : district;
  const title = tab === 'national' ? '전국 랭킹' : `${myDistrict} 랭킹`;

  return (
    <div className="bg-gray-50">
      <Helmet>
        <title>에코 랭킹 | 클린수거함</title>
        <meta name="description" content="클린수거함 에코 포인트 랭킹. 의류수거함 제보와 환경 활동으로 포인트를 쌓고 랭킹을 확인하세요." />
      </Helmet>

      {/* 헤더 */}
      <header className="sticky top-0 z-10 bg-white border-b border-gray-100">
        <div className="max-w-2xl mx-auto px-4 h-14 flex items-center gap-3">
          <Link to="/" className="p-2 -ml-2 rounded-full hover:bg-gray-100 text-gray-600">
            <ArrowLeft size={20} />
          </Link>
          <h1 className="text-base font-bold text-gray-900">에코 랭킹</h1>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 py-5 space-y-4 pb-16">

        {/* 히어로 */}
        <div className="rounded-2xl p-5 text-white text-center"
          style={{ background: 'linear-gradient(135deg, #0a3d1f, #1a7a40)' }}>
          <Trophy size={32} className="mx-auto mb-2 text-yellow-300" />
          <h2 className="text-lg font-black mb-1">이번 달 에코 챔피언</h2>
          <p className="text-sm text-green-200">수거함 제보·상태 업데이트·공동 수거 참여로<br />포인트를 쌓고 랭킹에 도전하세요!</p>
        </div>

        {/* 탭 */}
        <div className="flex gap-1 bg-gray-100 p-1 rounded-xl">
          {([['national', '🌍 전국'], ['district', `📍 ${myDistrict || '내 지역'}`]] as const).map(([t, label]) => (
            <button key={t} onClick={() => setTab(t)}
              className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all ${tab === t ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'}`}>
              {label}
            </button>
          ))}
        </div>

        {/* 랭킹 목록 */}
        {loading ? (
          <div className="space-y-2">
            {[1,2,3,4,5].map(i => <div key={i} className="bg-white rounded-2xl h-16 animate-pulse" />)}
          </div>
        ) : list.length === 0 ? (
          <div className="bg-white rounded-2xl p-10 text-center">
            <Trophy size={32} className="mx-auto mb-2 text-gray-200" />
            <p className="text-sm text-gray-400">
              {tab === 'district' && !myDistrict
                ? '프로필에서 관심 지역을 설정하면 지역 랭킹을 볼 수 있습니다.'
                : '아직 참여자가 없어요. 첫 번째 에코 히어로가 되세요!'}
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {list.map((user, i) => {
              const level = getLevel(user.total_points || 0);
              const rank = tab === 'national' ? user.national_rank : user.district_rank;
              const isMe = user.user_id === myUserId;
              const isTop3 = rank <= 3;

              return (
                <div key={user.user_id}
                  className={`bg-white rounded-2xl px-4 py-3 flex items-center gap-3 ${isMe ? 'ring-2 ring-emerald-400' : ''}`}>
                  {/* 순위 */}
                  <div className="w-8 text-center shrink-0">
                    {rank === 1 ? <Crown size={22} className="text-yellow-400 mx-auto" /> :
                     rank === 2 ? <span className="text-lg">🥈</span> :
                     rank === 3 ? <span className="text-lg">🥉</span> :
                     <span className="text-sm font-bold text-gray-400">{rank}</span>}
                  </div>

                  {/* 아바타 */}
                  <div className="relative shrink-0">
                    <img
                      src={user.avatar_url || `https://api.dicebear.com/7.x/thumbs/svg?seed=${user.user_id}`}
                      alt=""
                      className="w-10 h-10 rounded-xl object-cover"
                    />
                    <span className="absolute -bottom-1 -right-1 text-sm">{level.emoji}</span>
                  </div>

                  {/* 이름 + 레벨 */}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-gray-900 truncate">
                      {user.full_name || '익명의 에코러'}
                      {isMe && <span className="ml-1 text-[10px] text-emerald-600 font-bold">나</span>}
                    </p>
                    <p className="text-[11px] font-semibold" style={{ color: level.color }}>
                      {level.name}
                      {user.district && <span className="text-gray-400 font-normal ml-1">· {user.district}</span>}
                    </p>
                  </div>

                  {/* 포인트 */}
                  <div className="text-right shrink-0">
                    <p className="text-sm font-black" style={{ color: level.color }}>
                      {(user.this_month_points || 0).toLocaleString()}P
                    </p>
                    <p className="text-[10px] text-gray-400">이번 달</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* 참여 유도 */}
        <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-4 text-center">
          <p className="text-sm font-bold text-gray-900 mb-1">아직 포인트가 없으신가요?</p>
          <p className="text-xs text-gray-500 mb-3">수거함 제보·상태 업데이트·AI 스캐너 사용으로 바로 시작하세요!</p>
          <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-bold text-white px-4 py-2 rounded-xl"
            style={{ background: 'linear-gradient(135deg, #0a3d1f, #1a7a40)' }}>
            지도에서 수거함 찾기 →
          </Link>
        </div>
      </div>
    </div>
  );
}
