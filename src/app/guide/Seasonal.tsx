import { Helmet } from 'react-helmet-async';
import GuideLayout from './GuideLayout';

export default function Seasonal() {
  return (
    <>
      <Helmet>
        <title>계절별 의류 정리 타이밍 가이드 | 클린수거함</title>
        <meta name="description" content="봄·여름·가을·겨울별 최적의 의류 정리 시기와 수거함 이용 타이밍을 알려드립니다." />
      </Helmet>
      <GuideLayout title="계절별 의류 정리 타이밍" description="언제 정리하는 게 가장 좋을까요? 계절별 최적의 의류 정리 시기와 수거함 이용 팁을 정리했습니다." category="계절 가이드" readTime="3분">
        <div className="space-y-5">
          <p className="text-sm text-gray-700 leading-relaxed">의류수거함 이용률이 가장 높은 시기는 계절이 바뀌는 환절기입니다. 이 시기에 정리하면 수거함이 빨리 포화되므로 조금 일찍 움직이는 것이 좋습니다.</p>

          <div className="space-y-3">
            {[
              { season: '🌸 봄 (2~3월)', title: '겨울옷 정리 시즌', tip: '두꺼운 패딩·코트·니트를 정리할 최적의 타이밍입니다. 2월 말~3월 초가 수거함 여유 공간이 있는 마지막 시점입니다. 3월 중순부터 급격히 포화됩니다.', items: ['패딩·다운점퍼','두꺼운 코트·오버코트','울 니트·스웨터','목도리·장갑·모자'] },
              { season: '☀️ 여름 (5~6월)', title: '봄옷·얇은 아우터 정리', tip: '봄옷을 꺼내보고 맞지 않거나 오래된 것을 정리하기 좋은 시기입니다. 여름 시작 전 수거함 여유 공간이 상대적으로 많습니다.', items: ['봄 재킷·블레이저','가디건·얇은 니트','얇은 청바지','봄 원피스'] },
              { season: '🍂 가을 (8~9월)', title: '여름옷 정리 + 겨울옷 점검', tip: '가장 바쁜 수거 시즌입니다. 여름옷을 정리하면서 입지 않는 여름 의류를 수거함에 투입하세요. 9월 초~중순에 정리를 마치는 것이 좋습니다.', items: ['반팔 티셔츠','반바지·숏팬츠','여름 원피스·린넨류','수영복(단, 내구성 확인 후)'] },
              { season: '❄️ 겨울 (11~12월)', title: '가을옷 정리', tip: '수거함 이용이 가장 뜸한 시기입니다. 겨울철 수거함 활용도가 낮아 오래 보관되는 경향이 있습니다. 급하지 않다면 봄으로 미루는 것도 방법입니다.', items: ['얇은 트렌치코트','가을 재킷','체크무늬 셔츠','가벼운 카디건'] },
            ].map(({ season, title, tip, items }) => (
              <div key={season} className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm">
                <div className="flex items-center gap-2 mb-2"><span className="text-lg">{season.split(' ')[0]}</span><div><p className="text-xs font-bold text-blue-600">{season.split(' ').slice(1).join(' ')}</p><h3 className="text-sm font-bold text-gray-900">{title}</h3></div></div>
                <p className="text-xs text-gray-600 leading-relaxed mb-2">{tip}</p>
                <div className="flex flex-wrap gap-1">{items.map(i => <span key={i} className="text-[10px] bg-gray-100 text-gray-600 px-2 py-0.5 rounded font-medium">{i}</span>)}</div>
              </div>
            ))}
          </div>
        </div>
      </GuideLayout>
    </>
  );
}
