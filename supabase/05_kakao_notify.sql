-- ================================================================
-- 카카오 알림톡 자동화 스키마
-- Supabase SQL Editor에서 실행하세요
-- ================================================================

-- 1. 알림 발송 로그 테이블
CREATE TABLE IF NOT EXISTS public.notification_logs (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  phone       TEXT NOT NULL,
  template_id TEXT NOT NULL,
  variables   JSONB,
  status      TEXT NOT NULL DEFAULT 'PENDING',  -- PENDING | SENT | FAILED
  error_msg   TEXT,
  sent_at     TIMESTAMPTZ,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS notification_logs_user_idx ON public.notification_logs(user_id);
CREATE INDEX IF NOT EXISTS notification_logs_status_idx ON public.notification_logs(status);

-- 2. 알림 구독 설정 테이블 (회원별 수신 동의)
CREATE TABLE IF NOT EXISTS public.notification_settings (
  user_id          UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  phone            TEXT,
  weekly_schedule  BOOLEAN DEFAULT true,   -- 주간 수거 일정
  seasonal_cleanup BOOLEAN DEFAULT true,   -- 계절 정리 알림
  bin_full         BOOLEAN DEFAULT true,   -- 단골 수거함 만차
  monthly_report   BOOLEAN DEFAULT true,   -- 월간 에코 리포트
  district         TEXT,                   -- 관심 지역 (예: '강남구')
  city             TEXT DEFAULT '서울',
  updated_at       TIMESTAMPTZ DEFAULT NOW()
);

-- 3. recycle_results 테이블 (AI 결과 공유 페이지용)
CREATE TABLE IF NOT EXISTS public.recycle_results (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug            TEXT UNIQUE NOT NULL,
  item_name       TEXT NOT NULL,
  category        TEXT NOT NULL,
  subcategory     TEXT,
  disposal_guide  TEXT NOT NULL,
  eco_score       INT  NOT NULL DEFAULT 0,
  co2_saved_grams INT  NOT NULL DEFAULT 0,
  special_program TEXT,
  share_text      TEXT,
  view_count      INT  NOT NULL DEFAULT 0,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- view_count 증가 함수
CREATE OR REPLACE FUNCTION increment_view_count(result_id UUID)
RETURNS void LANGUAGE sql AS $$
  UPDATE public.recycle_results SET view_count = view_count + 1 WHERE id = result_id;
$$;

-- 4. RLS 정책
ALTER TABLE public.notification_logs     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users view own logs" ON public.notification_logs;
CREATE POLICY "Users view own logs"
  ON public.notification_logs FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users manage own settings" ON public.notification_settings;
CREATE POLICY "Users manage own settings"
  ON public.notification_settings FOR ALL USING (auth.uid() = user_id);

-- ================================================================
-- 주간 알림 자동화 (pg_cron 사용 시)
-- Supabase Dashboard → Database → Extensions → pg_cron 활성화 후 실행
-- ================================================================
-- SELECT cron.schedule(
--   'weekly-recycle-notify',
--   '0 8 * * 1',   -- 매주 월요일 오전 8시
--   $$
--     SELECT net.http_post(
--       url := current_setting('app.server_url') || '/api/notify/weekly-batch',
--       headers := '{"Content-Type":"application/json"}'::jsonb,
--       body := '{}'::jsonb
--     );
--   $$
-- );
-- ================================================================
