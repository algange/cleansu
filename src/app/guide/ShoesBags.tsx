import { Helmet } from 'react-helmet-async';
import GuideLayout from './GuideLayout';

export default function ShoesBags() {
  return (
    <>
      <Helmet>
        <title>신발·가방 의류수거함 이용 방법 | 클린수거함 가이드</title>
        <meta name="description" content="신발과 가방을 의류수거함에 올바르게 투입하는 방법을 알려드립니다. 포장 방법, 불가 품목, 상태 기준까지." />
      </Helmet>
      <GuideLayout title="신발·가방 수거함 이용 방법" description="신발과 가방은 의류와 투입 방법이 조금 다릅니다. 올바른 방법을 알아두세요." category="품목별 가이드" readTime="3분">
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-4">
            <div className="bg-white border border-gray-100 rounded-xl p-5 shadow-sm">
              <h2 className="text-base font-bold text-gray-900 mb-3">👟 신발 수거 방법</h2>
              <div className="space-y-2 text-sm text-gray-700">
                <p><strong className="text-green-700">✓ 반드시 한 켤레씩 묶어서</strong> 투입하세요. 짝짝이 신발은 재활용이 불가합니다.</p>
                <p><strong className="text-green-700">✓ 세탁 후 건조된 상태</strong>로 투입하세요. 흙이 묻은 채로 넣으면 다른 의류가 오염됩니다.</p>
                <p><strong className="text-red-600">✗ 고무장화, 등산화(금속 부품 포함), 스키 부츠</strong>는 수거 불가입니다.</p>
                <p><strong className="text-red-600">✗ 밑창이 완전히 닳거나 뜯어진 신발</strong>은 종량제 봉투에 버리세요.</p>
              </div>
            </div>

            <div className="bg-white border border-gray-100 rounded-xl p-5 shadow-sm">
              <h2 className="text-base font-bold text-gray-900 mb-3">👜 가방 수거 방법</h2>
              <div className="space-y-2 text-sm text-gray-700">
                <p><strong className="text-green-700">✓ 내용물을 모두 꺼내고</strong> 투입하세요. 포켓 안까지 확인하세요.</p>
                <p><strong className="text-green-700">✓ 지퍼·버클이 작동하는 가방</strong>이 재활용 가치가 높습니다.</p>
                <p><strong className="text-red-600">✗ 캐리어(바퀴 달린 여행 가방)</strong>는 대형 구조물로 수거함 투입 불가입니다.</p>
                <p><strong className="text-red-600">✗ 금속 프레임 가방, 단단한 케이스</strong>는 별도 수거 채널을 이용하세요.</p>
              </div>
            </div>
          </div>

          <div className="bg-blue-50 border border-blue-100 rounded-xl p-4">
            <h2 className="text-sm font-bold text-blue-800 mb-2">상태별 처리 기준</h2>
            <div className="space-y-2 text-sm">
              {[['A급 (거의 새것)', '직접 재판매 또는 해외 수출','text-green-700'],['B급 (사용감 있음)', '분류 후 재판매 또는 수출','text-blue-700'],['C급 (손상·변형)', '수선 후 재활용 또는 소재 분리','text-amber-700'],['폐기 대상', '세탁 불가 오염·악취·곰팡이','text-red-700']].map(([grade, desc, color]) => (
                <div key={grade} className="flex gap-2"><span className={`text-xs font-bold ${color} min-w-[90px]`}>{grade}</span><span className="text-xs text-gray-600">{desc}</span></div>
              ))}
            </div>
          </div>
        </div>
      </GuideLayout>
    </>
  );
}
