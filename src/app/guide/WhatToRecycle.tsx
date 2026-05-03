import { Helmet } from 'react-helmet-async';
import GuideLayout from './GuideLayout';

export default function WhatToRecycle() {
  return (
    <>
      <Helmet>
        <title>의류수거함 수거 가능 품목 완전 정리 | 클린수거함 가이드</title>
        <meta name="description" content="의류수거함에 넣을 수 있는 품목과 절대 넣으면 안 되는 품목을 한눈에 정리했습니다. 헌옷·신발·가방·벨트 수거 기준을 확인하세요." />
      </Helmet>
      <GuideLayout title="의류수거함 수거 가능 품목 완전 정리" description="어떤 물건을 넣을 수 있는지, 절대 넣으면 안 되는 것은 무엇인지 명확하게 알려드립니다." category="수거 기준" readTime="3분">
        <div className="space-y-5">
          <div className="bg-green-50 border border-green-100 rounded-xl p-4">
            <h2 className="text-base font-bold text-green-800 mb-3">✅ 투입 가능 품목</h2>
            <div className="grid grid-cols-2 gap-2">
              {[['의류 전반','티셔츠·바지·치마·원피스·점퍼·코트'],['신발','운동화·구두·샌들 (한 켤레씩 묶어서)'],['가방','핸드백·백팩·숄더백·에코백'],['소품','벨트·모자·스카프·장갑'],['교복·작업복','세탁 후 청결한 상태에 한함'],['아동복','크기 무관, 청결한 상태']].map(([cat, desc]) => (
                <div key={cat} className="bg-white rounded-lg p-3 border border-green-100">
                  <p className="text-xs font-bold text-green-700">{cat}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{desc}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-red-50 border border-red-100 rounded-xl p-4">
            <h2 className="text-base font-bold text-red-800 mb-3">❌ 투입 절대 금지</h2>
            <ul className="space-y-2">
              {[['솜이불·베개·쿠션','포화 유발 및 재활용 불가'],['카펫·매트·커튼','대형 직물류는 대형폐기물 처리'],['우산','금속·플라스틱 혼합 구조물'],['젖거나 오염된 의류','냄새·곰팡이 발생으로 전량 폐기'],['장난감·인형','의류 아닌 품목'],['전자기기','별도 전자폐기물 처리'],['음식물·생활쓰레기','당연히 금지']].map(([item, reason]) => (
                <li key={item} className="flex gap-3 text-sm">
                  <span className="text-red-500 shrink-0">✗</span>
                  <div><span className="font-semibold text-gray-800">{item}</span><span className="text-gray-500"> — {reason}</span></div>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-amber-50 border border-amber-100 rounded-xl p-4">
            <h2 className="text-sm font-bold text-amber-800 mb-2">💡 핵심 원칙</h2>
            <p className="text-sm text-gray-700 leading-relaxed">"이걸 받는 사람이 바로 입을 수 있을까?"라는 기준으로 판단하세요. 세탁된 상태에서 착용 가능한 의류만 투입하는 것이 원칙입니다. 오염·파손·악취가 있는 의류는 종량제 봉투에 버리는 것이 맞습니다.</p>
          </div>

          <div>
            <h2 className="text-base font-bold text-gray-900 mb-3">品목별 상세 기준</h2>
            <div className="space-y-3">
              {[
                { title: '신발', content: '반드시 한 켤레씩 끈이나 테이프로 묶어서 투입하세요. 짝짝이 신발은 재활용이 불가합니다. 심하게 닳은 밑창, 악취가 심한 신발은 폐기하세요.' },
                { title: '가방', content: '금속 지퍼나 버클이 부러진 경우 수거 거부될 수 있습니다. 명품 브랜드 가방도 수거 가능하지만, 해외 재판매를 위해 상태가 양호해야 합니다.' },
                { title: '아동복', content: '성인복과 함께 투입해도 됩니다. 신생아 의류, 기저귀, 유아용 용품은 의류 수거함이 아닌 별도 기관(사회복지관, 아름다운가게 등)에 기증하는 것을 권장합니다.' },
              ].map(({ title, content }) => (
                <div key={title} className="bg-white border border-gray-100 rounded-xl p-4">
                  <h3 className="text-sm font-bold text-gray-900 mb-1">{title}</h3>
                  <p className="text-sm text-gray-600 leading-relaxed">{content}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </GuideLayout>
    </>
  );
}
