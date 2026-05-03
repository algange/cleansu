import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export default function Terms() {
  const today = new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' });

  return (
    <div className="min-h-screen bg-gray-50">
      <Helmet>
        <title>이용약관 | 클린수거함</title>
        <meta name="description" content="클린수거함 서비스 이용약관입니다. 서비스 이용 전 반드시 확인하세요." />
      </Helmet>

      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-4 h-14 flex items-center gap-3">
          <Link to="/" className="p-2 -ml-2 rounded-full hover:bg-gray-100 text-gray-600"><ArrowLeft size={20} /></Link>
          <h1 className="text-base font-bold text-gray-900">이용약관</h1>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-6 pb-16">
        <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm space-y-6 text-sm text-gray-700 leading-relaxed">
          <div>
            <p className="text-xs text-gray-400 mb-2">시행일: {today}</p>
            <p>본 약관은 클린수거함(이하 "서비스")이 제공하는 의류수거함 위치 안내 및 방문 수거 중개 서비스의 이용 조건 및 절차, 이용자와 서비스 간의 권리·의무·책임 사항을 규정합니다.</p>
          </div>

          {[
            {
              title: '제1조 (목적)',
              content: '본 약관은 클린수거함 서비스(이하 "서비스")를 이용함에 있어 서비스와 이용자 간의 권리, 의무 및 책임사항, 기타 필요한 사항을 규정함을 목적으로 합니다.'
            },
            {
              title: '제2조 (서비스 제공)',
              content: `서비스는 다음과 같은 내용을 제공합니다.

1. 전국 의류수거함 위치 정보 제공 (지도 기반)
2. 의류수거함 정보 제보 및 업데이트 기능
3. 방문 수거 신청 및 수거 업체 중개 서비스
4. 단골 수거함 등록 및 관리
5. 의류수거 관련 정보 및 가이드 콘텐츠 제공

서비스는 운영상 필요한 경우 서비스 내용을 변경할 수 있으며, 이 경우 사전에 공지합니다.`
            },
            {
              title: '제3조 (이용자의 의무)',
              content: `이용자는 다음 행위를 하여서는 안 됩니다.

1. 허위 정보 제보 또는 수거 신청
2. 타인의 정보를 도용하여 서비스 이용
3. 서비스의 정상적인 운영을 방해하는 행위
4. 서비스를 통해 취득한 정보를 무단으로 상업적으로 활용하는 행위
5. 기타 관련 법령에 위반되는 행위`
            },
            {
              title: '제4조 (방문 수거 서비스)',
              content: `방문 수거 서비스는 이용자와 수거 업체를 중개하는 플랫폼 서비스입니다.

1. 서비스는 수거 업체의 직접적인 수거 행위에 대해 책임지지 않습니다.
2. 수거 일정, 수거 품질 등은 매칭된 파트너 업체와 직접 협의하시기 바랍니다.
3. 수거 거부 기준(오염 의류, 금지 품목 등)은 각 업체의 방침에 따릅니다.
4. 이용자가 허위 정보로 신청한 경우, 서비스 이용이 제한될 수 있습니다.`
            },
            {
              title: '제5조 (서비스 이용 제한)',
              content: `서비스는 이용자가 다음에 해당하는 경우 서비스 이용을 제한하거나 계정을 해지할 수 있습니다.

1. 허위 수거 신청을 반복하는 경우
2. 수거함 위치 정보를 의도적으로 잘못 제보하는 경우
3. 다른 이용자나 수거 업체에게 피해를 주는 행위를 하는 경우
4. 기타 본 약관 및 관련 법령을 위반하는 경우`
            },
            {
              title: '제6조 (책임의 제한)',
              content: `서비스는 다음 사항에 대해 책임을 지지 않습니다.

1. 수거함 위치 정보의 부정확성 (공공 데이터 기반으로 실제와 차이가 있을 수 있음)
2. 수거함 포화 또는 철거로 인한 이용 불가
3. 파트너 수거 업체의 서비스 품질 및 분쟁
4. 이용자 귀책으로 발생한 서비스 이용 장애
5. 불가항력적 사유로 인한 서비스 중단`
            },
            {
              title: '제7조 (광고)',
              content: `서비스는 Google AdSense를 통한 광고를 게재할 수 있습니다. 광고 콘텐츠는 Google의 정책에 따라 게재되며, 서비스는 광고 내용에 대한 책임을 지지 않습니다. 이용자는 서비스 이용 시 광고 게재에 동의하는 것으로 간주됩니다.`
            },
            {
              title: '제8조 (약관의 변경)',
              content: '서비스는 필요한 경우 약관을 변경할 수 있으며, 변경 시 서비스 내 공지를 통해 이용자에게 고지합니다. 변경된 약관의 효력 발생일 이후 서비스를 계속 이용하면 변경 약관에 동의한 것으로 간주됩니다.'
            },
            {
              title: '제9조 (분쟁 해결)',
              content: '서비스 이용과 관련한 분쟁은 대한민국 법률에 따르며, 분쟁 발생 시 서울중앙지방법원을 제1심 관할 법원으로 합니다.'
            },
          ].map(({ title, content }) => (
            <div key={title}>
              <h2 className="text-sm font-bold text-gray-900 mb-2">{title}</h2>
              <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-line">{content}</p>
            </div>
          ))}

          <div className="border-t border-gray-100 pt-4 text-xs text-gray-400 space-x-3 text-center">
            <Link to="/" className="hover:text-gray-600">홈으로</Link>
            <span>·</span>
            <Link to="/privacy" className="hover:text-gray-600">개인정보처리방침</Link>
          </div>
        </div>
      </main>
    </div>
  );
}
