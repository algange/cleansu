/**
 * /quiz
 * 분리수거 지식 퀴즈 — 바이럴 + 체류시간 증가 핵심 기능
 * - SNS 점수 공유 → 신규 유입
 * - 퀴즈 후 AI 스캐너 유도
 * - 구글 "분리수거 퀴즈" 검색 유입
 */

import { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { CheckCircle, XCircle, Share2, RotateCcw, ArrowRight, Trophy } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import AdBanner from '../../components/AdBanner';
import EcoPointToast from '../../components/EcoPointToast';
import { awardPoints } from '../../lib/ecoPoints';
import { supabase } from '../../lib/supabase';


interface Question {
  q: string;
  options: string[];
  answer: number;
  explanation: string;
  category: string;
}

const QUESTIONS: Question[] = [
  {
    q: '찢어지고 오염된 옷, 어디에 버려야 할까요?',
    options: ['의류수거함', '재활용 봉투', '종량제 봉투 (일반쓰레기)', '대형폐기물'],
    answer: 2,
    explanation: '오염되거나 찢어진 옷은 의류수거함에 넣으면 안 됩니다. 수거 후 전량 폐기되어 오히려 낭비가 됩니다. 종량제 봉투에 버려 주세요.',
    category: '의류',
  },
  {
    q: '배달 플라스틱 용기, 재활용하려면 어떻게 해야 할까요?',
    options: ['세척 없이 그냥 배출', '내용물만 비우면 OK', '반드시 식기세척기로 세척', '재활용 불가 — 일반쓰레기'],
    answer: 1,
    explanation: '내용물만 비우면 재활용 배출이 가능합니다. 세척은 권장사항이지 필수가 아닙니다. 기름기가 많다면 간단히 행구는 정도면 충분해요.',
    category: '플라스틱',
  },
  {
    q: '솜이불을 버릴 때 올바른 방법은?',
    options: ['의류수거함 투입', '재활용 봉투', '종량제 봉투 (일반쓰레기)', '대형폐기물 스티커 후 배출'],
    answer: 3,
    explanation: '솜이불은 의류수거함 투입 금지 품목입니다. 부피가 크고 분류가 어려워 대형폐기물로 처리해야 합니다. 지자체 스티커를 구매해 배출하세요.',
    category: '이불',
  },
  {
    q: '아이스팩 안 젤(SAP) 내용물은 어디에 버려요?',
    options: ['하수구에 버린다', '음식물쓰레기', '종량제 봉투 (일반쓰레기)', '화학폐기물 수거함'],
    answer: 2,
    explanation: '고흡수성 수지(SAP) 젤은 종량제 봉투에 버려야 합니다. 하수구에 버리면 막힘 사고가 생길 수 있어요. 물 타입 아이스팩은 하수구 배출 OK.',
    category: '아이스팩',
  },
  {
    q: '화장품 공병을 가장 잘 활용하는 방법은?',
    options: ['그냥 일반쓰레기로 배출', '내용물 비운 후 플라스틱 재활용', '브랜드 매장 공병 수거 프로그램 이용', '음식물쓰레기'],
    answer: 2,
    explanation: '이니스프리·아모레퍼시픽 등 많은 브랜드가 공병 수거 프로그램을 운영합니다. 공병 1개당 포인트까지 받을 수 있어 가장 가치 있는 방법이에요.',
    category: '화장품',
  },
  {
    q: '재활용 불가 — 반드시 일반쓰레기(종량제)로 배출해야 하는 것은?',
    options: ['PET 투명 페트병', '스티로폼 (음식 묻은 것)', '신문지', '철 캔'],
    answer: 1,
    explanation: '음식물이 묻은 스티로폼은 재활용이 불가합니다. 깨끗한 스티로폼만 재활용 배출이 가능해요. 오염된 경우 종량제 봉투에 버리세요.',
    category: '스티로폼',
  },
  {
    q: '신발을 의류수거함에 넣을 때 올바른 방법은?',
    options: ['그냥 한 짝씩 넣어도 됨', '한 켤레씩 묶어서 투입', '신발 박스에 담아 투입', '신발은 수거함 투입 불가'],
    answer: 1,
    explanation: '신발은 반드시 한 켤레씩 묶어서 투입해야 합니다. 짝짝이 신발은 분류가 불가능해 폐기됩니다. 끈이나 테이프로 묶어서 넣어 주세요.',
    category: '신발',
  },
  {
    q: '청바지 1벌을 재활용할 때 절감되는 CO₂는?',
    options: ['약 200g', '약 500g', '약 2,100g', '약 10kg'],
    answer: 2,
    explanation: '청바지 1벌 제조에는 물 약 7,500리터와 CO₂ 약 33kg이 소비됩니다. 재활용하면 신규 생산 대비 CO₂ 약 2,100g을 절감할 수 있어요.',
    category: '환경',
  },
  {
    q: '카페 일회용 컵을 재활용하려면?',
    options: ['뚜껑·빨대 포함 그대로 배출', '음료 비우고 뚜껑·빨대 분리 후 투명 플라스틱', '종이컵이므로 종이로 배출', '재활용 불가'],
    answer: 1,
    explanation: '음료를 완전히 비우고, 뚜껑과 빨대를 분리한 뒤 투명 플라스틱으로 배출하면 됩니다. 가볍게 헹구면 더 좋아요.',
    category: '일회용컵',
  },
  {
    q: '낡은 스마트폰, 가장 환경적인 처리 방법은?',
    options: ['일반쓰레기로 배출', '집에 그냥 방치', '제조사 무상 수거 서비스 이용', '매립지에 버림'],
    answer: 2,
    explanation: '삼성·애플 등 제조사는 무상 방문 수거 서비스를 운영합니다. 희소금속(리튬·코발트)을 재활용할 수 있고 개인정보도 안전하게 파기됩니다.',
    category: '전자기기',
  },
];

const GRADE_INFO = [
  { min: 90, label: '분리수거 마스터 🏆', color: '#0F6E56', bg: '#E1F5EE', desc: '완벽합니다! 주변에 알려주세요.' },
  { min: 70, label: '분리수거 고수 🌟', color: '#185FA5', bg: '#E6F1FB', desc: '거의 다 알고 있네요! 조금만 더!' },
  { min: 50, label: '분리수거 입문자 📚', color: '#854F0B', bg: '#FAEEDA', desc: '기본은 알고 있어요. 가이드를 읽어보세요.' },
  { min: 0,  label: '분리수거 초보 🌱', color: '#5F5E5A', bg: '#F1EFE8', desc: '괜찮아요! 가이드로 쉽게 배울 수 있어요.' },
];

export default function QuizPage() {
  const [current, setCurrent] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [answered, setAnswered] = useState(false);
  const [score, setScore] = useState(0);
  const [wrongItems, setWrongItems] = useState<number[]>([]);
  const [done, setDone] = useState(false);
  const [shareToast, setShareToast] = useState(false);
  const [ecoToast, setEcoToast] = useState<{ points: number; label: string } | null>(null);

  const q = QUESTIONS[current];
  const pct = Math.round((score / QUESTIONS.length) * 100);
  const grade = GRADE_INFO.find(g => pct >= g.min)!;

  const handleSelect = (idx: number) => {
    if (answered) return;
    setSelected(idx);
    setAnswered(true);
    if (idx === q.answer) {
      setScore(s => s + 1);
    } else {
      setWrongItems(w => [...w, current]);
    }
  };

  const handleNext = async () => {
    if (current + 1 >= QUESTIONS.length) {
      setDone(true);
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        const r = await awardPoints(session.user.id, 'quiz_complete');
        setEcoToast({ points: r.points, label: '퀴즈 완료' });
      }
    } else {
      setCurrent(c => c + 1);
      setSelected(null);
      setAnswered(false);
    }
  };

  const handleRestart = () => {
    setCurrent(0); setSelected(null); setAnswered(false);
    setScore(0); setWrongItems([]); setDone(false);
  };

  const handleShare = async () => {
    const wrongCount = wrongItems.length;
    const text = `분리수거 퀴즈 결과 📊\n${grade.label}\n${score}/${QUESTIONS.length}문제 정답 (${pct}점)\n\n${wrongCount > 0 ? `틀린 문제: ${wrongItems.map(i => QUESTIONS[i].category).join(', ')}` : '전부 정답!'}\n\n나도 도전해보기 👉 https://cleansu.kr/quiz\n#분리수거퀴즈 #클린수거함`;
    if (navigator.share) { try { await navigator.share({ title: '분리수거 퀴즈 결과', text }); return; } catch { /* noop */ } }
    await navigator.clipboard.writeText(text).catch(() => {});
    setShareToast(true);
    setTimeout(() => setShareToast(false), 2200);
  };

  return (
    <div className="bg-gray-50">
      <Helmet>
        <title>분리수거 퀴즈 — 내 분리수거 실력은? | 클린수거함</title>
        <meta name="description" content="10문제로 알아보는 분리수거 지식 테스트. 청바지·배달용기·솜이불·화장품 공병 올바른 배출법을 퀴즈로 배워보세요." />
        <meta property="og:title" content="분리수거 퀴즈 — 내 점수는?" />
        <meta property="og:description" content="10문제 분리수거 퀴즈. 당신의 분리수거 실력은?" />
      </Helmet>

      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-lg mx-auto px-4 h-14 flex items-center justify-between">
          <Link to="/" className="text-sm font-medium text-gray-500 flex items-center gap-1.5">
            <span>←</span> 클린수거함
          </Link>
          {!done && (
            <span className="text-sm font-bold text-gray-700">{current + 1} / {QUESTIONS.length}</span>
          )}
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 py-5 pb-16">
        {!done ? (
          <div className="space-y-4">
            {/* 진행 바 */}
            <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
              <div className="h-full bg-blue-500 rounded-full transition-all duration-500" style={{ width: `${((current) / QUESTIONS.length) * 100}%` }} />
            </div>

            {/* 문제 */}
            <AnimatePresence mode="wait">
              <motion.div key={current} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.2 }}>
                <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
                  <div className="flex items-center gap-2 mb-3">
                    <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">Q{current + 1}</span>
                    <span className="text-xs text-gray-400">{q.category}</span>
                  </div>
                  <p className="text-base font-bold text-gray-900 leading-relaxed">{q.q}</p>
                </div>

                <div className="space-y-2.5 mt-3">
                  {q.options.map((opt, i) => {
                    let style = 'bg-white border-gray-200 text-gray-700 hover:border-blue-300 hover:bg-blue-50';
                    if (answered) {
                      if (i === q.answer) style = 'bg-green-50 border-green-400 text-green-800';
                      else if (i === selected) style = 'bg-red-50 border-red-400 text-red-700';
                      else style = 'bg-white border-gray-100 text-gray-400';
                    }
                    return (
                      <button
                        key={i}
                        onClick={() => handleSelect(i)}
                        disabled={answered}
                        className={`w-full text-left px-4 py-3.5 rounded-xl border-2 transition-all text-sm font-medium flex items-center justify-between gap-3 ${style}`}
                      >
                        <span>{opt}</span>
                        {answered && i === q.answer && <CheckCircle size={16} className="text-green-600 shrink-0" />}
                        {answered && i === selected && i !== q.answer && <XCircle size={16} className="text-red-500 shrink-0" />}
                      </button>
                    );
                  })}
                </div>

                {/* 해설 */}
                {answered && (
                  <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={`mt-3 rounded-xl p-4 border ${selected === q.answer ? 'bg-green-50 border-green-100' : 'bg-red-50 border-red-100'}`}>
                    <p className={`text-xs font-bold mb-1 ${selected === q.answer ? 'text-green-700' : 'text-red-700'}`}>
                      {selected === q.answer ? '정답! 🎉' : '오답 😅'}
                    </p>
                    <p className="text-xs text-gray-700 leading-relaxed">{q.explanation}</p>
                  </motion.div>
                )}

                {answered && (
                  <button onClick={handleNext} className="w-full mt-4 bg-blue-600 hover:bg-blue-700 text-white font-bold py-3.5 rounded-xl flex items-center justify-center gap-2 transition-all text-sm">
                    {current + 1 >= QUESTIONS.length ? '결과 보기 🎯' : '다음 문제'} <ArrowRight size={16} />
                  </button>
                )}
              </motion.div>
            </AnimatePresence>

            {/* 광고 (5번째 문제 이후) */}
            {current >= 4 && !answered && (
              <AdBanner slot="quiz-mid" format="auto" />
            )}
          </div>
        ) : (
          /* 결과 화면 */
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
            <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm text-center">
              <Trophy size={40} className="mx-auto mb-3 text-amber-500" />
              <p style={{ background: grade.bg, color: grade.color }} className="inline-block text-sm font-bold px-4 py-1.5 rounded-full mb-3">{grade.label}</p>
              <div className="text-5xl font-black text-gray-900 mb-1">{pct}<span className="text-2xl text-gray-400">점</span></div>
              <p className="text-sm text-gray-500">{score}문제 / {QUESTIONS.length}문제 정답</p>
              <p className="text-sm text-gray-500 mt-1">{grade.desc}</p>
            </div>

            {/* 틀린 문제 복습 */}
            {wrongItems.length > 0 && (
              <div className="bg-red-50 border border-red-100 rounded-2xl p-4">
                <p className="text-sm font-bold text-red-700 mb-3">틀린 문제 복습</p>
                <div className="space-y-3">
                  {wrongItems.map(i => (
                    <div key={i} className="bg-white rounded-xl p-3 border border-red-100">
                      <p className="text-xs text-red-500 font-bold mb-1">{QUESTIONS[i].category}</p>
                      <p className="text-xs font-semibold text-gray-800 mb-1">{QUESTIONS[i].q}</p>
                      <p className="text-xs text-gray-500">{QUESTIONS[i].explanation}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <AdBanner slot="quiz-result" format="rectangle" />

            <div className="grid grid-cols-2 gap-3">
              <button onClick={handleShare} className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-bold py-3.5 rounded-xl transition-all text-sm">
                <Share2 size={15} /> 결과 공유
              </button>
              <button onClick={handleRestart} className="flex items-center justify-center gap-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold py-3.5 rounded-xl transition-all text-sm">
                <RotateCcw size={15} /> 다시 풀기
              </button>
            </div>

            {/* AI 스캐너 유도 */}
            <div className="bg-violet-50 border border-violet-100 rounded-2xl p-5">
              <p className="font-bold text-gray-900 mb-1 text-sm">헷갈리는 물건이 있나요?</p>
              <p className="text-xs text-gray-500 mb-3">사진을 찍으면 AI가 바로 분류해 드려요</p>
              <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-bold text-violet-700 bg-white border border-violet-200 px-3 py-2 rounded-lg hover:bg-violet-50 transition-colors">
                AI 스캐너 사용하기 →
              </Link>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-bold text-gray-600">관련 가이드</p>
              {['/guide/what-to-recycle', '/guide/how-to-prepare', '/guide/faq'].map(path => (
                <Link key={path} to={path} className="flex items-center justify-between bg-white border border-gray-100 rounded-xl px-4 py-2.5 text-sm text-gray-700 hover:text-blue-600 hover:bg-blue-50 transition-colors">
                  {path === '/guide/what-to-recycle' ? '수거 가능 품목 완전 정리' : path === '/guide/how-to-prepare' ? '수거 전 올바른 준비법' : '자주 묻는 질문 (FAQ)'}
                  <ArrowRight size={13} className="text-gray-400" />
                </Link>
              ))}
            </div>
          </motion.div>
        )}
      </main>

      {shareToast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-gray-900 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-xl z-50 whitespace-nowrap">
          클립보드에 복사됐어요!
        </div>
      )}
      {ecoToast && (
        <EcoPointToast points={ecoToast.points} label={ecoToast.label} onDone={() => setEcoToast(null)} />
      )}

    </div>
  );
}
