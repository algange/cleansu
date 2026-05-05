-- ================================================================
-- 클린수거함 수익화 스키마 추가 패치
-- Supabase SQL Editor에서 순서대로 실행하세요
-- ================================================================

-- 1. collection_requests 테이블 생성 (없으면)
CREATE TABLE IF NOT EXISTS public.collection_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    advertiser_id UUID REFERENCES public.advertiser(id) ON DELETE SET NULL,
    user_id UUID,
    customer_name TEXT,
    customer_phone TEXT NOT NULL,
    address TEXT NOT NULL,
    details TEXT,
    images TEXT[] DEFAULT '{}',
    status TEXT NOT NULL DEFAULT 'PENDING',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 빠른 조회를 위한 인덱스
CREATE INDEX IF NOT EXISTS collection_requests_status_idx ON public.collection_requests(status);
CREATE INDEX IF NOT EXISTS collection_requests_advertiser_idx ON public.collection_requests(advertiser_id);
CREATE INDEX IF NOT EXISTS collection_requests_created_idx ON public.collection_requests(created_at DESC);

-- 2. advertiser 테이블 컬럼 보완
ALTER TABLE public.advertiser
  ADD COLUMN IF NOT EXISTS owner_name TEXT,
  ADD COLUMN IF NOT EXISTS description TEXT,
  ADD COLUMN IF NOT EXISTS profile_image_url TEXT;

-- 서비스 지역 배열 GIN 인덱스 (contains 검색 성능 향상)
CREATE INDEX IF NOT EXISTS advertiser_service_areas_gin ON public.advertiser USING GIN(service_areas);
CREATE INDEX IF NOT EXISTS advertiser_approved_tier_idx ON public.advertiser(is_approved, tier DESC);

-- 3. 수익 트래킹 테이블 (월별 매칭 수 집계용)
CREATE TABLE IF NOT EXISTS public.match_logs (
    id SERIAL PRIMARY KEY,
    advertiser_id UUID NOT NULL REFERENCES public.advertiser(id) ON DELETE CASCADE,
    request_id UUID REFERENCES public.collection_requests(id) ON DELETE SET NULL,
    matched_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS match_logs_advertiser_month_idx ON public.match_logs(advertiser_id, matched_at);

-- 4. 이미지 스토리지 버킷 (이미 있으면 무시)
INSERT INTO storage.buckets (id, name, public)
VALUES ('collection_images', 'collection_images', true)
ON CONFLICT (id) DO NOTHING;

-- 스토리지 정책
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE policyname = 'Public read collection images'
  ) THEN
    CREATE POLICY "Public read collection images"
      ON storage.objects FOR SELECT
      USING (bucket_id = 'collection_images');
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE policyname = 'Authenticated upload collection images'
  ) THEN
    CREATE POLICY "Authenticated upload collection images"
      ON storage.objects FOR INSERT
      WITH CHECK (bucket_id = 'collection_images');
  END IF;
END $$;

-- 5. RLS 정책 (collection_requests)
ALTER TABLE public.collection_requests ENABLE ROW LEVEL SECURITY;

-- 본인 신청 조회
DROP POLICY IF EXISTS "Users can view own requests" ON public.collection_requests;
CREATE POLICY "Users can view own requests"
  ON public.collection_requests FOR SELECT
  USING (auth.uid() = user_id);

-- 누구나 신청 가능 (로그인 필수)
DROP POLICY IF EXISTS "Authenticated users can insert requests" ON public.collection_requests;
CREATE POLICY "Authenticated users can insert requests"
  ON public.collection_requests FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- 광고주는 자신에게 매칭된 신청 조회 가능
DROP POLICY IF EXISTS "Advertisers can view matched requests" ON public.collection_requests;
CREATE POLICY "Advertisers can view matched requests"
  ON public.collection_requests FOR SELECT
  USING (
    advertiser_id IN (
      SELECT id FROM public.advertiser WHERE user_id = auth.uid()
    )
  );

-- 6. 관리자 뷰 (수익 현황)
CREATE OR REPLACE VIEW public.revenue_summary AS
SELECT
  a.id,
  a.business_name,
  a.tier,
  a.is_approved,
  COUNT(cr.id) AS total_requests,
  COUNT(CASE WHEN cr.status = 'COMPLETED' THEN 1 END) AS completed_requests,
  COUNT(CASE WHEN cr.created_at >= date_trunc('month', NOW()) THEN 1 END) AS this_month_requests,
  CASE a.tier
    WHEN 'GOLD'   THEN 99000
    WHEN 'SILVER' THEN 49000
    ELSE 0
  END AS monthly_fee
FROM public.advertiser a
LEFT JOIN public.collection_requests cr ON cr.advertiser_id = a.id
GROUP BY a.id, a.business_name, a.tier, a.is_approved;

-- 7. 샘플 데이터 (테스트용 - 실제 운영 시 삭제)
-- 아래 주석을 해제하면 테스트 업체가 등록됩니다
/*
INSERT INTO public.advertiser (business_name, owner_phone, owner_email, contact_phone, service_areas, is_approved, tier, description)
VALUES
  ('강남 환경 수거', '010-1234-5678', 'test1@example.com', '02-1234-5678', ARRAY['강남구','서초구','강남구','서울 강남구','서울 서초구'], true, 'GOLD', '당일 수거 가능, 대형 폐기물 포함'),
  ('서울 헌옷 수거', '010-9876-5432', 'test2@example.com', '010-9876-5432', ARRAY['마포구','용산구','서울 마포구','서울 용산구'], true, 'SILVER', '친환경 재활용 전문'),
  ('경기 리사이클', '010-5555-1234', 'test3@example.com', '031-555-1234', ARRAY['수원시','성남시','경기 수원시','경기 성남시'], true, 'FREE', '수원/성남 지역 무료 수거')
ON CONFLICT DO NOTHING;
*/

-- ================================================================
-- 완료! 위 SQL을 실행하면 수익화 인프라가 모두 갖춰집니다.
-- ================================================================
