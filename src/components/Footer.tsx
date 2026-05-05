import { Link } from 'react-router-dom';
import { Recycle, Mail, MapPin, Users, HelpCircle, BookOpen, Building2, Shield, FileText, Trophy } from 'lucide-react';

const NAV_LINKS = [
  { label: '지도 보기',    to: '/',                          icon: <MapPin size={14} className="text-emerald-400" /> },
  { label: '공동 수거',    to: '/pool',                      icon: <Users size={14} className="text-blue-400" /> },
  { label: '분리수거 퀴즈', to: '/quiz',                      icon: <HelpCircle size={14} className="text-amber-400" /> },
  { label: '수거 가이드',  to: '/guide/what-to-recycle',     icon: <BookOpen size={14} className="text-purple-400" /> },
  { label: '에코 랭킹',   to: '/ranking',                   icon: <Trophy size={14} className="text-yellow-400" /> },
  { label: '파트너 등록',  to: '/partner',                   icon: <Building2 size={14} className="text-teal-400" /> },
  { label: '개인정보처리방침', to: '/privacy',               icon: <Shield size={14} className="text-gray-500" /> },
  { label: '이용약관',     to: '/terms',                     icon: <FileText size={14} className="text-gray-500" /> },
];

export default function Footer() {
  return (
    <footer className="bg-gray-900 text-gray-400">

      {/* ── 상단: 브랜드 + 링크 ── */}
      <div className="max-w-6xl mx-auto px-6 py-6">
        <div className="flex flex-col md:flex-row gap-6 md:gap-10">

          {/* 브랜드 */}
          <div className="shrink-0">
            <Link to="/" className="flex items-center gap-2 mb-2">
              <div className="w-7 h-7 rounded-lg flex items-center justify-center bg-emerald-600">
                <Recycle size={14} className="text-white" />
              </div>
              <span className="text-white font-black text-base">
                클린<span className="text-emerald-400">수거함</span>
              </span>
            </Link>
            <a href="mailto:algange.lee@gmail.com"
              className="flex items-center gap-1 text-xs text-gray-600 hover:text-emerald-400 transition-colors">
              <Mail size={11} /> algange.lee@gmail.com
            </a>
          </div>

          {/* 메뉴 링크 */}
          <nav className="grid grid-cols-2 sm:grid-cols-4 gap-x-8 gap-y-2.5 flex-1">
            {NAV_LINKS.map(l => (
              <Link key={l.to} to={l.to}
                className="flex items-center gap-2 text-xs text-gray-400 hover:text-emerald-400 transition-colors group">
                <span className="shrink-0 opacity-80 group-hover:opacity-100 transition-opacity">
                  {l.icon}
                </span>
                {l.label}
              </Link>
            ))}
          </nav>
        </div>
      </div>

      {/* ── 카피라이트 ── */}
      <div className="border-t border-gray-800 px-6 py-3 flex items-center justify-between text-[11px] text-gray-700">
        <span>© 2025 클린수거함. All rights reserved.</span>
        <span>Made with 💚 for a cleaner Korea</span>
      </div>

    </footer>
  );
}
