-- ================================================================
-- 에코 포인트 & 게이미피케이션 시스템
-- ================================================================

-- 1. 포인트 적립 로그
CREATE TABLE IF NOT EXISTS public.eco_points (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  action      TEXT NOT NULL,
  points      INT  NOT NULL,
  description TEXT,
  ref_id      TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS eco_points_user_idx ON public.eco_points(user_id, created_at DESC);

-- 2. 사용자 에코 통계 (집계)
CREATE TABLE IF NOT EXISTS public.user_eco_stats (
  user_id           UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  total_points      INT  NOT NULL DEFAULT 0,
  level             TEXT NOT NULL DEFAULT 'SEED',
  co2_saved_grams   BIGINT NOT NULL DEFAULT 0,
  bin_reports       INT  NOT NULL DEFAULT 0,
  status_updates    INT  NOT NULL DEFAULT 0,
  ai_scans          INT  NOT NULL DEFAULT 0,
  quiz_completions  INT  NOT NULL DEFAULT 0,
  pool_joins        INT  NOT NULL DEFAULT 0,
  streak_days       INT  NOT NULL DEFAULT 0,
  last_activity_date DATE,
  this_month_points INT  NOT NULL DEFAULT 0,
  district          TEXT,
  city              TEXT,
  updated_at        TIMESTAMPTZ DEFAULT NOW()
);

-- 3. RLS
ALTER TABLE public.eco_points     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_eco_stats ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can insert own points"   ON public.eco_points;
DROP POLICY IF EXISTS "Users can view all eco stats"  ON public.user_eco_stats;
DROP POLICY IF EXISTS "Users can manage own eco stats" ON public.user_eco_stats;

CREATE POLICY "Users can insert own points"
  ON public.eco_points FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can view own points"
  ON public.eco_points FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can view all eco stats"
  ON public.user_eco_stats FOR SELECT USING (true);
CREATE POLICY "Users can manage own eco stats"
  ON public.user_eco_stats FOR ALL USING (auth.uid() = user_id);

-- 4. 포인트 원자적 적립 함수
CREATE OR REPLACE FUNCTION increment_eco_stats(
  p_user_id UUID,
  p_points  INT,
  p_co2     INT,
  p_action  TEXT,
  p_district TEXT DEFAULT NULL,
  p_city     TEXT DEFAULT NULL
) RETURNS INT LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_total INT;
  v_level TEXT;
BEGIN
  INSERT INTO public.user_eco_stats (
    user_id, total_points, this_month_points, co2_saved_grams,
    last_activity_date, district, city
  )
  VALUES (
    p_user_id, p_points, p_points, p_co2,
    CURRENT_DATE, p_district, p_city
  )
  ON CONFLICT (user_id) DO UPDATE SET
    total_points      = user_eco_stats.total_points + p_points,
    this_month_points = CASE
      WHEN DATE_TRUNC('month', user_eco_stats.updated_at) < DATE_TRUNC('month', NOW())
      THEN p_points
      ELSE user_eco_stats.this_month_points + p_points
    END,
    co2_saved_grams   = user_eco_stats.co2_saved_grams + p_co2,
    bin_reports       = CASE WHEN p_action = 'bin_report'    THEN user_eco_stats.bin_reports + 1       ELSE user_eco_stats.bin_reports END,
    status_updates    = CASE WHEN p_action = 'status_update' THEN user_eco_stats.status_updates + 1    ELSE user_eco_stats.status_updates END,
    ai_scans          = CASE WHEN p_action = 'ai_scan'       THEN user_eco_stats.ai_scans + 1          ELSE user_eco_stats.ai_scans END,
    quiz_completions  = CASE WHEN p_action = 'quiz_complete' THEN user_eco_stats.quiz_completions + 1  ELSE user_eco_stats.quiz_completions END,
    pool_joins        = CASE WHEN p_action = 'pool_join'     THEN user_eco_stats.pool_joins + 1        ELSE user_eco_stats.pool_joins END,
    last_activity_date = CURRENT_DATE,
    district          = COALESCE(p_district, user_eco_stats.district),
    city              = COALESCE(p_city,     user_eco_stats.city),
    updated_at        = NOW();

  -- 레벨 갱신
  SELECT total_points INTO v_total FROM public.user_eco_stats WHERE user_id = p_user_id;
  v_level := CASE
    WHEN v_total >= 1000 THEN 'HERO'
    WHEN v_total >= 500  THEN 'FOREST'
    WHEN v_total >= 200  THEN 'TREE'
    WHEN v_total >= 50   THEN 'SPROUT'
    ELSE 'SEED'
  END;
  UPDATE public.user_eco_stats SET level = v_level WHERE user_id = p_user_id;

  RETURN v_total;
END;
$$;

-- 5. 지역별 월간 랭킹 뷰
CREATE OR REPLACE VIEW public.eco_ranking AS
SELECT
  s.user_id,
  p.full_name,
  p.avatar_url,
  s.level,
  s.total_points,
  s.this_month_points,
  s.co2_saved_grams,
  s.district,
  s.city,
  RANK() OVER (PARTITION BY s.district ORDER BY s.this_month_points DESC) AS district_rank,
  RANK() OVER (ORDER BY s.this_month_points DESC) AS national_rank
FROM public.user_eco_stats s
LEFT JOIN public.profiles p ON p.id = s.user_id
WHERE s.this_month_points > 0;

-- ================================================================
-- Supabase SQL Editor에서 실행하세요
-- ================================================================
