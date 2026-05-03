import { Helmet } from 'react-helmet-async';
import GuideLayout from './GuideLayout';

export default function ApartmentTips() {
  return (
    <>
      <Helmet>
        <title>아파트 단지 의류수거함 이용 팁 | 클린수거함 가이드</title>
        <meta name="description" content="아파트 단지 내 의류수거함 이용 방법, 주의사항, 자체 수거 일정 확인 방법을 알려드립니다." />
      </Helmet>
      <GuideLayout title="아파트 단지 수거함 이용 팁" description="아파트 단지 내 수거함은 공공 수거함과 규정이 다를 수 있습니다. 올바른 이용 방법을 확인하세요." category="이용 팁" readTime="3분">
        <div className="space-y-5">
          <div className="bg-amber-50 border border-amber-100 rounded-xl p-4">
            <h2 className="text-sm font-bold text-amber-800 mb-2">⚠ 단지 내 수거함 특이사항</h2>
            <ul className="space-y-2 text-sm text-gray-700">
              <li>• 일부 단지는 <strong>해당 단지 주민만</strong> 이용 가능합니다.</li>
              <li>• 관리사무소별로 투입 가능 품목 규정이 다를 수 있습니다.</li>
              <li>• 수거 일정이 공공 수거함과 달라 월 1~2회만 수거되는 단지도 있습니다.</li>
            </ul>
          </div>

          <div>
            <h2 className="text-base font-bold text-gray-900 mb-3">단지 수거함 활용 팁</h2>
            <div className="space-y-3">
              {[
                { title: '수거 일정 확인', content: '관리사무소 공지 게시판, 아파트 공식 앱, 엘리베이터 공지를 통해 수거 일정을 미리 확인하세요. 수거 전날 투입하는 것이 가장 좋습니다.' },
                { title: '포화 시 대안', content: '단지 내 수거함이 가득 찬 경우, 클린수거함 지도에서 인근 도로변 공공 수거함을 찾아 이용하거나, 방문 수거를 신청하세요.' },
                { title: '대량 배출 시', content: '이사·대청소 등으로 대량의 의류가 발생한 경우, 단지 수거함 사용 전 관리사무소에 문의하세요. 방문 수거 업체 연계를 도와주는 경우도 있습니다.' },
                { title: '외부인 이용 시', content: '다른 단지의 수거함을 이용할 경우, 해당 단지 입구에서 거절당할 수 있습니다. 인근 공공 도로변 수거함을 이용하는 것을 권장합니다.' },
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
