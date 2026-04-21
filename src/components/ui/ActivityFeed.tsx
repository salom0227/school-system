import { User, BookOpen, FileText, CheckCircle, AlertCircle, Clock, Award } from 'lucide-react';

interface Activity {
  id: string;
  type: 'grade' | 'assignment' | 'attendance' | 'announcement' | 'submission' | 'enrollment';
  title: string;
  description: string;
  time: string;
  user?: string;
}

interface ActivityFeedProps {
  activities: Activity[];
  title?: string;
}

const typeConfig = {
  grade: { icon: Award, color: 'bg-amber-100 text-amber-600', border: 'border-amber-200' },
  assignment: { icon: FileText, color: 'bg-blue-100 text-blue-600', border: 'border-blue-200' },
  attendance: { icon: CheckCircle, color: 'bg-emerald-100 text-emerald-600', border: 'border-emerald-200' },
  announcement: { icon: AlertCircle, color: 'bg-purple-100 text-purple-600', border: 'border-purple-200' },
  submission: { icon: BookOpen, color: 'bg-cyan-100 text-cyan-600', border: 'border-cyan-200' },
  enrollment: { icon: User, color: 'bg-orange-100 text-orange-600', border: 'border-orange-200' },
};

export default function ActivityFeed({ activities, title = 'Recent Activity' }: ActivityFeedProps) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-6">
      <h3 className="font-semibold text-slate-900 mb-4">{title}</h3>
      <div className="space-y-0">
        {activities.map((activity, idx) => {
          const config = typeConfig[activity.type];
          const Icon = config.icon;
          const isLast = idx === activities.length - 1;
          
          return (
            <div key={activity.id} className="flex gap-4 relative">
              {/* Timeline line */}
              {!isLast && (
                <div className="absolute left-5 top-10 bottom-0 w-px bg-slate-200" />
              )}
              
              {/* Icon */}
              <div className={`w-10 h-10 rounded-full ${config.color} flex items-center justify-center flex-shrink-0 z-10`}>
                <Icon size={18} />
              </div>
              
              {/* Content */}
              <div className={`pb-5 ${!isLast ? '' : ''}`}>
                <p className="text-sm font-medium text-slate-900">{activity.title}</p>
                <p className="text-xs text-slate-500 mt-0.5">{activity.description}</p>
                <div className="flex items-center gap-2 mt-1.5">
                  <Clock size={12} className="text-slate-400" />
                  <span className="text-[11px] text-slate-400">{activity.time}</span>
                  {activity.user && (
                    <>
                      <span className="text-slate-300">·</span>
                      <span className="text-[11px] text-slate-500">{activity.user}</span>
                    </>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
