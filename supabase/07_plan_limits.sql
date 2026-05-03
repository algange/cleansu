-- ================================================================
-- 클린수거함 플랜 제한 강제 스키마
-- Supabase SQL Editor에서 실행하세요 (06번 이후)
-- ================================================================

-- 1. advertiser 테이블에 월간 매칭 카운터 추가
ALTER TABLE public.advertiser
  ADD COLUMN IF NOT EXISTS monthly_match_count  INT  NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS match_reset_at       DATE NOT NULL DEFAULT CURRENT_DATE,
  ADD COLUMN IF NOT EXISTS billing_cycle        TEXT NOT NULL DEFAULT 'monthly', -- monthly | yearly
  ADD COLUMN IF NOT EXISTS subscribed_until     DATE,          -- 유료 구독 만료일
  ADD COLUMN IF NOT EXISTS yearly_discount      BOOLEAN NOT NULL DEFAULT false;

-- 2. 플랜별 월간 매칭 한도 함수
CREATE OR REPLACE FUNCTION get_monthly_limit(tier TEXT)
RETURNS INT LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE tier
    WHEN 'FREE'   THEN 10
    WHEN 'SILVER' THEN 999999   -- 무제한 (큰 수로 처리)
    WHEN 'GOLD'   THEN 999999
    ELSE 10
  END;
$$;

-- 3. 매칭 시 한도 체크 + 카운트 증가 함수
--    collection_requests INSERT 전에 호출
CREATE OR REPLACE FUNCTION check_and_increment_match(adv_id UUID)
RETURNS JSONB LANGUAGE plpgsql AS $$
DECLARE
  adv RECORD;
  limit_val INT;
  current_month DATE := DATE_TRUNC('month', CURRENT_DATE);
BEGIN
  SELECT * INTO adv FROM public.advertiser WHERE id = adv_id FOR UPDATE;

  -- 월이 바뀌었으면 카운터 리셋
  IF adv.match_reset_at < current_month THEN
    UPDATE public.advertiser
      SET monthly_match_count = 0, match_reset_at = current_month
      WHERE id = adv_id;
    adv.monthly_match_count := 0;
  END IF;

  limit_val := get_monthly_limit(adv.tier);

  -- 한도 초과 체크
  IF adv.monthly_match_count >= limit_val THEN
    RETURN jsonb_build_object(
      'allowed', false,
      'current', adv.monthly_match_count,
      'limit',   limit_val,
      'tier',    adv.tier
    );
  END IF;

  -- 카운터 증가
  UPDATE public.advertiser
    SET monthly_match_count = monthly_match_count + 1
    WHERE id = adv_id;

  RETURN jsonb_build_object(
    'allowed', true,
    'current', adv.monthly_match_count + 1,
    'limit',   limit_val,
    'tier',    adv.tier
  );
END;
$$;

-- 4. 업체 통계 뷰 (대시보드용)
CREATE OR REPLACE VIEW public.advertiser_stats AS
SELECT
  a.id,
  a.business_name,
  a.tier,
  a.is_approved,
  a.monthly_match_count,
  get_monthly_limit(a.tier)                              AS monthly_limit,
  ROUND(a.monthly_match_count::NUMERIC
        / NULLIF(get_monthly_limit(a.tier), 0) * 100, 1) AS usage_pct,
  a.subscribed_until,
  a.yearly_discount,
  COUNT(cr.id)                                           AS total_matches,
  COUNT(CASE WHEN cr.status = 'COMPLETED' THEN 1 END)   AS completed_matches,
  COUNT(CASE WHEN cr.created_at >= DATE_TRUNC('month', NOW()) THEN 1 END)
                                                         AS this_month_matches,
  CASE a.tier
    WHEN 'GOLD'   THEN 99000
    WHEN 'SILVER' THEN 49000
    ELSE 0
  END                                                    AS monthly_fee
FROM public.advertiser a
LEFT JOIN public.collection_requests cr ON cr.advertiser_id = a.id
GROUP BY a.id, a.business_name, a.tier, a.is_approved,
         a.monthly_match_count, a.subscribed_until, a.yearly_discount;

-- 5. 매달 1일 자정 카운터 리셋 (pg_cron)
-- SELECT cron.schedule('reset-monthly-match-count', '0 0 1 * *', $$
--   UPDATE public.advertiser
--   SET monthly_match_count = 0, match_reset_at = CURRENT_DATE;
-- $$);

-- ================================================================
-- 완료!
-- ================================================================
