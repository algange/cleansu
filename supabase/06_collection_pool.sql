-- ================================================================
-- 동네 공동 수거 (Pool) 스키마
-- Supabase SQL Editor에서 실행하세요
-- ================================================================

-- 1. 공동 수거 풀 테이블
--    업체가 "이 지역 100kg 모이면 출발" 공고를 올리는 곳
CREATE TABLE IF NOT EXISTS public.collection_pools (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  advertiser_id   UUID NOT NULL REFERENCES public.advertiser(id) ON DELETE CASCADE,

  -- 지역 정보
  city            TEXT NOT NULL,          -- 예: '서울'
  district        TEXT NOT NULL,          -- 예: '강남구'
  title           TEXT NOT NULL,          -- 예: '강남구 공동 수거 2차'

  -- 목표량
  target_kg       INT  NOT NULL,          -- 업체 설정 최소 목표 (kg)
  current_kg      INT  NOT NULL DEFAULT 0,-- 현재 모인 양 (자동 합산)
  participant_count INT NOT NULL DEFAULT 0,

  -- 상태
  status          TEXT NOT NULL DEFAULT 'OPEN',
  -- OPEN: 모집 중 | CONFIRMED: 목표 달성 → 업체 확정
  -- SCHEDULED: 수거 일정 잡힘 | COMPLETED: 완료 | CANCELLED: 취소

  -- 수거 예정 정보 (업체가 CONFIRMED 후 입력)
  scheduled_date  DATE,
  scheduled_note  TEXT,                   -- 예: '오전 10시~12시 사이 연락드립니다'

  -- 유효 기간 (마감일 없으면 30일 자동 만료)
  expires_at      TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '30 days'),
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS pool_district_status_idx ON public.collection_pools(district, status);
CREATE INDEX IF NOT EXISTS pool_advertiser_idx ON public.collection_pools(advertiser_id);
CREATE INDEX IF NOT EXISTS pool_expires_idx ON public.collection_pools(expires_at);

-- 2. 풀 참여 신청 테이블
--    사용자 각자가 "나 몇 kg 낼게요" 신청
CREATE TABLE IF NOT EXISTS public.pool_participants (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pool_id     UUID NOT NULL REFERENCES public.collection_pools(id) ON DELETE CASCADE,
  user_id     UUID NOT NULL,
  name        TEXT NOT NULL,
  phone       TEXT NOT NULL,
  address     TEXT NOT NULL,             -- 수거 주소 (같은 구 내 어디든)
  quantity_kg INT  NOT NULL,             -- 참여자 예상 수거량 (kg)
  images      TEXT[] DEFAULT '{}',       -- 물품 사진
  note        TEXT,                      -- 요청 사항
  status      TEXT NOT NULL DEFAULT 'WAITING',
  -- WAITING: 대기 중 | CONFIRMED: 수거 확정 | COLLECTED: 수거 완료 | CANCELLED: 취소
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(pool_id, user_id)               -- 풀당 1회만 참여
);

CREATE INDEX IF NOT EXISTS pool_participants_pool_idx ON public.pool_participants(pool_id);
CREATE INDEX IF NOT EXISTS pool_participants_user_idx ON public.pool_participants(user_id);

-- 3. current_kg 자동 업데이트 트리거
CREATE OR REPLACE FUNCTION update_pool_stats()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  UPDATE public.collection_pools
  SET
    current_kg        = (
      SELECT COALESCE(SUM(quantity_kg), 0)
      FROM public.pool_participants
      WHERE pool_id = COALESCE(NEW.pool_id, OLD.pool_id)
        AND status != 'CANCELLED'
    ),
    participant_count = (
      SELECT COUNT(*)
      FROM public.pool_participants
      WHERE pool_id = COALESCE(NEW.pool_id, OLD.pool_id)
        AND status != 'CANCELLED'
    ),
    updated_at = NOW(),
    -- 목표 달성 시 자동 CONFIRMED 전환
    status = CASE
      WHEN (
        SELECT COALESCE(SUM(quantity_kg), 0)
        FROM public.pool_participants
        WHERE pool_id = COALESCE(NEW.pool_id, OLD.pool_id)
          AND status != 'CANCELLED'
      ) >= (
        SELECT target_kg FROM public.collection_pools
        WHERE id = COALESCE(NEW.pool_id, OLD.pool_id)
      )
      AND status = 'OPEN'
      THEN 'CONFIRMED'
      ELSE status
    END
  WHERE id = COALESCE(NEW.pool_id, OLD.pool_id);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS pool_stats_trigger ON public.pool_participants;
