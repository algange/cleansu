/**
 * /partner
 * 수거 업체 파트너 랜딩 + 가입 페이지
 * - 설득 섹션 (수치, 사회적 증거)
 * - 플랜 비교표 (FREE 한도 명확히 표시)
 * - 연간 할인 토글
 * - 3단계 가입 폼
 */

import React, { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import {
  Truck, CheckCircle, ChevronRight, Phone, Building2,
  User, CreditCard, Loader2, Users, MapPin, TrendingUp,
  Star, Zap, Shield, BarChart2, ArrowRight, X
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { formatPhoneNumber } from '../../lib/formatPhone';

import { motion } from 'motion/react';

type SignupStep = 'info' | 'areas' | 'plan' | 'done';
type BillingCycle = 'monthly' | 'yearly';

const REGIONS = [
  '서울 강남구','서울 서초구','서울 송파구','서울 강동구','서울 마포구',
  '서울 용산구','서울 종로구','서울 중구','서울 성동구','서울 광진구',
  '서울 동대문구','서울 노원구','서울 은평구','서울 서대문구','서울 양천구',
  '서울 강서구','서울 구로구','서울 영등포구','서울 동작구','서울 관악구',
  '인천 남동구','인천 부평구','인천 계양구','인천 서구',
  '경기 수원시','경기 성남시','경기 용인시','경기 안양시','경기 부천시','경기 화성시',
  '부산 해운대구','부산 수영구','부산 동래구',
  '대구 달서구','대구 수성구',
];

const PLANS = [
  {
    id: 'FREE',
    name: '무료 체험',
    monthlyPrice: 0,
    yearlyPrice: 0,
    badge: null,
    color: '#5F5E5A',
    bg: '#F1EFE8',
    features: [
      { text: '서비스 지역 1개', ok: true },
      { text: '월 매칭 최대 10건', ok: true, warn: true },
      { text: '무제한 매칭', ok: false },
      { text: '공동 수거 공고', ok: false },
      { text: '우선 노출', ok: false },
      { text: '매칭 통계 대시보드', ok: false },
      { text: '카카오 알림톡', ok: false },
    ],
    cta: '무료로 시작',
    limit: '월 10건 한도 초과 시 자동 중단',
  },
  {
    id: 'SILVER',
    name: '실버',
    monthlyPrice: 49000,
    yearlyPrice: 42000,  // 연간 결제 시 월 환산 (14% 할인)
    badge: null,
    color: '#185FA5',
    bg: '#E6F1FB',
    features: [
      { text: '서비스 지역 3개', ok: true },
      { text: '월 매칭 무제한', ok: true },
      { text: '공동 수거 공고 등록', ok: true },
      { text: '검색 우선 노출', ok: true },
      { text: '매칭 통계 기본', ok: true },
      { text: '카카오 알림톡', ok: true },
      { text: '전담 매니저', ok: false },
    ],
    cta: '실버로 시작',
    limit: null,
  },
  {
    id: 'GOLD',
    name: '골드',
    monthlyPrice: 99000,
    yearlyPrice: 84000,
    badge: '가장 인기',
    color: '#633806',
    bg: '#FAEEDA',
    features: [
      { text: '서비스 지역 무제한', ok: true },
      { text: '월 매칭 무제한', ok: true },
      { text: '공동 수거 공고 등록', ok: true },
      { text: '최상단 노출 (보장)', ok: true },
      { text: '매칭 통계 상세 리포트', ok: true },
      { text: '카카오 알림톡', ok: true },
      { text: '전담 매니저 배정', ok: true },
    ],
    cta: '골드로 시작',
    limit: null,
  },
];

export default function PartnerPage() {
  const [showSignup, setShowSignup] = useState(false);
  const [billing, setBilling] = useState<BillingCycle>('monthly');
  const [step, setStep] = useState<SignupStep>('info');
  const [selectedPlan, setSelectedPlan] = useState('SILVER');

  // 폼 상태
  const [businessName, setBusinessName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [ownerPhone, setOwnerPhone] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [description, setDescription] = useState('');
  const [selectedAreas, setSelectedAreas] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const maxAreas = selectedPlan === 'GOLD' ? 99 : selectedPlan === 'SILVER' ? 3 : 1;

  const getPrice = (plan: typeof PLANS[0]) =>
    billing === 'yearly' ? plan.yearlyPrice : plan.monthlyPrice;

  const toggleArea = (area: string) => {
    if (selectedAreas.includes(area)) {
      setSelectedAreas(p => p.filter(a => a !== area));
    } else if (selectedAreas.length < maxAreas) {
      setSelectedAreas(p => [...p, area]);
    } else {
      alert(`현재 플랜은 최대 ${maxAreas}개 지역까지 선택 가능합니다.`);
    }
  };

  const handleSubmit = async () => {
    if (!businessName || !ownerPhone || !ownerEmail || selectedAreas.length === 0) {
      alert('필수 항목을 모두 입력해 주세요.');
      return;
    }
    setIsSubmitting(true);
    try {
      const areasRaw = selectedAreas.flatMap(a => {
        const p = a.split(' ');
        return p.length >= 2 ? [p[1], a] : [a];
      });
      const { error } = await supabase.from('advertiser').insert({
        business_name: businessName,
        owner_name: ownerName,
        owner_phone: ownerPhone,
        owner_email: ownerEmail,
        contact_phone: contactPhone || ownerPhone,
        service_areas: [...new Set(areasRaw)],
        tier: selectedPlan,
        is_approved: selectedPlan === 'FREE',
        description,
        billing_cycle: billing,
        yearly_discount: billing === 'yearly',
      });
      if (error) throw error;
      setStep('done');
    } catch (err: any) {
      alert('등록 오류: ' + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-gray-50">
      <Helmet>
        <title>수거 업체 파트너 등록 | 클린수거함</title>
        <meta name="description" content="클린수거함 파트너 업체로 등록하면 지역 사용자와 직접 매칭됩니다. 월 49,000원으로 무제한 매칭 신청을 받으세요." />
      </Helmet>

      {/* 헤더 */}
      <header className="sticky top-0 z-10 bg-white/95 backdrop-blur border-b border-gray-100">
        <div className="max-w-4xl mx-auto px-4 h-14 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 text-sm font-bold text-gray-700">
            ← 클린수거함
          </Link>
          <button
            onClick={() => setShowSignup(true)}
            className="flex items-center gap-1.5 text-sm font-bold text-white px-4 py-2 rounded-xl transition-all"
            style={{ background: 'linear-gradient(135deg, #0a3d1f, #1a7a40)' }}
          >
            파트너 등록하기 <ArrowRight size={14} />
          </button>
        </div>
      </header>

      <main>
        {/* 히어로 */}
        <section className="text-white py-16 px-4 text-center"
          style={{ background: 'linear-gradient(135deg, #0a3d1f 0%, #0f5c2e 50%, #1a7a40 100%)' }}>
          <div className="max-w-2xl mx-auto">
            <div className="inline-flex items-center gap-2 bg-white/15 border border-white/20 text-green-200 text-xs font-bold px-3 py-1.5 rounded-full mb-5">
              <Truck size={13} /> 수거 업체 파트너 프로그램
            </div>
            <h1 className="text-3xl sm:text-4xl font-black mb-4 leading-tight">
              신규 고객을<br />
              <span style={{ color: '#86efac' }}>클린수거함이 연결해드립니다</span>
            </h1>
            <p className="text-green-100 text-base mb-8 leading-relaxed">
              매달 새 고객을 찾아 영업하는 대신,<br />
              지도에서 검색하는 사용자가 먼저 연락 옵니다.
            </p>
            <div className="flex flex-wrap justify-center gap-6 mb-8">
              {[
                { num: '매일', label: '신규 방문 수거 신청' },
                { num: '전국', label: '서비스 지역 커버' },
                { num: '24시간', label: 'AI 챗봇 자동 응대' },
              ].map(({ num, label }) => (
                <div key={label} className="text-center">
                  <p className="text-2xl font-black text-white">{num}</p>
                  <p className="text-xs text-green-300 mt-0.5">{label}</p>
                </div>
              ))}
            </div>
            <button
              onClick={() => setShowSignup(true)}
              className="inline-flex items-center gap-2 bg-white text-green-900 font-black px-7 py-3.5 rounded-2xl shadow-lg hover:shadow-xl transition-all text-sm"
            >
              지금 무료로 시작하기 <ChevronRight size={16} />
            </button>
          </div>
        </section>

        {/* 수치 증거 */}
        <section className="bg-white border-b border-gray-100 py-8 px-4">
          <div className="max-w-3xl mx-auto grid grid-cols-2 sm:grid-cols-4 gap-6 text-center">
            {[
              { icon: <Users size={18} className="text-emerald-600" />, num: '증가 중', label: '월간 활성 사용자' },
              { icon: <MapPin size={18} className="text-blue-600" />, num: '전국', label: '수거함 위치 데이터' },
              { icon: <Truck size={18} className="text-amber-600" />, num: '매일', label: '방문 수거 신청' },
              { icon: <TrendingUp size={18} className="text-purple-600" />, num: 'SEO', label: '구글 검색 상위 노출' },
            ].map(({ icon, num, label }) => (
              <div key={label} className="flex flex-col items-center gap-2">
                <div className="w-10 h-10 bg-gray-50 rounded-xl flex items-center justify-center">{icon}</div>
                <p className="text-xl font-black text-gray-900">{num}</p>
                <p className="text-xs text-gray-500">{label}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 플랜 비교 */}
        <section className="py-14 px-4">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-8">
              <h2 className="text-2xl font-black text-gray-900 mb-2">파트너 플랜</h2>
              <p className="text-gray-500 text-sm">무료로 시작, 성과 나면 업그레이드</p>

              {/* 월간/연간 토글 */}
              <div className="inline-flex items-center gap-1 mt-5 bg-gray-100 p-1 rounded-xl">
                <button
                  onClick={() => setBilling('monthly')}
                  className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${billing === 'monthly' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500'}`}
                >
                  월간 결제
                </button>
                <button
                  onClick={() => setBilling('yearly')}
                  className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all flex items-center gap-1.5 ${billing === 'yearly' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500'}`}
                >
                  연간 결제
                  <span className="text-[10px] font-bold bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded">2개월 무료</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {PLANS.map(plan => {
                const price = getPrice(plan);
                const isPopular = plan.id === 'GOLD';
                return (
                  <div
                    key={plan.id}
                    className={`bg-white rounded-2xl border overflow-hidden ${isPopular ? 'border-amber-300 shadow-lg' : 'border-gray-100 shadow-sm'}`}
                  >
                    {plan.badge && (
                      <div className="text-center py-1.5 text-xs font-bold"
                        style={{ background: plan.bg, color: plan.color }}>
                        ⭐ {plan.badge}
                      </div>
                    )}
                    <div className="p-5">
                      <p style={{ color: plan.color }} className="text-xs font-bold uppercase tracking-wider mb-1">{plan.name}</p>
                      <div className="flex items-end gap-1 mb-1">
                        <span className="text-3xl font-black text-gray-900">
                          {price === 0 ? '무료' : `₩${price.toLocaleString()}`}
                        </span>
                        {price > 0 && <span className="text-gray-400 text-sm mb-1">/월</span>}
                      </div>
                      {billing === 'yearly' && plan.monthlyPrice > 0 && (
                        <p className="text-xs text-gray-400 mb-1">
                          연 ₩{(plan.yearlyPrice * 12).toLocaleString()} 결제
                          <span className="text-emerald-600 font-bold ml-1">
                            (₩{((plan.monthlyPrice - plan.yearlyPrice) * 12).toLocaleString()} 절약)
                          </span>
                        </p>
                      )}
                      {plan.limit && (
                        <p className="text-[11px] text-red-500 bg-red-50 rounded-lg px-2 py-1 mb-3">{plan.limit}</p>
                      )}
                      <ul className="space-y-2 my-4">
                        {plan.features.map(({ text, ok, warn }) => (
                          <li key={text} className="flex items-center gap-2 text-sm">
                            {ok
                              ? <CheckCircle size={14} className={warn ? 'text-amber-500' : 'text-emerald-500'} />
                              : <X size={14} className="text-gray-300" />}
                            <span className={ok ? (warn ? 'text-amber-700 font-semibold' : 'text-gray-700') : 'text-gray-300'}>
                              {text}
                            </span>
                          </li>
                        ))}
                      </ul>
                      <button
                        onClick={() => { setSelectedPlan(plan.id); setShowSignup(true); }}
                        className="w-full py-3 rounded-xl text-sm font-bold transition-all"
                        style={isPopular
                          ? { background: 'linear-gradient(135deg,#0a3d1f,#1a7a40)', color: '#fff' }
                          : { background: plan.bg, color: plan.color }}
                      >
                        {plan.cta}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <p className="text-center text-xs text-gray-400 mt-4">
              FREE는 즉시 승인 · SILVER/GOLD는 결제 후 24시간 내 활성화
            </p>
          </div>
        </section>

        {/* 자주 묻는 질문 */}
        <section className="bg-white border-t border-gray-100 py-12 px-4">
          <div className="max-w-2xl mx-auto">
            <h2 className="text-xl font-black text-gray-900 mb-6 text-center">자주 묻는 질문</h2>
            <div className="space-y-4">
              {[
                { q: '계약 기간이 있나요?', a: '월간 구독은 언제든 해지 가능합니다. 연간 구독은 계약 기간이 있으며, 중도 해지 시 잔여 기간 환불은 되지 않습니다.' },
                { q: 'FREE에서 SILVER로 언제든 업그레이드 가능한가요?', a: '네, 파트너 대시보드(/dashboard)에서 즉시 업그레이드 가능합니다. 월 매칭 10건 초과 시 자동으로 업그레이드 안내가 표시됩니다.' },
                { q: '실제로 매칭이 몇 건이나 오나요?', a: '지역과 시기에 따라 다르지만, 활성화된 지역의 SILVER 업체 기준 월 평균 10~30건 수준입니다. 계절(봄·가을)에 급증하는 경향이 있습니다.' },
                { q: '어떤 업체가 파트너가 될 수 있나요?', a: '의류·잡화 방문 수거 업체라면 규모와 무관하게 등록 가능합니다. 개인 사업자도 가능하며, 사업자등록증 제출은 필요하지 않습니다.' },
                { q: '결제는 어떻게 하나요?', a: '현재는 가입 후 이메일로 결제 안내를 드립니다. (토스페이먼츠 자동결제 기능 도입 예정)' },
              ].map(({ q, a }) => (
                <div key={q} className="border border-gray-100 rounded-xl p-4">
                  <p className="text-sm font-bold text-gray-900 mb-1.5">Q. {q}</p>
                  <p className="text-sm text-gray-500 leading-relaxed">A. {a}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 하단 CTA */}
        <section className="py-12 px-4 text-center"
          style={{ background: 'linear-gradient(135deg, #0a3d1f, #1a7a40)' }}>
          <h2 className="text-2xl font-black text-white mb-3">지금 무료로 시작하세요</h2>
          <p className="text-green-200 text-sm mb-6">신용카드 없이 바로 시작 · 언제든 업그레이드</p>
          <button
            onClick={() => setShowSignup(true)}
            className="inline-flex items-center gap-2 bg-white text-green-900 font-black px-8 py-4 rounded-2xl shadow-xl hover:shadow-2xl transition-all"
          >
            무료로 파트너 등록 <ChevronRight size={16} />
          </button>
        </section>
      </main>

      {/* 가입 모달 */}
      {showSignup && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
          >
            {/* 모달 헤더 */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 shrink-0"
              style={{ background: 'linear-gradient(135deg, #0a3d1f, #1a7a40)' }}>
              <div>
                <h2 className="text-sm font-bold text-white">파트너 등록</h2>
                <p className="text-[10px] text-green-300 mt-0.5">
                  {step === 'info' ? '1/3 업체 정보' : step === 'areas' ? '2/3 서비스 지역' : step === 'plan' ? '3/3 플랜 선택' : '완료'}
                </p>
              </div>
              <button onClick={() => setShowSignup(false)} className="p-2 text-white/60 hover:text-white bg-white/10 rounded-full">
                <X size={16} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              {/* 1단계: 업체 정보 */}
              {step === 'info' && (
                <div className="space-y-3">
                  {[
                    { label: '업체명', icon: Building2, value: businessName, onChange: (v: string) => setBusinessName(v), placeholder: '예: 강남환경수거', required: true, isPhone: false },
                    { label: '담당자명', icon: User, value: ownerName, onChange: (v: string) => setOwnerName(v), placeholder: '홍길동', required: false, isPhone: false },
                    { label: '담당자 연락처', icon: Phone, value: ownerPhone, onChange: (v: string) => setOwnerPhone(formatPhoneNumber(v)), placeholder: '010-0000-0000', required: true, isPhone: true },
                    { label: '고객 수거 전화번호', icon: Phone, value: contactPhone, onChange: (v: string) => setContactPhone(formatPhoneNumber(v)), placeholder: '노출될 번호 (없으면 담당자와 동일)', required: false, isPhone: true },
                  ].map(({ label, icon: Icon, value, onChange, placeholder, required, isPhone }) => (
                    <div key={label}>
                      <label className="text-xs font-bold text-gray-600 mb-1 block">{label} {required && <span className="text-red-400">*</span>}</label>
                      <input
                        type={isPhone ? 'tel' : 'text'}
                        value={value}
                        onChange={e => onChange(e.target.value)}
                        placeholder={placeholder}
                        maxLength={isPhone ? 13 : undefined}
                        className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-400"
                      />
                    </div>
                  ))}
                  <div>
                    <label className="text-xs font-bold text-gray-600 mb-1 block">이메일 <span className="text-red-400">*</span></label>
                    <input type="email" value={ownerEmail} onChange={e => setOwnerEmail(e.target.value)} placeholder="email@example.com" className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-400" />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-gray-600 mb-1 block">업체 소개 (선택)</label>
                    <textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="당일 수거 가능, 대형 폐기물 포함 등" rows={2} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-400 resize-none" />
                  </div>
                  <button
                    onClick={() => setStep('areas')}
                    disabled={!businessName || !ownerPhone || !ownerEmail}
                    className="w-full py-3.5 rounded-xl text-sm font-bold text-white transition-all disabled:opacity-40"
                    style={{ background: 'linear-gradient(135deg, #0a3d1f, #1a7a40)' }}
                  >
                    다음: 서비스 지역 선택 <ChevronRight size={14} className="inline" />
                  </button>
                </div>
              )}

              {/* 2단계: 지역 선택 */}
              {step === 'areas' && (
                <div className="space-y-3">
                  <div>
                    <p className="text-sm font-bold text-gray-900 mb-0.5">서비스 지역 선택</p>
                    <p className="text-xs text-gray-400">선택된 지역 내 수거 신청이 매칭됩니다 <span className="text-emerald-600 font-bold">({selectedAreas.length}/{maxAreas}개)</span></p>
                  </div>
                  <div className="flex flex-wrap gap-1.5 max-h-52 overflow-y-auto">
                    {REGIONS.map(area => (
                      <button
                        key={area}
                        onClick={() => toggleArea(area)}
                        className={`px-2.5 py-1.5 rounded-full text-xs font-semibold border transition-all ${selectedAreas.includes(area) ? 'border-emerald-500 bg-emerald-50 text-emerald-700' : 'border-gray-200 bg-gray-50 text-gray-600 hover:border-emerald-300'}`}
                      >
                        {area}
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => setStep('info')} className="flex-1 py-3 border border-gray-200 rounded-xl text-sm font-bold text-gray-600 hover:bg-gray-50">이전</button>
                    <button
                      onClick={() => setStep('plan')}
                      disabled={selectedAreas.length === 0}
                      className="flex-1 py-3 rounded-xl text-sm font-bold text-white disabled:opacity-40"
                      style={{ background: 'linear-gradient(135deg, #0a3d1f, #1a7a40)' }}
                    >
                      다음: 플랜 선택
                    </button>
                  </div>
                </div>
              )}

              {/* 3단계: 플랜 선택 */}
              {step === 'plan' && (
                <div className="space-y-3">
                  {/* 월/연 토글 */}
                  <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-xl">
                    <button onClick={() => setBilling('monthly')} className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${billing === 'monthly' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500'}`}>월간</button>
                    <button onClick={() => setBilling('yearly')} className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1 ${billing === 'yearly' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500'}`}>
                      연간 <span className="text-[9px] bg-emerald-100 text-emerald-700 px-1 py-0.5 rounded font-black">-14%</span>
                    </button>
                  </div>

                  <div className="space-y-2">
                    {PLANS.map(plan => {
                      const price = getPrice(plan);
                      return (
                        <div
                          key={plan.id}
                          onClick={() => setSelectedPlan(plan.id)}
                          className={`p-3.5 rounded-xl border-2 cursor-pointer transition-all ${selectedPlan === plan.id ? 'border-emerald-500 bg-emerald-50' : 'border-gray-100 hover:border-gray-300'}`}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${selectedPlan === plan.id ? 'border-emerald-500 bg-emerald-500' : 'border-gray-300'}`}>
                                {selectedPlan === plan.id && <div className="w-2 h-2 rounded-full bg-white" />}
                              </div>
                              <span className="text-sm font-bold text-gray-900">{plan.name}</span>
                              {plan.badge && <span className="text-[10px] font-bold px-1.5 py-0.5 rounded" style={{ background: plan.bg, color: plan.color }}>{plan.badge}</span>}
                            </div>
                            <span className="text-sm font-black" style={{ color: plan.color }}>
                              {price === 0 ? '무료' : `₩${price.toLocaleString()}/월`}
                            </span>
                          </div>
                          {plan.limit && <p className="text-[10px] text-red-500 mt-1 ml-6">{plan.limit}</p>}
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex gap-2">
                    <button onClick={() => setStep('areas')} className="flex-1 py-3 border border-gray-200 rounded-xl text-sm font-bold text-gray-600 hover:bg-gray-50">이전</button>
                    <button
                      onClick={handleSubmit}
                      disabled={isSubmitting}
                      className="flex-2 flex-1 py-3 rounded-xl text-sm font-bold text-white flex items-center justify-center gap-2 disabled:opacity-40"
                      style={{ background: 'linear-gradient(135deg, #0a3d1f, #1a7a40)' }}
                    >
                      {isSubmitting ? <Loader2 size={16} className="animate-spin" /> : <CreditCard size={16} />}
                      {selectedPlan === 'FREE' ? '무료로 시작' : '결제 후 시작'}
                    </button>
                  </div>
                </div>
              )}

              {/* 완료 */}
              {step === 'done' && (
                <div className="text-center py-6 space-y-4">
                  <div className="w-16 h-16 rounded-2xl mx-auto flex items-center justify-center" style={{ background: 'linear-gradient(135deg,#0a3d1f,#1a7a40)' }}>
                    <CheckCircle size={32} className="text-white" />
                  </div>
                  <h3 className="text-xl font-black text-gray-900">신청 완료!</h3>
                  <p className="text-sm text-gray-500 leading-relaxed">
                    {selectedPlan === 'FREE'
                      ? '파트너 등록이 완료됐습니다.\n지금 바로 매칭이 시작됩니다!'
                      : `${PLANS.find(p => p.id === selectedPlan)?.name} 플랜 신청이 접수됐습니다.\n결제 안내를 이메일로 발송해 드립니다.`}
                  </p>
                  <div className="bg-gray-50 rounded-xl p-4 text-left space-y-1 text-sm border border-gray-100">
                    <p className="font-bold text-gray-900">{businessName}</p>
                    <p className="text-gray-500">{ownerPhone} · {ownerEmail}</p>
                    <p className="text-emerald-600 font-bold">{PLANS.find(p => p.id === selectedPlan)?.name} 플랜 · {billing === 'yearly' ? '연간 결제' : '월간 결제'}</p>
                  </div>
                  <div className="flex gap-2">
                    <Link to="/dashboard" onClick={() => setShowSignup(false)} className="flex-1 py-3 rounded-xl text-sm font-bold text-white text-center" style={{ background: 'linear-gradient(135deg,#0a3d1f,#1a7a40)' }}>
                      대시보드 보기
                    </Link>
                    <button onClick={() => { setShowSignup(false); setStep('info'); }} className="flex-1 py-3 rounded-xl text-sm font-bold bg-gray-100 text-gray-700">
                      닫기
                    </button>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}

    </div>
  );
}
