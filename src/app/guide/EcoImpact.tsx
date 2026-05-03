import { Helmet } from 'react-helmet-async';
import GuideLayout from './GuideLayout';

export default function EcoImpact() {
  return (
    <>
      <Helmet>
        <title>헌옷 기부의 환경적 효과 | 클린수거함 가이드</title>
        <meta name="description" content="내가 버린 헌옷 한 벌이 환경에 미치는 영향과, 올바른 기부가 만들어내는 긍정적 효과를 수치로 알아봅니다." />
      </Helmet>
      <GuideLayout title="헌옷 기부의 환경적 효과" description="의류 폐기물은 세계 탄소 배출의 10%를 차지합니다. 헌옷 한 벌을 기증하는 것이 환경에 어떤 차이를 만드는지 알아봅니다." category="환경 효과" readTime="4분">
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3">
            {[['🌊','면 티셔츠 1장 생산','물 2,700리터 소비'],['💨','청바지 1벌 생산','CO₂ 33.4kg 배출'],['🔋','티셔츠 1장 재활용','CO₂ 2.1kg 절감'],['💧','헌옷 1kg 재활용','물 1만 리터 절약']].map(([icon, label, value]) => (
              <div key={label} className="bg-blue-50 border border-blue-100 rounded-xl p-3 text-center">
                <span className="text-2xl">{icon}</span>
                <p className="text-xs text-gray-500 mt-1">{label}</p>
                <p className="text-sm font-bold text-blue-700 mt-0.5">{value}</p>
              </div>
            ))}
          </div>

          <div>
            <h2 className="text-base font-bold text-gray-900 mb-3">패스트패션의 문제</h2>
            <div className="space-y-2 text-sm text-gray-700 bg-white border border-gray-100 rounded-xl p-4">
              <p>전 세계에서 매년 약 <strong>9,200만 톤</strong>의 의류 폐기물이 발생합니다. 이는 매 초마다 트럭 한 대 분량의 의류가 매립 또는 소각된다는 의미입니다.</p>
              <p className="mt-2">한국에서만 연간 약 <strong>80만 톤</strong>의 의류 폐기물이 발생하며, 이 중 약 30%만이 재활용됩니다. 의류수거함을 통한 재활용률을 높이는 것이 중요합니다.</p>
            </div>
          </div>

          <div>
            <h2 className="text-base font-bold text-gray-900 mb-3">헌옷 기부 vs 폐기 비교</h2>
            <div className="bg-white border border-gray-100 rounded-xl overflow-hidden shadow-sm">
              <table className="w-full text-xs">
                <thead><tr className="bg-gray-50"><th className="p-3 text-left font-bold text-gray-600">항목</th><th className="p-3 text-center font-bold text-green-700">기부/재활용</th><th className="p-3 text-center font-bold text-red-600">매립/소각</th></tr></thead>
                <tbody>
                  {[['CO₂ 배출','절감','추가 배출'],['자원 소비','없음','토지·연료 소비'],['사회적 가치','재판매·기증 가능','없음'],['비용','무료','처리 비용 발생']].map(([item, good, bad]) => (
                    <tr key={item} className="border-t border-gray-50">
                      <td className="p-3 text-gray-700 font-medium">{item}</td>
                      <td className="p-3 text-center text-green-600 font-semibold">{good}</td>
                      <td className="p-3 text-center text-red-500">{bad}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </GuideLayout>
    </>
  );
}