CREATE TRIGGER pool_stats_trigger
AFTER INSERT OR UPDATE OR DELETE ON public.pool_participants
FOR EACH ROW EXECUTE FUNCTION update_pool_stats();

-- 4. 만료 풀 자동 취소 (pg_cron 사용 시)
-- SELECT cron.schedule('expire-pools', '0 2 * * *', $$
--   UPDATE public.collection_pools
--   SET status = 'CANCELLED'
--   WHERE status = 'OPEN' AND expires_at < NOW();
-- $$);

-- 5. RLS
ALTER TABLE public.collection_pools    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pool_participants   ENABLE ROW LEVEL SECURITY;

-- 풀은 누구나 조회 가능
DROP POLICY IF EXISTS "Anyone can view open pools" ON public.collection_pools;
CREATE POLICY "Anyone can view open pools"
  ON public.collection_pools FOR SELECT USING (true);

-- 광고주만 풀 생성
DROP POLICY IF EXISTS "Advertisers can create pools" ON public.collection_pools;
CREATE POLICY "Advertisers can create pools"
  ON public.collection_pools FOR INSERT
  WITH CHECK (
    advertiser_id IN (SELECT id FROM public.advertiser WHERE user_id = auth.uid())
  );

-- 광고주 본인만 풀 수정
DROP POLICY IF EXISTS "Advertisers can update own pools" ON public.collection_pools;
CREATE POLICY "Advertisers can update own pools"
  ON public.collection_pools FOR UPDATE
  USING (
    advertiser_id IN (SELECT id FROM public.advertiser WHERE user_id = auth.uid())
  );

-- 참여는 로그인 사용자만
DROP POLICY IF EXISTS "Users can join pools" ON public.pool_participants;
CREATE POLICY "Users can join pools"
  ON public.pool_participants FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- 본인 참여 내역만 조회
DROP POLICY IF EXISTS "Users view own participation" ON public.pool_participants;
CREATE POLICY "Users view own participation"
  ON public.pool_participants FOR SELECT
  USING (auth.uid() = user_id);

-- 풀 소유 업체는 참여자 전체 조회 가능
DROP POLICY IF EXISTS "Advertisers view their pool participants" ON public.pool_participants;
CREATE POLICY "Advertisers view their pool participants"
  ON public.pool_participants FOR SELECT
  USING (
    pool_id IN (
      SELECT id FROM public.collection_pools
      WHERE advertiser_id IN (
        SELECT id FROM public.advertiser WHERE user_id = auth.uid()
      )
    )
  );

-- 6. 풀 현황 뷰 (지도/목록 표시용)
CREATE OR REPLACE VIEW public.pool_summary AS
SELECT
  p.id,
  p.advertiser_id,
  a.business_name,
  a.contact_phone,
  a.tier,
  p.city,
  p.district,
  p.title,
  p.target_kg,
  p.current_kg,
  p.participant_count,
  p.status,
  p.scheduled_date,
  p.scheduled_note,
  p.expires_at,
  ROUND((p.current_kg::NUMERIC / p.target_kg) * 100, 1) AS progress_pct,
  (p.target_kg - p.current_kg) AS remaining_kg
FROM public.collection_pools p
JOIN public.advertiser a ON a.id = p.advertiser_id
WHERE p.expires_at > NOW();

-- ================================================================
-- 완료! 01~05 SQL 이후 이 파일을 마지막으로 실행하세요.
-- ================================================================
