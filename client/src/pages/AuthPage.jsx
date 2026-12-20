import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function AuthPage() {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { login, register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (mode === 'login') {
        const user = await login(email, password);
        navigate(user.role === 'admin' ? '/admin' : '/account');
      } else {
        await register({ name, email, password });
        navigate('/account');
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Authentication failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail, demoPass) => {
    setMode('login');
    setEmail(demoEmail);
    setPassword(demoPass);
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14 sm:py-20">
      <div className="bg-white border border-[#141414]/10 p-7 sm:p-10 shadow-xs space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.22em] text-[#B8925A] font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Zavio Privé</span>
          </div>
          <h1 className="font-editorial text-4xl text-[#141414]">
            {mode === 'login' ? 'Welcome Back' : 'Create Account'}
          </h1>
          <p className="text-xs text-[#141414]/60">
            {mode === 'login'
              ? 'Sign in to access your wishlist, orders, and atelier benefits.'
              : 'Join Zavio Fashion for personalized sizing, saved pieces, and faster checkout.'}
          </p>
        </div>

        {/* Mode Tabs */}
        <div className="grid grid-cols-2 border-b border-[#141414]/15">
          <button
            type="button"
            onClick={() => setMode('login')}
            className={`py-2.5 text-xs uppercase tracking-[0.18em] font-semibold border-b-2 transition-colors ${
              mode === 'login'
                ? 'border-[#141414] text-[#141414]'
                : 'border-transparent text-[#141414]/45'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setMode('register')}
            className={`py-2.5 text-xs uppercase tracking-[0.18em] font-semibold border-b-2 transition-colors ${
              mode === 'register'
                ? 'border-[#141414] text-[#141414]'
                : 'border-transparent text-[#141414]/45'
            }`}
          >
            Register
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#141414]/70 mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Arya Kapoor"
                className="w-full border border-[#141414]/20 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#141414]"
              />
            </div>
          )}

          <div>
            <label className="block text-xs uppercase tracking-wider text-[#141414]/70 mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full border border-[#141414]/20 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#141414]"
            />
          </div>

          <div>
            <label className="block text-xs uppercase tracking-wider text-[#141414]/70 mb-1.5">
              Password
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="w-full border border-[#141414]/20 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#141414]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 bg-[#141414] hover:bg-[#B8925A] text-[#FAF8F5] hover:text-[#141414] text-xs uppercase tracking-[0.2em] font-semibold transition-colors disabled:opacity-60"
          >
            {submitting
              ? 'Please wait...'
              : mode === 'login'
              ? 'Sign In to Atelier'
              : 'Join Zavio Fashion'}
          </button>
        </form>

        {/* Quick Demo Credentials */}
        <div className="pt-4 border-t border-[#141414]/10 space-y-2">
          <p className="text-[11px] uppercase tracking-wider text-[#141414]/50 text-center">
            Quick Demo Access
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => fillDemo('arya@zaviofashion.com', 'Customer@123')}
              className="py-2 px-2 border border-[#141414]/15 text-[11px] hover:border-[#141414] transition-colors"
            >
              Demo Customer
            </button>
            <button
              type="button"
              onClick={() => fillDemo('admin@zaviofashion.com', 'Admin@123')}
              className="py-2 px-2 border border-[#B8925A]/40 text-[#8F6C38] text-[11px] hover:bg-[#B8925A]/10 transition-colors"
            >
              Atelier Admin
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
