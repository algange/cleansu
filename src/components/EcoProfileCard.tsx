import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Share2, Leaf, Trophy } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getEcoStats, getLevel, getNextLevel, getLevelProgress, ECO_LEVELS } from '../lib/ecoPoints';

interface Props {
  userId: string;
  userName: string;
}

export default function EcoProfileCard({ userId, userName }: Props) {
  const [stats, setStats] = useState<any>(null);
  const [shareToast, setShareToast] = useState(false);

  useEffect(() => {
    getEcoStats(userId).then(setStats);
  }, [userId]);

  if (!stats) return (
    <div className="space-y-3">
      {[1,2,3].map(i => <div key={i} className="animate-pulse bg-gray-100 rounded-2xl h-20" />)}
    </div>
  );

  const total  = stats.total_points || 0;
  const level  = getLevel(total);
  const next   = getNextLevel(total);
  const pct    = getLevelProgress(total);
  const co2kg  = ((stats.co2_saved_grams || 0) / 1000).toFixed(2);

  const handleShare = async () => {
    const text = `나는 클린수거함 ${level.emoji} ${level.name} 레벨!\n에코 포인트 ${total}P · CO₂ ${co2kg}kg 절감 🌍\nhttps://cleansu.kr`;
    if (navigator.share) {
      try { await navigator.share({ title: '내 에코 활동 기록', text }); return; } catch {}
    }
    await navigator.clipboard.writeText(text).catch(() => {});
    setShareToast(true);
    setTimeout(() => setShareToast(false), 2000);
  };

  return (
    <div className="space-y-3">

      {/* 레벨 카드 */}
      <div className="rounded-2xl p-4"
        style={{ background: `linear-gradient(135deg, ${level.color}22, ${level.color}0a)`, border: `1.5px solid ${level.color}30` }}>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2.5">
            <span className="text-3xl">{level.emoji}</span>
            <div>
              <p className="text-[10px] text-gray-400">에코 레벨</p>
              <p className="text-base font-black" style={{ color: level.color }}>{level.name}</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-2xl font-black" style={{ color: level.color }}>{total.toLocaleString()}<span className="text-sm font-bold ml-0.5">P</span></p>
            <p className="text-[10px] text-gray-400">이번 달 {(stats.this_month_points || 0)}P</p>
          </div>
        </div>
        {next ? (
          <>
            <div className="flex justify-between text-[10px] text-gray-400 mb-1">
              <span>{level.name}</span>
              <span>{next.emoji} {next.name}까지 {next.minPoints - total}P</span>
            </div>
            <div className="h-1.5 bg-black/10 rounded-full overflow-hidden">
              <motion.div initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.8 }}
                className="h-full rounded-full" style={{ background: level.color }} />
            </div>
          </>
        ) : (
          <p className="text-xs font-bold text-center" style={{ color: level.color }}>🏆 최고 레벨 달성!</p>
        )}
      </div>

      {/* 활동 통계 */}
      <div className="grid grid-cols-3 gap-2">
        {[
          { icon: '📍', label: '수거함 제보', value: stats.bin_reports || 0 },
          { icon: '🔄', label: '상태 업데이트', value: stats.status_updates || 0 },
          { icon: '🤝', label: '공동 수거', value: stats.pool_joins || 0 },
          { icon: '🤖', label: 'AI 스캔', value: stats.ai_scans || 0 },
          { icon: '✅', label: '퀴즈', value: stats.quiz_completions || 0 },
          { icon: '🔥', label: '연속', value: `${stats.streak_days || 0}일` },
        ].map(({ icon, label, value }) => (
          <div key={label} className="bg-gray-50 rounded-xl p-2.5 text-center border border-gray-100">
            <p className="text-base">{icon}</p>
            <p className="text-sm font-black text-gray-800">{value}</p>
            <p className="text-[9px] text-gray-400 mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      {/* CO₂ + 공유 */}
      <div className="rounded-2xl p-3.5 flex items-center justify-between"
        style={{ background: 'linear-gradient(135deg, #0a3d1f, #1a7a40)' }}>
        <div className="flex items-center gap-2.5">
          <Leaf size={20} className="text-green-300 shrink-0" />
          <div>
            <p className="text-[10px] text-green-300">CO₂ 절감 인증</p>
            <p className="text-lg font-black text-white">{co2kg} kg</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/ranking"
            className="flex items-center gap-1 px-2.5 py-1.5 bg-white/15 hover:bg-white/25 rounded-xl text-[11px] font-bold text-white transition-colors">
            <Trophy size={11} /> 랭킹
          </Link>
          <button onClick={handleShare}
            className="flex items-center gap-1 px-2.5 py-1.5 bg-white/15 hover:bg-white/25 rounded-xl text-[11px] font-bold text-white transition-colors">
            <Share2 size={11} /> 공유
          </button>
        </div>
      </div>

      {/* 레벨 로드맵 (한 줄) */}
      <div className="flex items-center justify-between px-1">
        {ECO_LEVELS.map(l => (
          <div key={l.id} className="flex flex-col items-center gap-0.5">
            <span className={`text-lg ${total >= l.minPoints ? '' : 'grayscale opacity-30'}`}>{l.emoji}</span>
            <span className="text-[8px] text-gray-400">{l.name}</span>
          </div>
        ))}
      </div>

      {shareToast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-gray-900 text-white text-xs font-bold px-4 py-2 rounded-xl z-50">
          클립보드에 복사됐어요!
        </div>
      )}
    </div>
  );
}
