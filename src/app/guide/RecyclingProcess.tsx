import { Helmet } from 'react-helmet-async';
import GuideLayout from './GuideLayout';

export default function RecyclingProcess() {
  return (
    <>
      <Helmet>
        <title>헌옷은 어디로 가나요? 의류 재활용 과정 | 클린수거함 가이드</title>
        <meta name="description" content="의류수거함에 넣은 헌옷이 실제로 어떻게 처리되는지 알려드립니다. 국내 재사용부터 해외 수출, 업사이클링까지." />
      </Helmet>
      <GuideLayout title="헌옷은 어디로 가나요?" description="수거함에 넣은 내 헌옷이 실제로 어떻게 처리되는지, 재활용 과정 전체를 투명하게 공개합니다." category="재활용 과정" readTime="5분">
        <div className="space-y-5">
          <p className="text-sm text-gray-700 leading-relaxed">의류수거함에 넣은 헌옷은 단순히 버려지는 것이 아닙니다. 수거 업체, 분류 센터, 재판매 업체, 해외 수출 루트를 거쳐 최대한 재활용됩니다.</p>

          <div>
            <h2 className="text-base font-bold text-gray-900 mb-3">헌옷의 여정</h2>
            <div className="space-y-3">
              {[
                { icon: '🚛', title: '수거', desc: '수거 업체가 정기적으로 수거함을 비우고 물량을 분류 센터로 운반합니다.' },
                { icon: '🏭', title: '1차 분류', desc: '상태(A급/B급/C급)와 종류(의류/신발/가방/소품)에 따라 수작업으로 분류됩니다. 이 단계에서 오염·파손이 심한 것은 폐기됩니다.' },
                { icon: '🇰🇷', title: '국내 재판매 (A급)', desc: '상태가 좋은 의류는 국내 빈티지샵, 중고의류 전문점, 플리마켓, 온라인 플랫폼을 통해 재판매됩니다.' },
                { icon: '✈️', title: '해외 수출 (B급)', desc: '국내에서 소화되지 않는 물량은 아프리카(가나·케냐), 동남아(필리핀·베트남), 동유럽으로 수출됩니다. 국제 의류 교역의 핵심 루트입니다.' },
                { icon: '♻️', title: '업사이클링 (C급)', desc: '재사용이 어려운 의류는 걸레·공업용 섬유·건축 단열재 등으로 재가공됩니다. 완전 폐기되는 비율을 최소화하는 과정입니다.' },
                { icon: '🔥', title: '소각/매립 (최하위)', desc: '어떤 방식으로도 처리할 수 없는 극소수의 의류만 소각 또는 매립됩니다. 전체의 약 5~10% 수준입니다.' },
              ].map(({ icon, title, desc }) => (
                <div key={title} className="bg-white border border-gray-100 rounded-xl p-4 flex gap-3">
                  <span className="text-xl shrink-0 mt-0.5">{icon}</span>
                  <div><h3 className="text-sm font-bold text-gray-900 mb-1">{title}</h3><p className="text-sm text-gray-600 leading-relaxed">{desc}</p></div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-blue-50 border border-blue-100 rounded-xl p-4">
            <h2 className="text-sm font-bold text-blue-800 mb-3">환경 효과 수치</h2>
            <div className="grid grid-cols-3 gap-3 text-center">
              {[['청바지 1벌 제조','물 7,500리터 소비'],['면 티셔츠 1장 제조','CO₂ 2.1kg 배출'],['헌옷 1kg 재활용','CO₂ 3.6kg 절감']].map(([label, value]) => (
                <div key={label} className="bg-white rounded-lg p-3 border border-blue-100">
                  <p className="text-xs text-gray-500">{label}</p>
                  <p className="text-xs font-bold text-blue-700 mt-1">{value}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </GuideLayout>
    </>
  );
}
