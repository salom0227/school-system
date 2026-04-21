import { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { GraduationCap, Eye, EyeOff, Mail, Lock, Loader2, AlertCircle, Sparkles, Shield, BookOpen, Users } from 'lucide-react';
import { Role } from '../../types';

interface AuthPageProps {
  onToggle: () => void;
}

export default function LoginPage({ onToggle }: AuthPageProps) {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [focusedField, setFocusedField] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const result = await login(email, password);
    if (!result.success) {
      setError(result.error || 'Login failed');
    }
    setLoading(false);
  };

  const demoAccounts = [
    { role: 'Admin' as Role, email: 'admin@edums.uz', password: 'admin123', color: 'bg-rose-500', desc: 'Full system access' },
    { role: 'Teacher' as Role, email: 'teacher@edums.uz', password: 'teacher123', color: 'bg-emerald-500', desc: 'Grade & schedule' },
    { role: 'Student' as Role, email: 'student@edums.uz', password: 'student123', color: 'bg-blue-500', desc: 'View progress' },
  ];

  const fillDemo = (demoEmail: string, demoPassword: string) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError('');
  };

  return (
    <div className="min-h-screen flex">
      {/* Left panel - decorative */}
      <div className="hidden lg:flex lg:w-[55%] bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 relative overflow-hidden">
        {/* Animated background elements */}
        <div className="absolute inset-0">
          <div className="absolute top-16 left-16 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl animate-pulse" />
          <div className="absolute bottom-16 right-16 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
          <div className="absolute top-1/2 left-1/3 w-64 h-64 bg-purple-500/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '2s' }} />
          
          {/* Grid pattern */}
          <div className="absolute inset-0 opacity-[0.03]" style={{
            backgroundImage: `linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)`,
            backgroundSize: '60px 60px'
          }} />
          
          {/* Decorative circles */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] border border-white/[0.04] rounded-full" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[450px] h-[450px] border border-white/[0.06] rounded-full" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] h-[300px] border border-white/[0.08] rounded-full" />
        </div>
        
        <div className="relative z-10 flex flex-col justify-center px-16 xl:px-24">
          <div className="flex items-center gap-4 mb-10">
            <div className="w-14 h-14 bg-white/10 backdrop-blur-xl rounded-2xl flex items-center justify-center border border-white/10">
              <GraduationCap size={32} className="text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-white tracking-tight">EduMS</h1>
              <p className="text-slate-400 text-sm">Educational Management System</p>
            </div>
          </div>
          
          <h2 className="text-5xl font-bold text-white leading-[1.15] mb-6">
            Manage Your<br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-emerald-400">Educational Institution</span><br />
            With Confidence
          </h2>
          
          <p className="text-slate-400 text-lg leading-relaxed max-w-md mb-12">
            A comprehensive platform for managing students, teachers, schedules, grades, and attendance — all in one unified system.
          </p>
          
          {/* Feature cards */}
          <div className="grid grid-cols-2 gap-4 max-w-md">
            <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-4 hover:bg-white/10 transition-colors">
              <Users size={20} className="text-blue-400 mb-2" />
              <p className="text-white font-medium text-sm">Student Management</p>
              <p className="text-slate-500 text-xs mt-1">Track enrollment & progress</p>
            </div>
            <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-4 hover:bg-white/10 transition-colors">
              <BookOpen size={20} className="text-emerald-400 mb-2" />
              <p className="text-white font-medium text-sm">Course Catalog</p>
              <p className="text-slate-500 text-xs mt-1">Subjects & assignments</p>
            </div>
            <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-4 hover:bg-white/10 transition-colors">
              <Shield size={20} className="text-purple-400 mb-2" />
              <p className="text-white font-medium text-sm">Role-Based Access</p>
              <p className="text-slate-500 text-xs mt-1">Secure permissions</p>
            </div>
            <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-4 hover:bg-white/10 transition-colors">
              <Sparkles size={20} className="text-amber-400 mb-2" />
              <p className="text-white font-medium text-sm">Real-time Analytics</p>
              <p className="text-slate-500 text-xs mt-1">Insights & reports</p>
            </div>
          </div>
          
          <div className="mt-12 flex items-center gap-6">
            <div className="text-center">
              <p className="text-3xl font-bold text-white">500+</p>
              <p className="text-xs text-slate-500 mt-1">Students</p>
            </div>
            <div className="w-px h-10 bg-white/10" />
            <div className="text-center">
              <p className="text-3xl font-bold text-white">50+</p>
              <p className="text-xs text-slate-500 mt-1">Teachers</p>
            </div>
            <div className="w-px h-10 bg-white/10" />
            <div className="text-center">
              <p className="text-3xl font-bold text-white">30+</p>
              <p className="text-xs text-slate-500 mt-1">Courses</p>
            </div>
          </div>
        </div>
      </div>

      {/* Right panel - form */}
      <div className="w-full lg:w-[45%] flex items-center justify-center p-6 sm:p-8 bg-slate-50">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="flex items-center gap-3 mb-8 lg:hidden">
            <div className="w-10 h-10 bg-slate-900 rounded-xl flex items-center justify-center">
              <GraduationCap size={24} className="text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">EduMS</h1>
              <p className="text-xs text-slate-500">Educational Management System</p>
            </div>
          </div>

          <div className="mb-8">
            <h2 className="text-2xl font-bold text-slate-900">Welcome back</h2>
            <p className="text-slate-500 mt-1">Sign in to access your dashboard</p>
          </div>

          {error && (
            <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl mb-6 animate-fadeIn">
              <AlertCircle size={18} />
              <span className="text-sm">{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Email Address</label>
              <div className={`relative transition-all duration-200 ${focusedField === 'email' ? 'ring-2 ring-slate-900 rounded-xl' : ''}`}>
                <Mail size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  onFocus={() => setFocusedField('email')}
                  onBlur={() => setFocusedField(null)}
                  placeholder="name@edums.uz"
                  required
                  className="w-full pl-11 pr-4 py-3 border border-slate-300 rounded-xl text-sm focus:outline-none focus:border-slate-900 transition-all bg-white"
                />
              </div>
            </div>
            
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-sm font-medium text-slate-700">Password</label>
                <button type="button" className="text-xs text-slate-500 hover:text-slate-700 transition-colors">
                  Forgot password?
                </button>
              </div>
              <div className={`relative transition-all duration-200 ${focusedField === 'password' ? 'ring-2 ring-slate-900 rounded-xl' : ''}`}>
                <Lock size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  onFocus={() => setFocusedField('password')}
                  onBlur={() => setFocusedField(null)}
                  placeholder="Enter your password"
                  required
                  className="w-full pl-11 pr-12 py-3 border border-slate-300 rounded-xl text-sm focus:outline-none focus:border-slate-900 transition-all bg-white"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-medium text-sm transition-all disabled:opacity-60 flex items-center justify-center gap-2 shadow-lg shadow-slate-900/20 hover:shadow-xl hover:shadow-slate-900/30 hover:-translate-y-0.5"
            >
              {loading ? <Loader2 size={18} className="animate-spin" /> : null}
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          {/* Demo accounts */}
          <div className="mt-8">
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200" />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="bg-slate-50 px-3 text-slate-400 font-medium">Quick Login</span>
              </div>
            </div>
            <div className="mt-4 space-y-2">
              {demoAccounts.map(acc => (
                <button
                  key={acc.role}
                  onClick={() => fillDemo(acc.email, acc.password)}
                  className="w-full flex items-center gap-3 p-3 border border-slate-200 rounded-xl hover:bg-white hover:border-slate-300 hover:shadow-sm transition-all group"
                >
                  <div className={`w-9 h-9 ${acc.color} rounded-lg flex items-center justify-center text-white text-sm font-bold group-hover:scale-110 transition-transform shadow-md`}>
                    {acc.role[0]}
                  </div>
                  <div className="flex-1 text-left">
                    <p className="text-sm font-medium text-slate-700">{acc.role} Account</p>
                    <p className="text-xs text-slate-400">{acc.desc}</p>
                  </div>
                  <ArrowRightIcon className="text-slate-300 group-hover:text-slate-500 transition-colors" />
                </button>
              ))}
            </div>
          </div>

          <p className="text-center text-sm text-slate-500 mt-8">
            Don't have an account?{' '}
            <button onClick={onToggle} className="text-slate-900 hover:text-slate-700 font-semibold transition-colors">
              Create account
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}

function ArrowRightIcon({ className }: { className?: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M5 12h14M12 5l7 7-7 7" />
    </svg>
  );
}
