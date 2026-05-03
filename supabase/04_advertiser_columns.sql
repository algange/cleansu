-- advertiser 테이블 추가 컬럼 (02_monetization 실행 후 필요시 실행)
ALTER TABLE public.advertiser
  ADD COLUMN IF NOT EXISTS owner_name TEXT,
  ADD COLUMN IF NOT EXISTS business_number TEXT,
  ADD COLUMN IF NOT EXISTS business_address TEXT,
  ADD COLUMN IF NOT EXISTS description TEXT,
  ADD COLUMN IF NOT EXISTS profile_image_url TEXT;
