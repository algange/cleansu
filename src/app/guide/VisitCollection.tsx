import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import GuideLayout from './GuideLayout';

export default function VisitCollection() {
  return (
    <>
      <Helmet>
        <title>방문 수거 신청 방법 완벽 가이드 | 클린수거함</title>
        <meta name="description" content="무거운 헌옷 직접 안 옮겨도 됩니다. 방문 무상수거 신청 방법, 조건, 준비사항을 단계별로 안내합니다." />
      </Helmet>
      <GuideLayout title="방문 수거 신청 방법 완벽 가이드" description="20kg 이상 헌옷이 있다면 수거함까지 옮길 필요가 없습니다. 방문 무상수거 신청 전 과정을 알려드립니다." category="방문 수거" readTime="5분">
        <div className="space-y-5">
          <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-4">
            <h2 className="text-sm font-bold text-emerald-800 mb-2">방문 수거가 가능한 조건</h2>
            <ul className="space-y-1.5 text-sm text-gray-700">
              <li className="flex gap-2"><span className="text-emerald-600 font-bold">✓</span> 의류·신발·가방 등 합산 20kg(라면박스 3~4개) 이상</li>
              <li className="flex gap-2"><span className="text-emerald-600 font-bold">✓</span> 수거 가능 지역 내 거주 (지역 파트너 업체 배정)</li>
              <li className="flex gap-2"><span className="text-emerald-600 font-bold">✓</span> 수거 당일 현장 인계 가능 (또는 문 앞 보관 동의)</li>
            </ul>
          </div>

          <div>
            <h2 className="text-base font-bold text-gray-900 mb-3">신청 과정</h2>
            <div className="space-y-3">
              {[
                { step: '1', title: '지도에서 수거함 마커 클릭', content: '클린수거함 지도(홈)에서 원하는 수거함 마커를 클릭하면 하단에 상세 패널이 나타납니다.' },
                { step: '2', title: '방문 수거 버튼 클릭', content: '패널 하단의 파란색 "방문 수거" 버튼을 누릅니다. 로그인이 필요합니다. 카카오 1초 로그인을 지원합니다.' },
                { step: '3', title: '신청서 작성', content: '이름, 연락처, 수거 주소(주소 검색 지원), 예상 수거량, 요청사항을 입력합니다. 물품 사진을 최대 3장 첨부하면 업체 매칭이 더 빠릅니다.' },
                { step: '4', title: '업체 자동 매칭', content: '입력한 주소를 기준으로 해당 지역 담당 파트너 업체가 자동 배정됩니다. 매칭된 업체 정보와 연락처가 화면에 표시됩니다.' },
                { step: '5', title: '업체 연락 대기', content: '배정된 업체에서 입력하신 연락처로 수거 일정을 안내드립니다. 평균 2~4시간 내 연락이 옵니다.' },
              ].map(({ step, title, content }) => (
                <div key={step} className="bg-white border border-gray-100 rounded-xl p-4 flex gap-3">
                  <span className="w-7 h-7 rounded-full bg-emerald-600 text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">{step}</span>
                  <div><h3 className="text-sm font-bold text-gray-900 mb-1">{title}</h3><p className="text-sm text-gray-600 leading-relaxed">{content}</p></div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-blue-50 border border-blue-100 rounded-xl p-4">
            <h2 className="text-sm font-bold text-blue-800 mb-2">자주 묻는 질문</h2>
            <div className="space-y-3">
              {[
                ['비용이 드나요?', '20kg 이상 의류·잡화 수거는 완전 무료입니다. 가구나 가전제품 등은 별도 비용이 발생할 수 있습니다.'],
                ['업체가 없는 지역은요?', '파트너 업체가 없는 지역의 신청은 직접 배정됩니다. 처리까지 1~3 영업일이 소요될 수 있습니다.'],
                ['당일 수거도 가능한가요?', '업체 사정에 따라 당일 수거가 가능한 경우도 있습니다. 요청사항에 "당일 수거 희망"을 기재하세요.'],
              ].map(([q, a]) => (
                <div key={q}><p className="text-xs font-bold text-blue-700">Q. {q}</p><p className="text-xs text-gray-600 mt-0.5">A. {a}</p></div>
              ))}
            </div>
          </div>

          <Link to="/" className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-4 rounded-xl flex items-center justify-center gap-2 transition-all text-sm">
            지금 바로 방문 수거 신청하기 →
          </Link>
        </div>
      </GuideLayout>
    </>
  );
}
