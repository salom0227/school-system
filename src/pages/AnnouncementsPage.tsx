import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useData } from '../contexts/DataContext';
import Modal from '../components/ui/Modal';
import Badge from '../components/ui/Badge';
import { Plus, Megaphone } from 'lucide-react';

export default function AnnouncementsPage() {
  const { user } = useAuth();
  const { announcements, users, createAnnouncement, refresh } = useData();
  const [showAdd, setShowAdd] = useState(false);
  const [filter, setFilter] = useState<string>('all');
  const [form, setForm] = useState({ title: '', content: '', priority: 'medium' as const, targetRole: 'all' as const });

  if (!user) return null;

  let filteredAnnouncements = announcements.filter(a => a.targetRole === 'all' || a.targetRole === user.role);
  if (filter !== 'all') {
    filteredAnnouncements = filteredAnnouncements.filter(a => a.priority === filter);
  }

  const priorityColors = {
    high: 'border-l-red-500 bg-red-50/30',
    medium: 'border-l-amber-500 bg-amber-50/30',
    low: 'border-l-blue-500 bg-blue-50/30',
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    createAnnouncement({
      id: `ann-${Date.now()}`,
      title: form.title,
      content: form.content,
      authorId: user.id,
      targetRole: form.targetRole,
      priority: form.priority,
      createdAt: new Date().toISOString(),
    });
    setForm({ title: '', content: '', priority: 'medium', targetRole: 'all' });
    setShowAdd(false);
    refresh();
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary-100 text-primary-600 flex items-center justify-center">
            <Megaphone size={20} />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Announcements</h2>
            <p className="text-xs text-slate-500">{filteredAnnouncements.length} announcements</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex bg-slate-100 rounded-lg p-1">
            {['all', 'high', 'medium', 'low'].map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors capitalize ${
                  filter === f ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
          {user.role === 'admin' && (
            <button
              onClick={() => setShowAdd(true)}
              className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 transition-colors shadow-md"
            >
              <Plus size={16} /> New
            </button>
          )}
        </div>
      </div>

      {/* Announcements List */}
      <div className="space-y-3">
        {filteredAnnouncements.map(ann => {
          const author = users.find(u => u.id === ann.authorId);
          return (
            <div key={ann.id} className={`bg-white rounded-xl border border-slate-200 border-l-4 p-5 ${priorityColors[ann.priority]}`}>
              <div className="flex items-start justify-between mb-2">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <Badge variant={ann.priority === 'high' ? 'danger' : ann.priority === 'medium' ? 'warning' : 'info'}>
                      {ann.priority}
                    </Badge>
                    <span className="text-xs text-slate-400">
                      {new Date(ann.createdAt).toLocaleDateString('en', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </span>
                  </div>
                  <h3 className="font-semibold text-slate-900">{ann.title}</h3>
                </div>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">{ann.content}</p>
              {author && (
                <div className="flex items-center gap-2 mt-3 pt-3 border-t border-slate-100">
                  <div className="w-6 h-6 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center text-[10px] font-semibold">
                    {author.firstName[0]}{author.lastName[0]}
                  </div>
                  <span className="text-xs text-slate-500">{author.firstName} {author.lastName}</span>
                  <Badge variant="neutral" className="text-[10px]">{ann.targetRole}</Badge>
                </div>
              )}
            </div>
          );
        })}
        {filteredAnnouncements.length === 0 && (
          <div className="text-center py-12">
            <Megaphone size={48} className="text-slate-300 mx-auto mb-3" />
            <p className="text-slate-500 font-medium">No announcements</p>
            <p className="text-sm text-slate-400">Check back later for updates</p>
          </div>
        )}
      </div>

      {/* Add Modal */}
      <Modal isOpen={showAdd} onClose={() => setShowAdd(false)} title="New Announcement" size="md">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Title</label>
            <input
              type="text"
              value={form.title}
              onChange={e => setForm({ ...form, title: e.target.value })}
              required
              className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              placeholder="Announcement title"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Content</label>
            <textarea
              rows={4}
              value={form.content}
              onChange={e => setForm({ ...form, content: e.target.value })}
              required
              className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none"
              placeholder="Write your announcement..."
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Priority</label>
              <select
                value={form.priority}
                onChange={e => setForm({ ...form, priority: e.target.value as any })}
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Target</label>
              <select
                value={form.targetRole}
                onChange={e => setForm({ ...form, targetRole: e.target.value as any })}
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="all">All</option>
                <option value="student">Students</option>
                <option value="teacher">Teachers</option>
              </select>
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="flex-1 px-4 py-2.5 border border-slate-300 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-2.5 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 shadow-md transition-colors"
            >
              Publish
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
