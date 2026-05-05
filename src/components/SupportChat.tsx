/**
 * SupportChat.tsx
 * 클린수거함 AI 고객지원 챗봇
 *
 * - Gemini 2.0 Flash 기반 (서버 /api/chat 엔드포인트)
 * - 자주 묻는 질문 빠른 버튼
 * - 대화 히스토리 유지 (세션 내)
 * - 운영자 부재 시 완전 자동 응답
 * - 모든 페이지 우하단 플로팅 버튼으로 접근
 */

import { useState, useRef, useEffect } from 'react';
import { MessageCircle, X, Send, Loader2, ChevronRight, RotateCcw, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  ts: number;
}

// 자주 묻는 질문 — 클릭 한 번으로 전송
const QUICK_QUESTIONS = [
  '수거함에 넣을 수 있는 물건이 뭔가요?',
  '방문 수거 신청은 어떻게 하나요?',
  '공동 수거는 어떻게 참여하나요?',
  '수거함 정보가 잘못됐어요',
  '업체로 파트너 등록하고 싶어요',
  '이불·솜이불도 수거함에 넣어도 되나요?',
];

export default function SupportChat() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [unread, setUnread] = useState(0);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // 초기 인사
  useEffect(() => {
    if (messages.length === 0) {
      setMessages([{
        role: 'assistant',
        content: '안녕하세요! 클린수거함 AI 도우미입니다 😊\n\n의류수거함 위치, 수거 방법, 방문 수거 신청, 공동 수거 참여 등 무엇이든 물어보세요.\n\n아래 자주 묻는 질문을 눌러도 됩니다!',
        ts: Date.now(),
      }]);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      setUnread(0);
      setTimeout(() => inputRef.current?.focus(), 300);
    }
  }, [isOpen]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function sendMessage(text: string) {
    if (!text.trim() || isLoading) return;
    const userMsg: Message = { role: 'user', content: text.trim(), ts: Date.now() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    try {
      const history = [...messages, userMsg].slice(-10); // 최근 10개만 전송
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text.trim(), history }),
      });
      const data = await res.json();
      const reply: Message = {
        role: 'assistant',
        content: data.reply || '죄송해요, 잠시 후 다시 시도해 주세요.',
        ts: Date.now(),
      };
      setMessages(prev => [...prev, reply]);
      if (!isOpen) setUnread(n => n + 1);
    } catch {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: '일시적인 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.',
        ts: Date.now(),
      }]);
    } finally {
      setIsLoading(false);
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(input); }
  };

  return (
    <>
      {/* 플로팅 버튼 */}
      <div className="fixed bottom-6 right-5 z-[900] flex flex-col items-end gap-2">
        <AnimatePresence>
          {!isOpen && (
            <motion.div
              initial={{ opacity: 0, y: 8, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.9 }}
              className="bg-white rounded-2xl shadow-lg border border-gray-100 px-3 py-2 text-xs text-gray-600 font-medium pointer-events-none select-none cursor-default"
            >
              무엇이든 물어보세요 👋
            </motion.div>
          )}
        </AnimatePresence>

        <motion.button
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setIsOpen(v => !v)}
          className="w-14 h-14 rounded-2xl shadow-xl flex items-center justify-center relative"
          style={{ background: 'linear-gradient(135deg, #0a3d1f, #1a7a40)' }}
        >
          {isOpen ? <X size={22} className="text-white" /> : <MessageCircle size={22} className="text-white" />}
          {!isOpen && unread > 0 && (
            <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
              {unread}
            </span>
          )}
        </motion.button>
      </div>

      {/* 챗봇 창 */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ type: 'spring', damping: 25, stiffness: 350 }}
            className="fixed bottom-24 right-4 z-[901] w-[calc(100vw-32px)] sm:w-[380px] flex flex-col rounded-3xl shadow-2xl overflow-hidden"
            style={{ maxHeight: '70vh', background: '#fff', border: '0.5px solid #e5e3dc' }}
          >
            {/* 헤더 */}
            <div className="px-4 py-3.5 flex items-center gap-3 shrink-0"
              style={{ background: 'linear-gradient(135deg, #0a3d1f, #1a7a40)' }}>
              <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                <Sparkles size={16} className="text-green-200" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-white">클린수거함 AI 도우미</p>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
                  <span className="text-[10px] text-green-300">24시간 자동 응답</span>
                </div>
              </div>
              <button
                onClick={() => { setMessages([]); setTimeout(() => setMessages([{ role: 'assistant', content: '안녕하세요! 클린수거함 AI 도우미입니다 😊\n\n무엇이든 물어보세요!', ts: Date.now() }]), 100); }}
                className="p-1.5 text-white/50 hover:text-white transition-colors rounded-lg hover:bg-white/10"
                title="대화 초기화"
              >
                <RotateCcw size={14} />
              </button>
            </div>

            {/* 메시지 영역 */}
            <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3 min-h-0" style={{ background: '#fafaf8' }}>
              {messages.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  {msg.role === 'assistant' && (
                    <div className="w-7 h-7 rounded-xl shrink-0 mr-2 mt-0.5 flex items-center justify-center text-sm"
                      style={{ background: 'linear-gradient(135deg, #0a3d1f, #1a7a40)' }}>
                      <Sparkles size={13} className="text-green-200" />
                    </div>
                  )}
                  <div
                    className={`max-w-[78%] px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${
                      msg.role === 'user'
                        ? 'text-white rounded-tr-sm'
                        : 'text-gray-800 rounded-tl-sm border border-gray-100'
                    }`}
                    style={msg.role === 'user'
                      ? { background: 'linear-gradient(135deg, #0a3d1f, #1a7a40)' }
                      : { background: '#fff' }}
                  >
                    {msg.content}
                  </div>
                </div>
              ))}

              {isLoading && (
                <div className="flex justify-start">
                  <div className="w-7 h-7 rounded-xl shrink-0 mr-2 flex items-center justify-center"
                    style={{ background: 'linear-gradient(135deg, #0a3d1f, #1a7a40)' }}>
                    <Sparkles size={13} className="text-green-200" />
                  </div>
                  <div className="bg-white border border-gray-100 px-4 py-3 rounded-2xl rounded-tl-sm flex gap-1.5 items-center">
                    {[0, 1, 2].map(i => (
                      <span key={i} className="w-1.5 h-1.5 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
                    ))}
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            {/* 빠른 질문 버튼 (초반에만 표시) */}
            {messages.length <= 2 && (
              <div className="px-3 pb-2 flex flex-wrap gap-1.5 border-t border-gray-100 pt-2.5" style={{ background: '#fafaf8' }}>
                {QUICK_QUESTIONS.map(q => (
                  <button
                    key={q}
                    onClick={() => sendMessage(q)}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-medium transition-all border"
                    style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', color: '#15803d' }}
                  >
                    {q} <ChevronRight size={10} />
                  </button>
                ))}
              </div>
            )}

            {/* 입력창 */}
            <div className="px-3 pb-3 pt-2 border-t border-gray-100 shrink-0 bg-white">
              <div className="flex gap-2 items-center bg-gray-50 border border-gray-200 rounded-2xl px-3 py-2 focus-within:border-emerald-400 transition-colors">
                <input
                  ref={inputRef}
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="질문을 입력하세요..."
                  className="flex-1 bg-transparent text-sm outline-none text-gray-800 placeholder-gray-400"
                  disabled={isLoading}
                />
                <button
                  onClick={() => sendMessage(input)}
                  disabled={!input.trim() || isLoading}
                  className="w-8 h-8 rounded-xl flex items-center justify-center transition-all disabled:opacity-30"
                  style={{ background: input.trim() ? 'linear-gradient(135deg,#0a3d1f,#1a7a40)' : '#e5e7eb' }}
                >
                  {isLoading
                    ? <Loader2 size={14} className="animate-spin text-gray-400" />
                    : <Send size={13} className="text-white" />}
                </button>
              </div>
              <p className="text-[9px] text-gray-300 text-center mt-1.5">AI 답변은 참고용입니다 · Powered by Gemini</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
