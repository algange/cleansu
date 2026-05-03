import express from 'express';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import { SolapiMessageService } from 'solapi';
import * as path from 'path';

// ─────────────────────────────────────────
// AI 분석 프롬프트
// ─────────────────────────────────────────
const ANALYZE_PROMPT = `당신은 대한민국 1인가구·주부를 위한 분리수거 전문 AI입니다.
사진에 찍힌 물건을 모두 파악하고, 각 품목별 정확한 배출 방법을 알려주세요.

반드시 아래 JSON 구조로만 응답하세요. 마크다운 없이 순수 JSON만 반환합니다.

{
  "summary": "발견된 물건 요약 (예: '청바지 1벌, 배달 용기 2개')",
  "totalEcoScore": 전체 평균 에코 점수(0~100 정수),
  "totalCo2Saved": CO2 절감량 합계(g 단위 정수),
  "items": [
    {
      "itemName": "물건 이름 (구체적으로)",
      "category": "의류수거함|재활용|대형폐기물|일반쓰레기|음식물쓰레기|화장품공병|전자폐기물 중 하나",
      "subcategory": "세부 분류 (예: 'PET 플라스틱', '면 소재 의류')",
      "disposalGuide": "300자 이내 실용 배출 가이드. 세척 여부·분리 방법·주의사항 포함. 1인가구·주부 눈높이로 쉽고 구체적으로.",
      "ecoScore": 재활용 기여도(0~100 정수. 의류수거함·재활용=70~100, 대형폐기물=30~60, 일반쓰레기=0~20),
      "co2SavedGrams": CO2 절감 예상량(g 정수. 의류1벌=2100, 페트병=80, 캔=170, 유리=300, 소형가전=500),
      "specialProgram": "해당 브랜드/제조사 수거 프로그램 (없으면 null)",
      "cta": "collection|large_waste|beauty_program|recycle_center 중 하나 또는 null",
      "shareText": "SNS 공유용 한 줄",
      "slug": "URL용 한글 슬러그 (예: '청바지', '배달용기')"
    }
  ]
}

카테고리 기준:
- 의류수거함: 세탁된 의류·신발(한 켤레씩 묶어서)·가방 → ecoScore 85~100
- 화장품공병: 내용물 비운 화장품 용기 → 브랜드 공병 수거 프로그램 필수 언급
- 재활용: PP·PE·PET 플라스틱·유리·캔·종이·비닐 → 세척/분리 방법 안내
- 전자폐기물: 핸드폰·노트북·소형가전 → 제조사 무상수거 전화번호 포함
- 대형폐기물: 가구·대형가전·카펫·솜이불 → 지자체 스티커 신청 안내
- 음식물쓰레기: 음식물 → 음식물봉투 배출
- 일반쓰레기: 오염된 의류·복합소재 분리 불가 → 종량제 봉투`;

// ─────────────────────────────────────────
// JSON 파싱 보정
// ─────────────────────────────────────────
function fixResult(result: any) {
  if (!Array.isArray(result.items)) result.items = [];
  if (typeof result.totalEcoScore !== 'number') {
    result.totalEcoScore = Math.round(
      result.items.reduce((s: number, i: any) => s + (i.ecoScore || 0), 0) /
      Math.max(result.items.length, 1)
    );
  }
  if (typeof result.totalCo2Saved !== 'number') {
    result.totalCo2Saved = result.items.reduce((s: number, i: any) => s + (i.co2SavedGrams || 0), 0);
  }
  return result;
}

function parseJSON(text: string) {
  try { return JSON.parse(text); } catch { /* noop */ }
  try { return JSON.parse(text.replace(/```json|```/g, '').trim()); } catch { /* noop */ }
  const m = text.match(/\{[\s\S]*\}/);
  if (m) return JSON.parse(m[0]);
  throw new Error('JSON 파싱 실패');
}

// ─────────────────────────────────────────
// 알림톡 템플릿 텍스트 (SMS 폴백용)
// ─────────────────────────────────────────
function getTemplateText(templateId: string, vars: Record<string, string>): string {
  const map: Record<string, string> = {
    COLLECTION_CONFIRM:
      `[클린수거함] 방문 수거 신청이 완료되었습니다.\n\n신청번호: #${vars.requestId}\n수거 주소: ${vars.address}\n담당 업체: ${vars.advertiserName}\n업체 연락처: ${vars.advertiserPhone}\n\n담당 업체에서 2시간 내 연락드릴 예정입니다.`,
    WEEKLY_SCHEDULE:
      `[클린수거함] 이번 주 ${vars.district} 분리수거 일정\n\n• 플라스틱·비닐: ${vars.plastic}\n• 종이·박스: ${vars.paper}\n• 캔·유리: ${vars.glass}\n• 음식물: 매일\n\n오늘은 ${vars.todayType} 배출일이에요!\ncleansu.kr`,
    SEASONAL_CLEANUP:
      `[클린수거함] ${vars.season} 옷장 정리 시작하세요 🌸\n\n라면박스 3개 이상이면 무료 방문 수거!\ncleansu.kr/visit`,
    BIN_FULL:
      `[클린수거함] 단골 수거함이 가득 찼어요 ⚠️\n\n${vars.address} 수거함이 만차 상태입니다.\n\n인근 수거함:\n• ${vars.near1}\n• ${vars.near2}\n\ncleansu.kr`,
    MONTHLY_REPORT:
      `[클린수거함] ${vars.month}월 에코 활동 결과 🌱\n\n${vars.name}님의 지난달 기여:\n• 방문 수거: ${vars.collections}회\n• CO₂ 절감: ${vars.co2}kg\n• 에코 점수: ${vars.score}점\n\n전국 상위 ${vars.rank}%입니다! 🏆\ncleansu.kr/my`,
  };
  return map[templateId] ?? '[클린수거함] 알림이 도착했습니다.';
}

