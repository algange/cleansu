import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export default function Privacy() {
  const today = new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' });

  return (
    <div className="min-h-screen bg-gray-50">
      <Helmet>
        <title>개인정보처리방침 | 클린수거함</title>
        <meta name="description" content="클린수거함 서비스의 개인정보 수집, 이용, 보관, 파기에 관한 방침을 안내합니다." />
      </Helmet>

      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-4 h-14 flex items-center gap-3">
          <Link to="/" className="p-2 -ml-2 rounded-full hover:bg-gray-100 text-gray-600"><ArrowLeft size={20} /></Link>
          <h1 className="text-base font-bold text-gray-900">개인정보처리방침</h1>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-6 pb-16">
        <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm space-y-6 text-sm text-gray-700 leading-relaxed">
          <div>
            <p className="text-xs text-gray-400 mb-2">시행일: {today}</p>
            <p>클린수거함(이하 "서비스")은 이용자의 개인정보를 중요하게 생각하며, 「개인정보 보호법」에 따라 개인정보를 보호하고 이와 관련한 고충을 신속하고 원활하게 처리할 수 있도록 다음과 같이 개인정보처리방침을 수립·공개합니다.</p>
          </div>

          {[
            {
              title: '1. 수집하는 개인정보 항목',
              content: `서비스는 회원가입 및 서비스 이용 과정에서 아래와 같은 개인정보를 수집합니다.

[필수 항목]
• 소셜 로그인(카카오): 닉네임, 프로필 사진, 카카오 고유 식별자
• 방문 수거 신청: 이름, 연락처(전화번호), 수거 주소
• 서비스 이용 과정에서 자동 수집: 접속 IP, 브라우저 종류, 접속 일시, 서비스 이용 기록

[선택 항목]
• 프로필 설정: 관심 지역, 기본 주소
• 수거 신청 시 첨부 이미지(물품 사진)`
            },
            {
              title: '2. 개인정보 수집 및 이용 목적',
              content: `수집된 개인정보는 다음 목적으로만 이용됩니다.

• 회원 가입 및 본인 확인
• 방문 수거 서비스 제공 (수거 업체 매칭, 연락처 전달)
• 단골 수거함 저장 기능 제공
• 서비스 개선 및 통계 분석 (비식별화 처리 후 활용)
• 고객 문의 및 분쟁 처리`
            },
            {
              title: '3. 개인정보 보유 및 이용 기간',
              content: `수집된 개인정보는 서비스 탈퇴 시 즉시 파기합니다. 단, 관계 법령에 의해 보존이 필요한 경우 아래 기간 동안 보관합니다.

• 계약 또는 청약철회 등에 관한 기록: 5년 (전자상거래법)
• 소비자 불만 또는 분쟁처리에 관한 기록: 3년 (전자상거래법)
• 접속에 관한 기록: 3개월 (통신비밀보호법)`
            },
            {
              title: '4. 개인정보의 제3자 제공',
              content: `서비스는 이용자의 동의 없이 개인정보를 제3자에게 제공하지 않습니다. 다만, 방문 수거 신청 시 매칭된 수거 업체에게 이름, 연락처, 수거 주소가 제공됩니다. 이에 동의하지 않을 경우 방문 수거 신청을 이용할 수 없습니다.

법령에 따라 수사기관 등이 개인정보를 요청하는 경우, 관계 법령에 따라 제공할 수 있습니다.`
            },
            {
              title: '5. 개인정보 처리 위탁',
              content: `서비스는 원활한 운영을 위해 다음과 같이 개인정보 처리를 위탁하고 있습니다.

• Supabase (데이터 저장 및 인증 서비스): 회원 정보, 서비스 이용 데이터 관리
• Kakao (소셜 로그인): 인증 처리
• Google (AdSense): 맞춤형 광고 게재 (쿠키 기반)`
            },
            {
              title: '6. 이용자의 권리',
              content: `이용자는 언제든지 다음과 같은 권리를 행사할 수 있습니다.

• 개인정보 열람 요청
• 개인정보 정정·삭제 요청
• 개인정보 처리 정지 요청
• 서비스 탈퇴(자동으로 모든 개인정보 삭제)

권리 행사는 앱 내 프로필 설정 페이지 또는 하단 연락처로 요청하실 수 있습니다.`
            },
            {
              title: '7. 쿠키 사용 안내',
              content: `서비스는 Google AdSense 광고 서비스를 이용하며, Google이 쿠키를 통해 광고를 게재할 수 있습니다. Google의 광고 쿠키 설정은 Google 광고 설정 페이지에서 변경할 수 있습니다.

브라우저 설정을 통해 쿠키를 거부할 수 있으나, 일부 서비스 기능 이용이 제한될 수 있습니다.`
            },
            {
              title: '8. 개인정보 보호책임자',
              content: `개인정보 관련 문의, 불만 처리, 피해 구제 등에 관한 사항은 아래 연락처로 문의하여 주시기 바랍니다.

• 이메일: privacy@cleansu.kr
• 처리 기간: 영업일 기준 3일 이내 회신

개인정보 처리에 관한 고충을 신고·상담하기 위해서는 개인정보침해신고센터(privacy.kisa.or.kr, 국번없이 118)에 신고하실 수 있습니다.`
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
            <Link to="/terms" className="hover:text-gray-600">이용약관</Link>
          </div>
        </div>
      </main>
    </div>
  );
}
