/**
 * 카카오 알림톡 클라이언트 — Solapi 공식 SDK 사용
 *
 * 설정 순서:
 * 1. business.kakao.com → 카카오 채널 개설 (비즈니스 인증 필요)
 * 2. 알림톡 발신 프로필 등록 → KAKAO_PFID 획득
 * 3. 템플릿 5개 등록 → 카카오 검수 신청 (1~3일 소요)
 * 4. solapi.com 가입 → API Key/Secret 발급
 * 5. .env.local 에 환경변수 추가
 */

type TemplateId =
  | 'COLLECTION_CONFIRM'   // 수거 신청 완료
  | 'WEEKLY_SCHEDULE'      // 주간 분리수거 일정
  | 'SEASONAL_CLEANUP'     // 계절 정리 알림
  | 'BIN_FULL'             // 단골 수거함 만차
  | 'MONTHLY_REPORT';      // 월간 에코 리포트

interface NotifyPayload {
  to: string;
  templateId: TemplateId;
  variables: Record<string, string>;
}

interface NotifyResult {
  success: boolean;
  error?: string;
}

// 서버 엔드포인트 호출
async function sendKakaoNotify(payload: NotifyPayload): Promise<NotifyResult> {
  try {
    const res = await fetch('/api/notify/kakao', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) return { success: false, error: data.error };
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err?.message };
  }
}

// ─────────────────────────────────────────
// 시나리오별 편의 함수
// ─────────────────────────────────────────

/** 1. 수거 신청 완료 — 신청 직후 즉시 발송 */
export async function notifyCollectionConfirm(params: {
  phone: string;
  requestId: string;
  advertiserName: string;
  advertiserPhone: string;
  address: string;
}) {
  return sendKakaoNotify({
    to: params.phone,
    templateId: 'COLLECTION_CONFIRM',
    variables: {
      requestId:       params.requestId,
      advertiserName:  params.advertiserName,
      advertiserPhone: params.advertiserPhone,
      address:         params.address,
    },
  });
}

/** 2. 주간 분리수거 일정 — 매주 월요일 08:00 */
export async function notifyWeeklySchedule(params: {
  phone: string;
  district: string;
  plastic: string;
  paper: string;
  glass: string;
  todayType: string;
}) {
  return sendKakaoNotify({
    to: params.phone,
    templateId: 'WEEKLY_SCHEDULE',
    variables: {
      district:  params.district,
      plastic:   params.plastic,
      paper:     params.paper,
      glass:     params.glass,
      todayType: params.todayType,
    },
  });
}

/** 3. 계절 정리 알림 — 3월·9월 초 */
export async function notifySeasonalCleanup(params: {
  phone: string;
  season: '봄맞이' | '가을맞이';
}) {
  return sendKakaoNotify({
    to: params.phone,
    templateId: 'SEASONAL_CLEANUP',
    variables: { season: params.season },
  });
}

/** 4. 단골 수거함 만차 알림 */
export async function notifyBinFull(params: {
  phone: string;
  address: string;
  near1: string;
  near2: string;
}) {
  return sendKakaoNotify({
    to: params.phone,
    templateId: 'BIN_FULL',
    variables: {
      address: params.address,
      near1:   params.near1,
      near2:   params.near2,
    },
  });
}

/** 5. 월간 에코 리포트 — 매월 1일 */
export async function notifyMonthlyReport(params: {
  phone: string;
  name: string;
  month: string;
  collections: string;
  co2: string;
  score: string;
  rank: string;
}) {
  return sendKakaoNotify({
    to: params.phone,
    templateId: 'MONTHLY_REPORT',
    variables: {
      name:        params.name,
      month:       params.month,
      collections: params.collections,
      co2:         params.co2,
      score:       params.score,
      rank:        params.rank,
    },
  });
}
