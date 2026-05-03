# 클린수거함 (Cleansu) v1.5 — Claude Code 가이드

## 빠른 시작
```bash
npm install
cp .env.example .env.local   # 환경변수 입력
npm run dev                   # http://localhost:3000
npm run sitemap               # public/sitemap.xml (~300개 URL)
npm run build && npm start    # 프로덕션
```

## 환경변수 (.env.local)
| 변수 | 필수 | 설명 |
|------|------|------|
| VITE_SUPABASE_URL | ✅ | Supabase 프로젝트 URL |
| VITE_SUPABASE_ANON_KEY | ✅ | Supabase Anon Key |
| VITE_KAKAO_MAP_API_KEY | ✅ | 카카오 지도 JS 키 |
| GEMINI_API_KEY | ✅ | Gemini AI 키 (aistudio.google.com) |
| KAKAO_PFID | 선택 | 카카오 채널 pfId |
| SENDER_PHONE | 선택 | SMS 발신 번호 |
| SOLAPI_API_KEY | 선택 | 솔라피 API Key |
| SOLAPI_API_SECRET | 선택 | 솔라피 API Secret |

## 전체 라우트
| 경로 | 파일 |
|------|------|
| `/` | MapUI — 메인 지도 |
| `/bins/:city/:district` | RegionPage — SEO 지역 |
| `/recycle/:slug` | RecyclePage — AI 결과 공유 |
| `/calendar/:city/:district` | CalendarPage — 분리수거 달력 |
| `/quiz` | QuizPage — 퀴즈 |
| `/guide/*` (10개) | 가이드 콘텐츠 |
| `/privacy` `/terms` | 법적 문서 |
| `/partner` | 파트너 가입 |
| `/admin` | 관리자 |

## AI 스캐너 (Gemini 2.0 Flash)
- 비용: $0.075/1M tokens (Claude 대비 ~40배 저렴)
- 무료: 분당 15회 / 일 1,500회
- 엔드포인트: POST /api/analyze

## 카카오 알림톡 (Solapi SDK v6)

### 사용 라이브러리
`solapi` 공식 npm 패키지 v6.0.1
HMAC 인증을 SDK가 자동 처리 — 직접 서명 계산 불필요

### 서버 발송 예시
```ts
// server.ts 내 solapi 클라이언트로 직접 발송
const result = await solapi.send([{
  to: '01012345678',
  from: process.env.SENDER_PHONE,
  text: 'SMS 폴백 텍스트',
  kakaoOptions: {
    pfId: process.env.KAKAO_PFID,
    templateId: 'COLLECTION_CONFIRM',   // 카카오 승인 템플릿 코드
    variables: { requestId: '001', ... },
    disableSms: false,                  // SMS 폴백 허용
  },
}]);
```

### 프론트엔드 발송 예시
```ts
import { notifyCollectionConfirm } from '../../lib/kakaoNotify';

await notifyCollectionConfirm({
  phone:          '01012345678',
  requestId:      reqData.id,
  advertiserName: matched.business_name,
  advertiserPhone: matched.contact_phone,
  address:        address,
});
```

### 알림 시나리오 5가지
| 시나리오 | 발송 시점 | 함수 |
|----------|----------|------|
| 수거 신청 완료 | 즉시 | `notifyCollectionConfirm()` |
| 주간 분리수거 일정 | 월요일 08:00 | `notifyWeeklySchedule()` |
| 계절 정리 알림 | 3월·9월 초 | `notifySeasonalCleanup()` |
| 단골 수거함 만차 | 실시간 | `notifyBinFull()` |
| 월간 에코 리포트 | 매월 1일 | `notifyMonthlyReport()` |

### 카카오 템플릿 코드 (카카오 검수 신청 시 사용)
- `COLLECTION_CONFIRM`
- `WEEKLY_SCHEDULE`
- `SEASONAL_CLEANUP`
- `BIN_FULL`
- `MONTHLY_REPORT`

## Supabase 초기화 순서
```
supabase/01_setup.sql
supabase/02_monetization.sql
supabase/03_auth.sql
supabase/04_advertiser_columns.sql
supabase/05_kakao_notify.sql
```

## AdSense 체크리스트
- [x] 콘텐츠 20개+
- [x] 개인정보처리방침 / 이용약관
- [x] robots.txt
- [ ] npm run sitemap → Search Console 등록
- [ ] AdSense Publisher ID 발급 후 index.html 주석 해제

## 수익화
| 채널 | 단가 |
|------|------|
| GOLD 파트너 | ₩99,000/월 |
| SILVER 파트너 | ₩49,000/월 |
| AdSense | MAU 1만 기준 월 2~10만원 |
