-- ==========================================
-- 대한민국 의류수거함 지도 (Clothing Collection App)
-- Supabase 초기화 SQL 스크립트
-- ==========================================

-- 1. 수거함 위치 데이터 (ClothingBin)
CREATE TABLE public.clothing_bin (
    id SERIAL PRIMARY KEY,
    address TEXT NOT NULL,
    city TEXT NOT NULL,
    district TEXT NOT NULL,
    neighborhood TEXT,
    lat DOUBLE PRECISION NOT NULL,
    lng DOUBLE PRECISION NOT NULL,
    org TEXT,
    status TEXT NOT NULL DEFAULT 'NORMAL',
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 유니크 인덱스 생성 (중복 데이터 방지)
CREATE UNIQUE INDEX clothing_bin_address_lat_lng_key ON public.clothing_bin(address, lat, lng);
-- 검색용 인덱스 생성 (지역/동 기반 쿼리 최적화)
CREATE INDEX clothing_bin_district_neighborhood_idx ON public.clothing_bin(district, neighborhood);

-- ==========================================
-- 2. 수거 업체 데이터 (Advertiser)
CREATE TABLE public.advertiser (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID, -- auth.users(id) 매핑용 (해당 회원이 파트너일 경우)
    business_name TEXT NOT NULL,
    owner_phone TEXT NOT NULL,
    owner_email TEXT, -- 관리자가 업체 등록 시 입력 또는 파트너 매핑용
    service_areas TEXT[] NOT NULL DEFAULT '{}',
    is_approved BOOLEAN NOT NULL DEFAULT FALSE,
    tier TEXT NOT NULL DEFAULT 'FREE', -- FREE, SILVER, GOLD
    lat DOUBLE PRECISION,
    lng DOUBLE PRECISION,
    contact_phone TEXT, -- 고객에게 노출될 수 있는 수거 신청 번호
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ==========================================
-- 3. 전화 수신 클릭 로그 데이터 (PhoneClickLog)
CREATE TABLE public.phone_click_log (
    id SERIAL PRIMARY KEY,
    advertiser_id UUID NOT NULL REFERENCES public.advertiser(id) ON DELETE CASCADE,
    user_id UUID, -- 로그인하지 않은 사용자도 클릭 가능하므로 NULL 허용
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ==========================================
-- 4. 광고 캠페인 데이터 (AdCampaign)
CREATE TABLE public.ad_campaign (
    id SERIAL PRIMARY KEY,
    advertiser_id UUID NOT NULL REFERENCES public.advertiser(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    banner_url TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    start_date TIMESTAMP WITH TIME ZONE NOT NULL,
    end_date TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 성능 최적화: 광고주 ID 기반 검색 인덱스
CREATE INDEX ad_campaign_advertiser_id_idx ON public.ad_campaign(advertiser_id);

-- ==========================================
-- 4. 시스템 설정 (SystemConfig)
CREATE TABLE public.system_config (
    id SERIAL PRIMARY KEY,
    is_payment_active BOOLEAN NOT NULL DEFAULT FALSE,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 시스템 설정 초기 데이터 세팅 (한 개의 row만 존재하도록 설정)
INSERT INTO public.system_config (id, is_payment_active) 
VALUES (1, false) 
ON CONFLICT (id) DO NOTHING;

-- ==========================================
-- 5. 단골 수거함 (User Favorites)
CREATE TABLE public.user_favorites (
    id SERIAL PRIMARY KEY,
    user_id UUID NOT NULL, -- auth.users 참조 (foreign key 제약조건은 유연하게 처리)
    bin_id TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, bin_id)
);
CREATE INDEX user_favorites_user_id_idx ON public.user_favorites(user_id);

-- clothing_bin: 익명 읽기 허용, 쓰기는 비활성화
ALTER TABLE public.clothing_bin DISABLE ROW LEVEL SECURITY;

-- ==========================================
-- RLS 정책: advertiser
-- ==========================================
ALTER TABLE public.advertiser ENABLE ROW LEVEL SECURITY;

-- 누구나 승인된 업체 조회 가능 (지도·매칭용)
DROP POLICY IF EXISTS "Anyone can read approved advertisers" ON public.advertiser;
CREATE POLICY "Anyone can read approved advertisers"
  ON public.advertiser FOR SELECT
  USING (is_approved = true);

-- 업체 본인은 미승인 상태여도 자기 행 조회 가능 (대시보드용)
DROP POLICY IF EXISTS "Owner can read own advertiser" ON public.advertiser;
CREATE POLICY "Owner can read own advertiser"
  ON public.advertiser FOR SELECT
  USING (owner_email = auth.jwt()->>'email');

-- 업체 본인만 수정 가능
DROP POLICY IF EXISTS "Owner can update own advertiser" ON public.advertiser;
CREATE POLICY "Owner can update own advertiser"
  ON public.advertiser FOR UPDATE
  USING (owner_email = auth.jwt()->>'email');

-- 누구나 파트너 신청 가능 (INSERT)
DROP POLICY IF EXISTS "Anyone can register advertiser" ON public.advertiser;
CREATE POLICY "Anyone can register advertiser"
  ON public.advertiser FOR INSERT
  WITH CHECK (true);

-- 관리자 전체 접근 (이메일 목록으로 관리)
DROP POLICY IF EXISTS "Admin full access on advertiser" ON public.advertiser;
CREATE POLICY "Admin full access on advertiser"
  ON public.advertiser FOR ALL
  USING (
    auth.jwt()->>'email' IN (
      'weonsun.lee@gmail.com',
      'algange.lee@gmail.com'
    )
  );

