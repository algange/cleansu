import React, { useState, useEffect, useRef } from 'react';
import {
  Camera, X, Upload, Brain, CheckCircle, Share2,
  Truck, Recycle, Trash2, Package, ChevronRight,
  Leaf, RotateCcw, AlertTriangle, Sparkles
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface AiScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: any;
  onRequestCollection?: () => void;
}

interface ItemResult {
  itemName: string;
  category: string;
  subcategory: string;
  disposalGuide: string;
  ecoScore: number;
  co2SavedGrams: number;
  specialProgram?: string;
  cta?: 'collection' | 'recycle_center' | 'large_waste' | 'beauty_program';
  shareText: string;
}

interface AnalysisResult {
  items: ItemResult[];
  totalEcoScore: number;
  totalCo2Saved: number;
  summary: string;
}

const CATEGORY_COLORS: Record<string, { bg: string; text: string }> = {
  '의류수거함':  { bg: '#E1F5EE', text: '#085041' },
  '재활용':      { bg: '#E6F1FB', text: '#0C447C' },
  '대형폐기물':  { bg: '#FAEEDA', text: '#633806' },
  '일반쓰레기':  { bg: '#F1EFE8', text: '#444441' },
  '음식물쓰레기':{ bg: '#FCEBEB', text: '#791F1F' },
  '화장품공병':  { bg: '#EEEDFE', text: '#3C3489' },
  '전자폐기물':  { bg: '#FAECE7', text: '#712B13' },
};

const QUIZZES = [
  { q: '배달 플라스틱 용기, 세척 안 해도 재활용 되나요?', a: '내용물만 비우면 OK. 세척은 권장사항이지 필수는 아니에요. 기름기가 많다면 간단히 행구면 됩니다.' },
  { q: '찢어진 옷도 의류수거함에 넣으면 안 되나요?', a: '맞아요. 찢기거나 오염된 옷은 전량 폐기됩니다. 종량제 봉투에 버려 주세요.' },
  { q: '화장품 공병, 그냥 버려도 되나요?', a: '내용물을 완전히 비우면 재활용 가능해요. 이니스프리·아모레 등 브랜드 공병 수거 프로그램도 활용해 보세요!' },
  { q: '라면 봉지는 어디 버려요?', a: '비닐류로 재활용 배출하세요. 내용물을 털어내고 비닐 수거함에 넣으면 됩니다.' },
  { q: '카페 일회용 컵, 재활용 되나요?', a: '음료 비우고 헹궈서 뚜껑·빨대와 분리하면 투명 플라스틱으로 재활용돼요.' },
  { q: '아이스팩 안 젤 내용물은 어떻게 버려요?', a: '물 타입은 하수구 OK. 고흡수성 수지(SAP) 젤 타입은 일반쓰레기(종량제)로 배출하세요.' },
];

