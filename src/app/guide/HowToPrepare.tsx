import { Helmet } from 'react-helmet-async';
import GuideLayout from './GuideLayout';

export default function HowToPrepare() {
  return (
    <>
      <Helmet>
        <title>수거 전 올바른 의류 준비법 | 클린수거함 가이드</title>
        <meta name="description" content="의류수거함에 넣기 전 올바른 세탁·정리·포장 방법을 안내합니다. 이렇게 준비해야 헌옷이 실제로 재활용됩니다." />
      </Helmet>
      <GuideLayout title="수거 전 올바른 의류 준비법" description="제대로 준비하지 않으면 재활용이 안 됩니다. 수거함 투입 전 꼭 알아야 할 준비 단계를 알려드립니다." category="준비 방법" readTime="4분">
        <div className="space-y-5">
          <p className="text-sm text-gray-700 leading-relaxed bg-blue-50 border border-blue-100 rounded-xl p-4">의류수거함에 투입된 헌옷의 약 30%는 오염·손상으로 인해 폐기됩니다. 올바른 준비만으로도 더 많은 의류가 실제로 재사용됩니다.</p>

          <div>
            <h2 className="text-base font-bold text-gray-900 mb-3">단계별 준비 과정</h2>
            <div className="space-y-3">
              {[
                { step: '1', title: '분류하기', content: '먼저 의류를 세 가지로 분류하세요: ① 깨끗하고 착용 가능한 것 → 수거함 투입, ② 오염·손상이 심한 것 → 종량제 봉투, ③ 아직 쓸 수 있지만 직접 기증하고 싶은 것 → 아름다운가게 등 기증.' },
                { step: '2', title: '세탁하기', content: '투입 전 반드시 세탁하세요. 세탁 표시가 없는 경우 드라이클리닝을 권장합니다. 악취가 있는 의류는 수거 후 전량 폐기됩니다. 곰팡이가 핀 의류도 마찬가지입니다.' },
                { step: '3', title: '건조 확인', content: '세탁 후 완전히 건조된 상태로만 투입하세요. 젖은 상태로 투입하면 다른 의류도 오염시키고, 수거함 내부에 곰팡이가 생깁니다.' },
                { step: '4', title: '포장하기', content: '비닐봉투나 종이봉투에 담아서 투입하는 것이 좋습니다. 봉투 없이 그냥 넣어도 되지만, 봉투에 담으면 운반 시 청결 유지에 도움이 됩니다. 과도하게 꽉 채운 봉투는 투입구에 걸릴 수 있으니 여유 있게 담으세요.' },
                { step: '5', title: '신발·가방 처리', content: '신발은 한 켤레씩 묶어서 투입하세요. 가방은 내용물을 모두 꺼내고 투입합니다. 가방 안에 포켓이 있다면 한 번 더 확인하세요.' },
              ].map(({ step, title, content }) => (
                <div key={step} className="bg-white border border-gray-100 rounded-xl p-4 flex gap-3">
                  <span className="w-7 h-7 rounded-full bg-blue-600 text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">{step}</span>
                  <div><h3 className="text-sm font-bold text-gray-900 mb-1">{title}</h3><p className="text-sm text-gray-600 leading-relaxed">{content}</p></div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-amber-50 border border-amber-100 rounded-xl p-4">
            <h2 className="text-sm font-bold text-amber-800 mb-2">💡 알아두면 좋은 팁</h2>
            <ul className="space-y-2 text-sm text-gray-700">
              <li>• 계절이 바뀌는 시점(3월, 9월)이 수거함을 이용하기 가장 좋은 시기입니다.</li>
              <li>• 한 번에 너무 많이 넣으면 수거함이 포화 상태가 돼 다른 사람이 이용하지 못합니다. 여러 수거함을 나눠서 이용하세요.</li>
              <li>• 명품 브랜드나 고가 의류는 아름다운가게, 굿윌스토어 등 직접 기증 방식이 더 가치 있게 활용됩니다.</li>
            </ul>
          </div>
        </div>
      </GuideLayout>
    </>
  );
}
