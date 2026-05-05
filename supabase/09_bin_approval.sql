-- ================================================================
-- 수거함 제보 승인 시스템
-- ================================================================

-- clothing_bin 테이블에 승인 컬럼 추가
ALTER TABLE public.clothing_bin
  ADD COLUMN IF NOT EXISTS created_at     TIMESTAMPTZ DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS is_approved    BOOLEAN   NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS reported_by    UUID      REFERENCES auth.users(id),
  ADD COLUMN IF NOT EXISTS approved_at    TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS reject_reason  TEXT;

-- 기존 데이터의 created_at을 updated_at으로 채움
UPDATE public.clothing_bin SET created_at = updated_at WHERE created_at IS NULL;

-- 기존 사용자 제보 수거함을 미승인 상태로 변경
UPDATE public.clothing_bin
SET is_approved = false
WHERE org LIKE '%(제보)%' AND is_approved = true;

-- 인덱스
CREATE INDEX IF NOT EXISTS clothing_bin_approval_idx ON public.clothing_bin(is_approved, id DESC);
CREATE INDEX IF NOT EXISTS clothing_bin_city_idx ON public.clothing_bin(city, is_approved);

-- 지역별 집계 RPC (클라이언트 row limit 우회)
CREATE OR REPLACE FUNCTION get_bin_region_stats()
RETURNS TABLE(city TEXT, approved BIGINT, pending BIGINT, total BIGINT)
LANGUAGE sql SECURITY DEFINER AS $$
  SELECT
    city,
    COUNT(*) FILTER (WHERE is_approved = true)  AS approved,
    COUNT(*) FILTER (WHERE is_approved = false) AS pending,
    COUNT(*)                                    AS total
  FROM public.clothing_bin
  GROUP BY city
  ORDER BY total DESC;
$$;

-- 상태별 집계 RPC
CREATE OR REPLACE FUNCTION get_bin_status_stats()
RETURNS TABLE(status TEXT, cnt BIGINT)
LANGUAGE sql SECURITY DEFINER AS $$
  SELECT status, COUNT(*) as cnt
  FROM public.clothing_bin
  WHERE is_approved = true
  GROUP BY status;
$$;