export default function AiScannerModal({ isOpen, onClose, session, onRequestCollection }: AiScannerModalProps) {
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [quizIdx, setQuizIdx] = useState(0);
  const [shareToast, setShareToast] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) { setImagePreview(null); setResult(null); setIsAnalyzing(false); }
  }, [isOpen]);

  useEffect(() => {
    if (!isAnalyzing) return;
    const id = setInterval(() => setQuizIdx(i => (i + 1) % QUIZZES.length), 3500);
    return () => clearInterval(id);
  }, [isAnalyzing]);

  const processFile = async (file: File) => {
    let f: File = file;
    if (file.name.match(/\.(heic|heif)$/i)) {
      try {
        const heic2any = (await import('heic2any')).default;
        const blob = await heic2any({ blob: file, toType: 'image/jpeg', quality: 0.8 });
        const b = Array.isArray(blob) ? blob[0] : blob;
        f = new File([b], file.name.replace(/\.(heic|heif)$/i, '.jpg'), { type: 'image/jpeg' });
      } catch { /* noop */ }
    }
    const reader = new FileReader();
    reader.onload = async (e) => {
      const url = e.target?.result as string;
      const img = new Image();
      img.onload = async () => {
        const MAX = 900;
        let w = img.width, h = img.height;
        if (Math.max(w,h) > MAX) { if (w>=h) { h=Math.round(h*MAX/w); w=MAX; } else { w=Math.round(w*MAX/h); h=MAX; } }
        const canvas = document.createElement('canvas');
        canvas.width = w; canvas.height = h;
        canvas.getContext('2d')!.drawImage(img, 0, 0, w, h);
        const resized = canvas.toDataURL('image/jpeg', 0.75);
        setImagePreview(resized);
        setIsAnalyzing(true);
        try {
          const res = await fetch('/api/analyze', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ imageBase64: resized.split(',')[1], mimeType: 'image/jpeg' }),
          });
          if (!res.ok) throw new Error((await res.json()).error || '서버 오류');
          setResult(await res.json());
        } catch (err: any) {
          alert('분석 실패: ' + err.message);
          setImagePreview(null);
        } finally {
          setIsAnalyzing(false);
        }
      };
      img.src = url;
    };
    reader.readAsDataURL(f);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault(); setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) processFile(file);
  };

  const handleShare = async (item: ItemResult) => {
    const text = `${item.shareText}\n🌱 CO₂ ${item.co2SavedGrams}g 절감!\n#분리수거 #클린수거함 #환경`;
    if (navigator.share) {
      try { await navigator.share({ title: '클린수거함 AI 분석', text }); return; } catch { /* noop */ }
    }
    await navigator.clipboard.writeText(text).catch(() => {});
    setShareToast(true);
    setTimeout(() => setShareToast(false), 2000);
  };

  const reset = () => { setImagePreview(null); setResult(null); setIsAnalyzing(false); };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-4 bg-black/60 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, y: '100%' }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: '100%' }}
          transition={{ type: 'spring', damping: 28, stiffness: 320 }}
          className="bg-white w-full max-w-lg rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
        >
          {/* 헤더 */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 shrink-0">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-violet-100 flex items-center justify-center">
                <Camera size={16} className="text-violet-600" />
              </div>
              <div>
                <h2 className="text-[15px] font-bold text-gray-900 leading-tight">AI 분리수거 스캐너</h2>
                <p className="text-[11px] text-gray-400">사진 한 장으로 분류 가이드</p>
              </div>
            </div>
            <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-600 bg-gray-50 rounded-full">
              <X size={18} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto">
            <div className="p-5 space-y-4">

              {/* 업로드 전 */}
              {!imagePreview && !isAnalyzing && !result && (
                <>
                  <div
                    onDrop={handleDrop}
                    onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                    onDragLeave={() => setDragOver(false)}
                    onClick={() => fileInputRef.current?.click()}
                    className={`flex flex-col items-center justify-center p-8 border-2 border-dashed rounded-2xl cursor-pointer transition-all ${dragOver ? 'border-violet-400 bg-violet-50' : 'border-violet-200 bg-violet-50/50 hover:bg-violet-50'}`}
                  >
                    <div className="w-16 h-16 bg-white rounded-2xl shadow-sm flex items-center justify-center mb-4">
                      <Upload size={26} className="text-violet-500" />
                    </div>
                    <p className="font-bold text-gray-900 mb-1">버릴 물건 사진을 올려 주세요</p>
                    <p className="text-sm text-gray-400 text-center max-w-[220px]">옷·용기·가전·화장품 공병 — 사진만 찍으면 어디에 버려야 할지 알려드려요</p>
                    <div className="flex gap-2 mt-4 flex-wrap justify-center">
                      {['의류', '배달 용기', '화장품 공병', '가전제품', '이불·베개'].map(t => (
                        <span key={t} className="text-xs bg-white border border-violet-100 text-violet-600 px-2.5 py-1 rounded-full">{t}</span>
                      ))}
                    </div>
                    <input ref={fileInputRef} type="file" accept="image/*,image/heic,image/heif" className="hidden" onChange={handleFileChange} />
                  </div>

                  <div className="bg-amber-50 border border-amber-100 rounded-2xl p-4">
                    <p className="text-xs font-bold text-amber-700 mb-2">이런 것도 찍어보세요</p>
                    <div className="grid grid-cols-2 gap-2">
                      {[['배달 음식 용기','재활용 가능 여부'],['화장품 공병','공병 수거 프로그램'],['헌 옷·가방','수거함 투입 가능 여부'],['오래된 가전','대형폐기물 vs 무상수거']].map(([item, desc]) => (
                        <div key={item} className="bg-white rounded-xl p-2.5 border border-amber-100">
                          <p className="text-xs font-semibold text-gray-800">{item}</p>
                          <p className="text-[11px] text-gray-400 mt-0.5">{desc}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {/* 분석 중 */}
              {isAnalyzing && (
                <div className="flex flex-col items-center py-8">
                  <div className="relative w-28 h-28 mb-5">
                    <img src={imagePreview!} alt="" className="w-full h-full object-cover rounded-2xl opacity-60" />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="w-14 h-14 bg-white/95 rounded-2xl flex items-center justify-center shadow-lg">
                        <Brain size={28} className="text-violet-500 animate-pulse" />
                      </div>
                    </div>
                  </div>
                  <p className="text-base font-bold text-gray-900 mb-1">AI가 분석 중입니다</p>
                  <p className="text-sm text-gray-400 mb-6">재질·브랜드·상태를 꼼꼼히 확인하고 있어요</p>
                  <div className="w-full bg-amber-50 border border-amber-100 rounded-2xl p-4">
                    <p className="text-[10px] font-bold text-amber-600 uppercase tracking-widest mb-2">분리수거 퀴즈</p>
                    <AnimatePresence mode="wait">
                      <motion.div key={quizIdx} initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }} transition={{ duration: 0.25 }}>
                        <p className="text-sm font-bold text-gray-900 mb-1.5">{QUIZZES[quizIdx].q}</p>
                        <p className="text-xs text-gray-600 leading-relaxed">{QUIZZES[quizIdx].a}</p>
                      </motion.div>
                    </AnimatePresence>
                  </div>
                </div>
              )}

              {/* 결과 */}
              {result && (
                <div className="space-y-4">
                  {/* 헤더 */}
                  <div className="flex items-center gap-3 bg-gray-50 rounded-2xl p-3.5 border border-gray-100">
                    <img src={imagePreview!} alt="" className="w-20 h-20 object-cover rounded-xl shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-gray-400 mb-0.5">분석 완료</p>
                      <p className="text-sm font-bold text-gray-900 truncate">{result.summary}</p>
                      <div className="flex items-center gap-3 mt-2">
                        <div className="flex items-center gap-1">
                          <Leaf size={13} className="text-green-600" />
                          <span className="text-xs font-bold text-green-700">에코 {result.totalEcoScore}점</span>
                        </div>
                        <span className="text-xs text-gray-400">CO₂ <span className="font-bold text-gray-700">{result.totalCo2Saved}g</span> 절감</span>
                      </div>
                    </div>
                  </div>

                  {/* 품목 카드들 */}
                  {result.items.map((item, i) => {
                    const colors = CATEGORY_COLORS[item.category] || CATEGORY_COLORS['일반쓰레기'];
                    return (
                      <div key={i} className="bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden">
                        <div className="px-4 pt-4 pb-3 space-y-3">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <span style={{ background: colors.bg, color: colors.text }} className="inline-block text-[10px] font-bold px-2 py-0.5 rounded-full mb-1">{item.category}</span>
                              <h3 className="text-base font-bold text-gray-900">{item.itemName}</h3>
                              {item.subcategory && <p className="text-xs text-gray-400 mt-0.5">{item.subcategory}</p>}
                            </div>
                            <button onClick={() => handleShare(item)} className="shrink-0 p-2 bg-gray-50 hover:bg-gray-100 rounded-xl transition-colors">
                              <Share2 size={14} className="text-gray-400" />
                            </button>
                          </div>

                          <div>
                            <div className="flex justify-between mb-1">
                              <span className="text-[10px] text-gray-400">재활용 기여도</span>
                              <span className="text-[10px] font-bold text-gray-600">{item.ecoScore}/100</span>
                            </div>
                            <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                              <div className="h-full rounded-full" style={{ width: `${item.ecoScore}%`, background: item.ecoScore >= 70 ? '#0F6E56' : item.ecoScore >= 40 ? '#854F0B' : '#888780' }} />
                            </div>
                          </div>

                          <div className="bg-gray-50 rounded-xl p-3">
                            <p className="text-[10px] font-bold text-gray-600 mb-1 flex items-center gap-1">
                              <CheckCircle size={10} className="text-green-500" /> 배출 방법
                            </p>
                            <p className="text-xs text-gray-600 leading-relaxed">{item.disposalGuide}</p>
                          </div>

                          {item.specialProgram && (
                            <div className="bg-violet-50 border border-violet-100 rounded-xl p-3">
                              <p className="text-[10px] font-bold text-violet-700 mb-0.5">특별 프로그램</p>
                              <p className="text-xs text-violet-600">{item.specialProgram}</p>
                            </div>
                          )}
                        </div>

                        {item.cta === 'collection' && (
                          <button onClick={() => { onClose(); onRequestCollection?.(); }} className="w-full flex items-center justify-between px-4 py-3 bg-emerald-600 hover:bg-emerald-700 text-white transition-colors">
                            <span className="text-sm font-bold">방문 수거 신청하기</span><ChevronRight size={16} />
                          </button>
                        )}
                        {item.cta === 'large_waste' && (
                          <a href="https://www.bulkygarbage.co.kr" target="_blank" rel="noopener noreferrer" className="w-full flex items-center justify-between px-4 py-3 bg-amber-500 hover:bg-amber-600 text-white transition-colors">
                            <span className="text-sm font-bold">대형폐기물 스티커 신청</span><ChevronRight size={16} />
                          </a>
                        )}
                        {item.cta === 'beauty_program' && (
                          <a href="/guide/what-to-recycle" className="w-full flex items-center justify-between px-4 py-3 bg-violet-500 hover:bg-violet-600 text-white transition-colors">
                            <span className="text-sm font-bold">화장품 공병 수거 프로그램</span><ChevronRight size={16} />
                          </a>
                        )}
                      </div>
                    );
                  })}

                  <button onClick={reset} className="w-full flex items-center justify-center gap-2 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-2xl transition-colors text-sm">
                    <RotateCcw size={14} /> 다른 사진 분석하기
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* 공유 토스트 */}
          <AnimatePresence>
            {shareToast && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-gray-900 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-xl z-50 whitespace-nowrap">
                클립보드에 복사했어요!
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
