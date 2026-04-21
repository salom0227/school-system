import { ReactNode } from 'react';
import { ArrowRight } from 'lucide-react';

interface QuickActionCardProps {
  title: string;
  description: string;
  icon: ReactNode;
  color: 'blue' | 'green' | 'purple' | 'orange' | 'red' | 'cyan';
  onClick?: () => void;
}

const colorMap = {
  blue: { bg: 'bg-blue-50', icon: 'bg-blue-500', hover: 'hover:bg-blue-100', text: 'text-blue-600' },
  green: { bg: 'bg-emerald-50', icon: 'bg-emerald-500', hover: 'hover:bg-emerald-100', text: 'text-emerald-600' },
  purple: { bg: 'bg-purple-50', icon: 'bg-purple-500', hover: 'hover:bg-purple-100', text: 'text-purple-600' },
  orange: { bg: 'bg-orange-50', icon: 'bg-orange-500', hover: 'hover:bg-orange-100', text: 'text-orange-600' },
  red: { bg: 'bg-red-50', icon: 'bg-red-500', hover: 'hover:bg-red-100', text: 'text-red-600' },
  cyan: { bg: 'bg-cyan-50', icon: 'bg-cyan-500', hover: 'hover:bg-cyan-100', text: 'text-cyan-600' },
};

export default function QuickActionCard({ title, description, icon, color, onClick }: QuickActionCardProps) {
  const colors = colorMap[color];
  
  return (
    <button
      onClick={onClick}
      className={`w-full text-left p-4 rounded-xl border border-slate-200 ${colors.bg} ${colors.hover} transition-all duration-200 group hover:shadow-md hover:border-slate-300`}
    >
      <div className="flex items-start justify-between">
        <div className={`w-10 h-10 rounded-lg ${colors.icon} flex items-center justify-center text-white shadow-lg`}>
          {icon}
        </div>
        <ArrowRight size={16} className={`${colors.text} opacity-0 group-hover:opacity-100 transition-opacity transform group-hover:translate-x-1`} />
      </div>
      <h4 className="text-sm font-semibold text-slate-900 mt-3">{title}</h4>
      <p className="text-xs text-slate-500 mt-1">{description}</p>
    </button>
  );
}
