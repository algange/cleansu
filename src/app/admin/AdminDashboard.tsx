import React, { useEffect, useState } from 'react';
import { Truck, Users, Phone, TrendingUp, CheckCircle, Clock, AlertCircle, RefreshCw } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface Request {
  id: string;
  customer_name: string;
  customer_phone: string;
  address: string;
  details: string;
  status: string;
  created_at: string;
  advertiser_id: string | null;
  advertiser?: { business_name: string; tier: string };
}

const STATUS_MAP: Record<string, { label: string; color: string }> = {
  PENDING:     { label: '대기', color: 'bg-amber-100 text-amber-700' },
  MATCHED:     { label: '매칭됨', color: 'bg-blue-100 text-blue-700' },
  CONTACTED:   { label: '연락됨', color: 'bg-purple-100 text-purple-700' },
  IN_PROGRESS: { label: '진행중', color: 'bg-indigo-100 text-indigo-700' },
  COMPLETED:   { label: '완료', color: 'bg-green-100 text-green-700' },
  CANCELLED:   { label: '취소', color: 'bg-gray-100 text-gray-500' },
};

export default function AdminDashboard() {
  const [requests, setRequests] = useState<Request[]>([]);
  const [advertisers, setAdvertisers] = useState<any[]>([]);
  const [stats, setStats] = useState({ total: 0, pending: 0, matched: 0, completed: 0, monthRevenue: 0 });
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'requests' | 'advertisers'>('requests');

  const fetchData = async () => {
    setLoading(true);
    try {
      // 수거 신청 목록
      const { data: reqs } = await supabase
        .from('collection_requests')
        .select('*, advertiser:advertiser_id(business_name, tier)')
        .order('created_at', { ascending: false })
        .limit(50);

      // 광고주 목록
      const { data: advs } = await supabase
        .from('advertiser')
        .select('*')
        .order('created_at', { ascending: false });

      if (reqs) {
        setRequests(reqs);
        setStats({
          total: reqs.length,
          pending: reqs.filter(r => r.status === 'PENDING').length,
          matched: reqs.filter(r => r.status === 'MATCHED').length,
          completed: reqs.filter(r => r.status === 'COMPLETED').length,
          monthRevenue: (advs || []).filter(a => a.tier === 'GOLD').length * 99000 + (advs || []).filter(a => a.tier === 'SILVER').length * 49000,
        });
      }
      if (advs) setAdvertisers(advs);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const updateStatus = async (id: string, status: string) => {
    await supabase.from('collection_requests').update({ status, updated_at: new Date().toISOString() }).eq('id', id);
    setRequests(prev => prev.map(r => r.id === id ? { ...r, status } : r));
  };

  const approveAdvertiser = async (id: string) => {
    await supabase.from('advertiser').update({ is_approved: true }).eq('id', id);
    setAdvertisers(prev => prev.map(a => a.id === id ? { ...a, is_approved: true } : a));
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-6xl mx-auto">
        {/* 헤더 */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-black text-gray-900">관리자 대시보드</h1>
            <p className="text-sm text-gray-400 mt-0.5">클린수거함 운영 현황</p>
          </div>
          <button onClick={fetchData} className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-800 px-3 py-2 rounded-xl hover:bg-gray-100 transition-all">
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} /> 새로고침
          </button>
        </div>

        {/* 통계 카드 */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
          {[
            { label: '전체 신청', value: stats.total, icon: Truck, color: 'text-gray-900' },
            { label: '대기 중', value: stats.pending, icon: Clock, color: 'text-amber-600' },
            { label: '매칭됨', value: stats.matched, icon: CheckCircle, color: 'text-blue-600' },
            { label: '완료', value: stats.completed, icon: TrendingUp, color: 'text-green-600' },
            { label: '월 수익 예상', value: `₩${stats.monthRevenue.toLocaleString()}`, icon: Users, color: 'text-emerald-600', wide: true },
          ].map(({ label, value, icon: Icon, color, wide }) => (
            <div key={label} className={`bg-white rounded-2xl border border-gray-100 p-4 ${wide ? 'col-span-2 md:col-span-1' : ''}`}>
              <div className="flex items-center gap-2 mb-2">
                <Icon size={15} className={color} />
                <span className="text-xs text-gray-400">{label}</span>
              </div>
              <p className={`text-2xl font-bold ${color}`}>{value}</p>
            </div>
          ))}
        </div>

        {/* 탭 */}
        <div className="flex gap-1 mb-4 bg-gray-100 p-1 rounded-xl w-fit">
          {(['requests', 'advertisers'] as const).map(t => (
            <button key={t} onClick={() => setTab(t)} className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${tab === t ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>
              {t === 'requests' ? `수거 신청 (${stats.total})` : `파트너 업체 (${advertisers.length})`}
            </button>
          ))}
        </div>

        {/* 수거 신청 목록 */}
        {tab === 'requests' && (
          <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
            {loading ? (
              <div className="p-12 text-center text-gray-400">불러오는 중...</div>
            ) : requests.length === 0 ? (
              <div className="p-12 text-center text-gray-400">
                <AlertCircle size={32} className="mx-auto mb-3 text-gray-300" />
                수거 신청이 없습니다
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-b border-gray-100">
                    <tr>
                      {['신청일시', '이름', '연락처', '주소', '상태', '매칭 업체', '액션'].map(h => (
                        <th key={h} className="text-left px-4 py-3 text-xs font-bold text-gray-500">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {requests.map(req => (
                      <tr key={req.id} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                        <td className="px-4 py-3 text-xs text-gray-400 whitespace-nowrap">{new Date(req.created_at).toLocaleDateString('ko-KR', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })}</td>
                        <td className="px-4 py-3 font-semibold text-gray-800">{req.customer_name || '-'}</td>
                        <td className="px-4 py-3 text-gray-600">
                          <a href={`tel:${req.customer_phone}`} className="flex items-center gap-1 hover:text-emerald-600">
                            <Phone size={12} />{req.customer_phone}
                          </a>
                        </td>
                        <td className="px-4 py-3 text-gray-500 max-w-[180px] truncate">{req.address}</td>
                        <td className="px-4 py-3">
                          <span className={`text-[11px] px-2 py-0.5 rounded font-bold ${STATUS_MAP[req.status]?.color || 'bg-gray-100 text-gray-500'}`}>
                            {STATUS_MAP[req.status]?.label || req.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-gray-500">{(req as any).advertiser?.business_name || <span className="text-amber-500">미매칭</span>}</td>
                        <td className="px-4 py-3">
                          <select
                            value={req.status}
                            onChange={e => updateStatus(req.id, e.target.value)}
                            className="text-xs border border-gray-200 rounded-lg px-2 py-1 outline-none bg-white"
                          >
                            {Object.entries(STATUS_MAP).map(([val, { label }]) => (
                              <option key={val} value={val}>{label}</option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* 파트너 업체 목록 */}
        {tab === 'advertisers' && (
          <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-100">
                  <tr>
                    {['업체명', '플랜', '담당자', '연락처', '서비스 지역', '상태', '액션'].map(h => (
                      <th key={h} className="text-left px-4 py-3 text-xs font-bold text-gray-500">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {advertisers.map(adv => (
                    <tr key={adv.id} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3 font-semibold text-gray-800">{adv.business_name}</td>
                      <td className="px-4 py-3">
                        <span className={`text-[11px] px-2 py-0.5 rounded font-bold ${adv.tier === 'GOLD' ? 'bg-amber-100 text-amber-700' : adv.tier === 'SILVER' ? 'bg-gray-200 text-gray-700' : 'bg-emerald-100 text-emerald-700'}`}>{adv.tier}</span>
                      </td>
                      <td className="px-4 py-3 text-gray-600">{adv.owner_name || '-'}</td>
                      <td className="px-4 py-3 text-gray-500 text-xs">{adv.owner_phone}</td>
                      <td className="px-4 py-3 text-xs text-gray-400 max-w-[160px] truncate">{(adv.service_areas || []).slice(0,3).join(', ')}</td>
                      <td className="px-4 py-3">
                        <span className={`text-[11px] px-2 py-0.5 rounded font-bold ${adv.is_approved ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>
                          {adv.is_approved ? '승인됨' : '대기'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {!adv.is_approved && (
                          <button onClick={() => approveAdvertiser(adv.id)} className="text-xs bg-emerald-600 text-white px-3 py-1.5 rounded-lg hover:bg-emerald-700 transition-colors font-bold">
                            승인
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
