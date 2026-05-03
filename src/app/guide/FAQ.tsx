import { Helmet } from 'react-helmet-async';
import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import GuideLayout from './GuideLayout';

const FAQS = [
  { q: '의류수거함에 넣은 헌옷은 정말 재활용되나요?', a: '네, 수거된 의류의 약 70~90%가 재활용됩니다. 상태가 좋은 것은 국내 재판매, 해외 수출로, 나머지는 업사이클링(걸레·단열재 등)으로 활용됩니다. 오염이 심한 것만 폐기됩니다.' },
  { q: '수거함이 가득 차 있으면 어떻게 해야 하나요?', a: '클린수거함 지도에서 인근의 다른 수거함을 찾아 이용하거나, 20kg 이상이라면 방문 수거를 신청하세요. 포화된 수거함에 억지로 넣으면 의류가 훼손될 수 있습니다.' },
  { q: '세탁하지 않은 옷도 넣을 수 있나요?', a: '안 됩니다. 세탁하지 않은 옷은 수거 업체에서 전량 폐기합니다. 악취나 오염이 있으면 다른 의류도 오염시켜 재활용 전체를 망칩니다. 반드시 세탁 후 건조된 상태로 투입하세요.' },
  { q: '어느 시간에 넣어도 되나요?', a: '의류수거함은 24시간 이용 가능합니다. 다만 이른 새벽이나 늦은 밤에 수거함 주변이 어두운 경우 주의가 필요합니다.' },
  { q: '솜이불은 왜 안 되나요?', a: '솜이불은 부피가 크고 무거워 수거함을 빠르게 포화시키고, 기계 분류가 어렵습니다. 또한 대부분의 솜이불은 재활용 품질 기준에 미치지 못해 폐기됩니다. 솜이불은 폐기물 스티커를 붙여 배출하세요.' },
  { q: '아이 옷도 넣을 수 있나요?', a: '네, 아동복도 투입 가능합니다. 크기와 무관하게 청결한 상태라면 수거됩니다. 신생아·영아 의류는 지역 복지관이나 아름다운가게에 직접 기증하면 더 효과적으로 활용됩니다.' },
  { q: '명품 가방도 넣을 수 있나요?', a: '기술적으로는 가능하지만, 명품 브랜드 가방·의류는 아름다운가게, 당근마켓, 번개장터 등을 통해 직접 판매하거나 전문 기증 채널을 이용하면 더 큰 가치를 만들 수 있습니다.' },
  { q: '수거함 위치가 지도와 다를 때는?', a: '수거함이 철거되거나 이동된 경우 지도 정보와 실제 위치가 다를 수 있습니다. 앱에서 "제보하기" 버튼을 통해 정확한 위치를 신고해 주시면 빠르게 업데이트됩니다.' },
];

export default function FAQ() {
  const [openIdx, setOpenIdx] = useState<number | null>(null);
  return (
    <>
      <Helmet>
        <title>의류수거함 자주 묻는 질문 FAQ | 클린수거함 가이드</title>
        <meta name="description" content="의류수거함 이용 시 자주 묻는 질문과 답변을 모았습니다. 투입 가능 품목, 수거 과정, 방문 수거 신청까지." />
      </Helmet>
      <GuideLayout title="자주 묻는 질문 (FAQ)" description="의류수거함 이용 시 가장 많이 묻는 질문들을 모았습니다." category="FAQ" readTime="5분">
        <div className="space-y-2">
          {FAQS.map((faq, i) => (
            <div key={i} className="bg-white border border-gray-100 rounded-xl overflow-hidden shadow-sm">
              <button onClick={() => setOpenIdx(openIdx === i ? null : i)} className="w-full flex items-center justify-between px-4 py-3.5 text-left">
                <span className="text-sm font-semibold text-gray-900 pr-3">Q. {faq.q}</span>
                <ChevronDown size={16} className={`text-gray-400 shrink-0 transition-transform ${openIdx === i ? 'rotate-180' : ''}`} />
              </button>
              {openIdx === i && (
                <div className="px-4 pb-4 border-t border-gray-50">
                  <p className="text-sm text-gray-600 leading-relaxed pt-3">A. {faq.a}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      </GuideLayout>
    </>
  );
}
