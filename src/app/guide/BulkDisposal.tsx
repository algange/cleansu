import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import GuideLayout from './GuideLayout';

export default function BulkDisposal() {
  return (
    <>
      <Helmet>
        <title>이사·대청소 대량 의류 처리 방법 | 클린수거함 가이드</title>
        <meta name="description" content="이사나 대청소 때 한꺼번에 나오는 대량의 의류를 처리하는 방법을 정리했습니다. 무료 방문 수거부터 기증까지." />
      </Helmet>
      <GuideLayout title="대량 의류 처리 방법" description="이사·대청소 시 한꺼번에 나오는 대량 의류, 수거함에 다 넣으면 안 됩니다. 올바른 방법을 알려드립니다." category="대량 처리" readTime="4분">
        <div className="space-y-5">
          <p className="text-sm text-gray-700 leading-relaxed bg-amber-50 border border-amber-100 rounded-xl p-4">수거함 하나에 한 번에 너무 많은 양을 넣으면 다른 사람이 이용하지 못합니다. 20kg 이상은 방문 수거를 이용해 주세요.</p>

          <div>
            <h2 className="text-base font-bold text-gray-900 mb-3">물량별 처리 방법</h2>
            <div className="space-y-3">
              {[
                { amount: '박스 1~2개 (10kg 미만)', method: '가까운 의류수거함 직접 투입. 여러 수거함에 나눠 투입하면 다른 이용자에게 피해가 없습니다.' },
                { amount: '박스 3~5개 (20kg 내외)', method: '방문 무상수거 신청 권장. 수거 업체가 직접 방문해 가져갑니다. 클린수거함 앱에서 신청하세요.' },
                { amount: '박스 6개 이상 (30kg+)', method: '방문 수거 신청 필수. 신청 시 물량과 사진을 첨부하면 업체 배정이 빠릅니다. 이사 업체를 통해 연결되는 경우도 있습니다.' },
              ].map(({ amount, method }) => (
                <div key={amount} className="bg-white border border-gray-100 rounded-xl p-4">
                  <p className="text-xs font-bold text-blue-600 mb-1">{amount}</p>
                  <p className="text-sm text-gray-700 leading-relaxed">{method}</p>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h2 className="text-base font-bold text-gray-900 mb-3">기증 채널 비교</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead><tr className="bg-gray-100">
                  <th className="text-left p-2 rounded-tl-lg font-bold text-gray-700">채널</th>
                  <th className="text-left p-2 font-bold text-gray-700">특징</th>
                  <th className="text-left p-2 rounded-tr-lg font-bold text-gray-700">적합 물량</th>
                </tr></thead>
                <tbody>
                  {[
                    ['클린수거함 방문수거','무료, 자동 매칭, 간편','20kg+'],
                    ['아름다운가게','고품질 의류 우선, 직접 기증','소~중량'],
                    ['굿윌스토어','브랜드 의류 선호','소~중량'],
                    ['지역 복지관','직접 기증, 지역 취약계층 지원','소량'],
                  ].map(([ch, feat, vol]) => (
                    <tr key={ch} className="border-t border-gray-100">
                      <td className="p-2 font-medium text-gray-800">{ch}</td>
                      <td className="p-2 text-gray-500">{feat}</td>
                      <td className="p-2 text-gray-500">{vol}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <Link to="/" className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-4 rounded-xl flex items-center justify-center gap-2 transition-all text-sm">
            방문 수거 신청하기 →
          </Link>
        </div>
      </GuideLayout>
    </>
  );
}
