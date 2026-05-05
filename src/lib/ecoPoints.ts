import { supabase } from './supabase';

export const ECO_LEVELS = [
  { id: 'SEED',   name: '씨앗',      minPoints: 0,    emoji: '🌱', color: '#9ca3af', bg: '#f3f4f6' },
  { id: 'SPROUT', name: '새싹',      minPoints: 50,   emoji: '🌿', color: '#16a34a', bg: '#f0fdf4' },
  { id: 'TREE',   name: '나무',      minPoints: 200,  emoji: '🌳', color: '#15803d', bg: '#dcfce7' },
  { id: 'FOREST', name: '숲',        minPoints: 500,  emoji: '🌲', color: '#166534', bg: '#bbf7d0' },
  { id: 'HERO',   name: '에코히어로', minPoints: 1000, emoji: '🌍', color: '#065f46', bg: '#a7f3d0' },
] as const;

export type EcoAction =
  | 'bin_report' | 'status_update' | 'pool_join'
  | 'ai_scan' | 'quiz_complete' | 'first_login' | 'streak_7';

export const ECO_ACTIONS: Record<EcoAction, { points: number; label: string; co2: number }> = {
  bin_report:    { points: 10, label: '수거함 제보',     co2: 0 },
  status_update: { points: 3,  label: '상태 업데이트',   co2: 0 },
  pool_join:     { points: 5,  label: '공동 수거 참여',   co2: 500 },
  ai_scan:       { points: 2,  label: 'AI 스캐너 사용',  co2: 100 },
  quiz_complete: { points: 5,  label: '퀴즈 완료',       co2: 0 },
  first_login:   { points: 20, label: '첫 로그인 보너스', co2: 0 },
  streak_7:      { points: 15, label: '7일 연속 참여',    co2: 0 },
};

export function getLevel(points: number) {
  return [...ECO_LEVELS].reverse().find(l => points >= l.minPoints) ?? ECO_LEVELS[0];
}

export function getNextLevel(points: number) {
  return ECO_LEVELS.find(l => l.minPoints > points) ?? null;
}

export function getLevelProgress(points: number) {
  const current = getLevel(points);
  const next = getNextLevel(points);
  if (!next) return 100;
  const range = next.minPoints - current.minPoints;
  const progress = points - current.minPoints;
  return Math.round((progress / range) * 100);
}

export async function awardPoints(
  userId: string,
  action: EcoAction,
  opts?: { refId?: string; co2Override?: number; district?: string; city?: string }
) {
  const cfg = ECO_ACTIONS[action];

  // 포인트 로그 기록
  await supabase.from('eco_points').insert({
    user_id:     userId,
    action,
    points:      cfg.points,
    description: cfg.label,
    ref_id:      opts?.refId ?? null,
  });

  // 통계 원자적 업데이트
  const co2 = opts?.co2Override ?? cfg.co2;
  const { data, error } = await supabase.rpc('increment_eco_stats', {
    p_user_id:  userId,
    p_points:   cfg.points,
    p_co2:      co2,
    p_action:   action,
    p_district: opts?.district ?? null,
    p_city:     opts?.city ?? null,
  });

  if (error) console.error('[ecoPoints] RPC 오류:', error.message);

  return { points: cfg.points, co2, totalPoints: (data as number) ?? 0 };
}

export async function getEcoStats(userId: string) {
  const { data } = await supabase
    .from('user_eco_stats')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();
  return data;
}

export async function getDistrictRanking(district: string, limit = 10) {
  const { data } = await supabase
    .from('eco_ranking')
    .select('*')
    .eq('district', district)
    .order('this_month_points', { ascending: false })
    .limit(limit);
  return data ?? [];
}

export async function getNationalRanking(limit = 20) {
  const { data } = await supabase
    .from('eco_ranking')
    .select('*')
    .order('this_month_points', { ascending: false })
    .limit(limit);
  return data ?? [];
}

// 첫 로그인 보너스 (한 번만)
export async function checkAndAwardFirstLogin(userId: string) {
  const { data } = await supabase
    .from('eco_points')
    .select('id')
    .eq('user_id', userId)
    .eq('action', 'first_login')
    .maybeSingle();
  if (!data) await awardPoints(userId, 'first_login');
}

// 7일 연속 보너스
export async function checkStreakBonus(userId: string) {
  const { data: stats } = await supabase
    .from('user_eco_stats')
    .select('streak_days, last_activity_date')
    .eq('user_id', userId)
    .maybeSingle();
  if (!stats) return;

  const today = new Date().toISOString().slice(0, 10);
  const last = stats.last_activity_date;
  const dayDiff = last ? Math.floor((Date.now() - new Date(last).getTime()) / 86400000) : 999;

  if (dayDiff === 1) {
    const newStreak = (stats.streak_days || 0) + 1;
    await supabase.from('user_eco_stats').update({ streak_days: newStreak, last_activity_date: today }).eq('user_id', userId);
    if (newStreak % 7 === 0) await awardPoints(userId, 'streak_7');
  } else if (dayDiff > 1) {
    await supabase.from('user_eco_stats').update({ streak_days: 1, last_activity_date: today }).eq('user_id', userId);
  }
}