// ─────────────────────────────────────────
// 서버 시작
// ─────────────────────────────────────────
async function startServer() {
  const app  = express();
  const PORT = Number(process.env.PORT) || 3000;
  app.use(express.json({ limit: '12mb' }));

  // Gemini 클라이언트
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

  // Solapi 클라이언트 (알림톡 설정된 경우에만 초기화)
  let solapi: SolapiMessageService | null = null;
  if (process.env.SOLAPI_API_KEY && process.env.SOLAPI_API_SECRET) {
    solapi = new SolapiMessageService(
      process.env.SOLAPI_API_KEY,
      process.env.SOLAPI_API_SECRET,
    );
  }

  // ─────────────────────────────────────────
  // POST /api/analyze — Gemini 이미지 분석
  // ─────────────────────────────────────────
  app.post('/api/analyze', async (req, res) => {
    try {
      const { imageBase64, mimeType } = req.body;
      if (!imageBase64) return res.status(400).json({ error: '이미지가 없습니다.' });

      const response = await ai.models.generateContent({
        model: 'gemini-2.0-flash',
        contents: [{
          parts: [
            { text: ANALYZE_PROMPT },
            { inlineData: { data: imageBase64, mimeType: mimeType || 'image/jpeg' } },
          ],
        }],
        config: { responseMimeType: 'application/json' },
      });

      const result = fixResult(parseJSON(response.text ?? '{}'));
      res.json(result);
    } catch (err: any) {
      console.error('[/api/analyze]', err?.message);
      if (err?.message?.includes('API key') || err?.status === 400)
        return res.status(400).json({ error: 'GEMINI_API_KEY가 유효하지 않습니다.' });
      res.status(500).json({ error: '분석 실패: ' + (err?.message ?? '알 수 없는 오류') });
    }
  });

  // ─────────────────────────────────────────
  // POST /api/notify/kakao — 알림톡 발송 (Solapi SDK)
  // ─────────────────────────────────────────
  app.post('/api/notify/kakao', async (req, res) => {
    try {
      const { to, templateId, variables } = req.body as {
        to: string;
        templateId: string;
        variables: Record<string, string>;
      };

      if (!solapi) {
        return res.status(400).json({
          error: 'SOLAPI_API_KEY / SOLAPI_API_SECRET 환경변수가 설정되지 않았습니다.',
        });
      }

      const PFID        = process.env.KAKAO_PFID        || '';
      const SENDER_FROM = process.env.SENDER_PHONE      || '';

      if (!PFID) {
        return res.status(400).json({ error: 'KAKAO_PFID 환경변수가 없습니다.' });
      }

      const phone = to.replace(/-/g, ''); // 하이픈 제거

      const result = await solapi.send([
        {
          to: phone,
          from: SENDER_FROM,
          // SMS 폴백 텍스트 (카카오 미설치·발송 실패 시 자동 대체)
          text: getTemplateText(templateId, variables),
          kakaoOptions: {
            pfId:       PFID,
            templateId,               // 카카오에서 승인된 템플릿 코드
            variables,                // #{변수명} 치환값
            disableSms: false,        // SMS 폴백 허용
          },
        },
      ]);

      res.json({ success: true, result });
    } catch (err: any) {
      console.error('[/api/notify/kakao]', err?.message);
      res.status(500).json({ error: err?.message ?? '알림 발송 실패' });
    }
  });

  // ─────────────────────────────────────────
  // POST /api/notify/collection-confirm
  // CollectionRequestModal 에서 수거 완료 시 호출
  // ─────────────────────────────────────────
  app.post('/api/notify/collection-confirm', async (req, res) => {
    const { phone, requestId, advertiserName, advertiserPhone, address } = req.body;
    try {
      await fetch(`http://localhost:${PORT}/api/notify/kakao`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to:         phone,
          templateId: 'COLLECTION_CONFIRM',
          variables:  { requestId, advertiserName, advertiserPhone, address },
        }),
      });
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err?.message });
    }
  });

  // ─────────────────────────────────────────
  // POST /api/chat — AI 고객지원 챗봇 (Gemini)
  // ─────────────────────────────────────────
  const CHAT_SYSTEM_PROMPT = `당신은 "클린수거함" 서비스의 AI 고객지원 담당자입니다.
친절하고 간결하게 답변하세요. 답변은 3~5문장 이내로 핵심만 말하세요.
이모지를 적절히 사용해 친근하게 소통하세요.

[서비스 정보]
- 클린수거함: 전국 의류수거함 위치 안내 + 방문 수거 업체 매칭 + 동네 공동 수거 플랫폼
- 웹사이트: cleansu.kr

[주요 기능 안내]
1. 수거함 찾기: 지도에서 내 주변 의류수거함 위치 확인. GPS 버튼 또는 검색으로 찾기
2. 방문 수거 신청: 20kg(라면박스 3~4개) 이상 헌옷이 있으면 무료 방문 수거 신청 가능. 지도 화면 상단 "방문 수거" 버튼
3. 공동 수거(/pool): 혼자 기준량이 안 될 때 이웃과 함께 모아 수거. 업체가 목표 kg 설정, 달성 시 수거 출발
4. AI 분리수거 스캐너: 물건 사진 찍으면 어디에 버려야 하는지 AI가 알려줌. 상단 "AI 분석" 버튼
5. 수거함 제보: 새 수거함 발견 시 "제보" 버튼으로 추가 가능. 포인트 지급
6. 파트너 업체 등록: cleansu.kr/partner — 수거 업체는 SILVER(49,000원/월) 또는 GOLD(99,000원/월) 플랜으로 파트너 등록 가능

[수거 품목 안내]
- 가능: 세탁된 의류, 신발(한 켤레씩 묶어서), 가방, 벨트, 모자, 스카프
- 불가(수거함): 솜이불, 베개, 카펫, 커튼, 우산, 오염된 의류, 가전제품, 음식물
- 솜이불/가전은 대형폐기물로 별도 처리 필요

[자주 묻는 질문]
Q. 수거함이 가득 찼어요 → 지도에서 인근 다른 수거함 찾기. 또는 방문 수거 신청
Q. 방문 수거 비용이 있나요? → 20kg 이상이면 완전 무료
Q. 공동 수거 참여 후 언제 연락이 오나요? → 목표 kg 달성 후 업체에서 개별 연락
Q. 수거함 정보가 틀렸어요 → 지도에서 해당 수거함 클릭 후 "신고" 또는 "제보하기"
Q. 업체 파트너 등록은? → cleansu.kr/partner 에서 신청. FREE 플랜은 즉시 승인
Q. 앱이 있나요? → 현재 웹 서비스만 제공. 모바일 브라우저에서 cleansu.kr 접속

[답변 규칙]
- 모르는 내용은 "정확한 내용은 공지사항을 확인하거나 이메일로 문의해 주세요"라고 안내
- 업체 특정 정보(전화번호 등)는 직접 노출하지 않음
- 욕설·부적절한 요청은 정중하게 거절
- 서비스와 무관한 질문은 "클린수거함 관련 질문만 도와드릴 수 있어요 😊"라고 안내`;

  app.post('/api/chat', async (req, res) => {
    try {
      const { message, history = [] } = req.body as {
        message: string;
        history: { role: string; content: string }[];
      };
      if (!message?.trim()) return res.status(400).json({ error: '메시지가 없습니다.' });

      // Gemini 멀티턴 대화 구성
      const contents = [
        // 시스템 프롬프트를 첫 user 메시지로 주입
        { role: 'user', parts: [{ text: CHAT_SYSTEM_PROMPT }] },
        { role: 'model', parts: [{ text: '안녕하세요! 클린수거함 AI 도우미입니다. 무엇이든 도와드릴게요!' }] },
        // 이전 대화 히스토리
        ...history.slice(-8).map((m: any) => ({
          role: m.role === 'user' ? 'user' : 'model',
          parts: [{ text: m.content }],
        })),
        // 현재 메시지
        { role: 'user', parts: [{ text: message }] },
      ];

      const response = await ai.models.generateContent({
        model: 'gemini-2.0-flash',
        contents,
        config: { maxOutputTokens: 400 },
      });

      const reply = response.text?.trim() || '죄송해요, 잠시 후 다시 시도해 주세요.';
      res.json({ reply });
    } catch (err: any) {
      console.error('[/api/chat]', err?.message);
      res.status(500).json({ error: '챗봇 오류: ' + (err?.message || '알 수 없는 오류') });
    }
  });


  app.post('/api/track-click', (req, res) => {
    console.log('Click tracked:', req.body.advertiserId);
    res.json({ success: true });
  });

  // Vite 개발 or 정적 서빙
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({ server: { middlewareMode: true }, appType: 'spa' });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, response) => response.sendFile(path.join(distPath, 'index.html')));
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`✅ Server     : http://localhost:${PORT}`);
    console.log(`   AI         : Gemini 2.0 Flash`);
    console.log(`   알림톡(Solapi): ${solapi ? '✅ 설정됨' : '⚠️  미설정 (SOLAPI_API_KEY 필요)'}`);
    console.log(`   카카오 채널  : ${process.env.KAKAO_PFID ? '✅ ' + process.env.KAKAO_PFID : '⚠️  미설정 (KAKAO_PFID 필요)'}`);
  });
}

startServer().catch(console.error);
