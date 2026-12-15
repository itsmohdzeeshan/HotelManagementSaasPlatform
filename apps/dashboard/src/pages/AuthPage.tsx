import { useState, type FormEvent } from 'react';
import {
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  Phone,
  Sparkles,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { extractApiErrorMessage } from '../lib/api';
import { useToast } from '../components/ui/Toast';

type AuthMode = 'login' | 'register';

export default function AuthPage({ initialMode = 'login' }: { initialMode?: AuthMode }) {
  const { login, registerAndLogin, isLoading } = useAuth();
  const { toast } = useToast();
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Login & shared fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Register-only fields
  const [fullName, setFullName] = useState('');
  const [tenantName, setTenantName] = useState('');
  const [phone, setPhone] = useState('');

  const passwordRules = [
    { label: 'At least 6 characters', met: password.length >= 6 },
    { label: 'Uppercase & lowercase letter', met: /[A-Z]/.test(password) && /[a-z]/.test(password) },
    { label: 'Number & symbol (e.g. @, #, !)', met: /\d/.test(password) && /[^A-Za-z0-9]/.test(password) },
  ];

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    try {
      if (mode === 'login') {
        await login({ email: email.trim(), password });
        toast('success', 'Welcome back to HAIP PMS');
      } else {
        await registerAndLogin({
          fullName: fullName.trim(),
          tenantName: tenantName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          password,
        });
        toast('success', 'Account created! Complete your hotel profile to begin.');
      }
    } catch (err) {
      setErrorMsg(extractApiErrorMessage(err, 'Authentication failed'));
    }
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-telivity-light-grey">
      {/* Brand showcase panel */}
      <div className="lg:w-5/12 bg-telivity-navy text-white p-8 sm:p-12 flex flex-col justify-between relative overflow-hidden">
        <div className="absolute -right-24 -top-24 w-72 h-72 rounded-full bg-telivity-teal/15 blur-2xl pointer-events-none" />
        <div className="absolute -left-20 -bottom-24 w-72 h-72 rounded-full bg-telivity-deep-blue/30 blur-2xl pointer-events-none" />

        <div className="relative z-10">
          <div className="inline-flex items-center gap-2.5 bg-white/10 border border-white/15 rounded-xl px-3.5 py-2">
            <Building2 size={20} className="text-telivity-teal" />
            <span className="font-semibold tracking-wide text-sm">HAIP · Hotel Operations Suite</span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-semibold mt-8 leading-tight">
            Modern hospitality management, built for real-time front desk velocity.
          </h1>
          <p className="text-white/70 mt-4 text-sm leading-relaxed max-w-md">
            Manage reservations, live room inventory, housekeeping turnaround, guest profiles,
            payments, and multi-role staff operations from one unified command center.
          </p>
        </div>

        <div className="relative z-10 mt-10 space-y-3">
          {[
            'Live room availability & instant check-in / check-out state sync',
            'Automated housekeeping pipeline from Dirty to Inspected',
            'Split-payment ledger tracking Cash, Card, UPI & Bank Transfers',
            'Tenant-isolated JWT security with role-based staff controls',
          ].map((item) => (
            <div key={item} className="flex items-start gap-2.5 text-xs text-white/85">
              <CheckCircle2 size={15} className="text-telivity-teal flex-shrink-0 mt-0.5" />
              <span>{item}</span>
            </div>
          ))}
        </div>

        <div className="relative z-10 mt-10 pt-6 border-t border-white/10 flex items-center justify-between text-xs text-white/55">
          <span>Connected to .NET Core PMS Engine</span>
          <span className="inline-flex items-center gap-1.5 text-telivity-teal">
            <Sparkles size={12} /> Ready
          </span>
        </div>
      </div>

      {/* Form panel */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-gray-100 p-7 sm:p-8">
          <div className="flex rounded-xl bg-telivity-light-grey p-1 mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrorMsg(null);
              }}
              className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all ${
                mode === 'login'
                  ? 'bg-white text-telivity-navy shadow-sm'
                  : 'text-telivity-slate hover:text-telivity-navy'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setErrorMsg(null);
              }}
              className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all ${
                mode === 'register'
                  ? 'bg-white text-telivity-navy shadow-sm'
                  : 'text-telivity-slate hover:text-telivity-navy'
              }`}
            >
              Register Property
            </button>
          </div>

          <h2 className="text-xl font-semibold text-telivity-navy">
            {mode === 'login' ? 'Sign in to your hotel' : 'Create your hotel workspace'}
          </h2>
          <p className="text-xs text-telivity-mid-grey mt-1 mb-6">
            {mode === 'login'
              ? 'Use your Owner or Staff account credentials.'
              : 'Registers your organization account as Owner and launches hotel setup.'}
          </p>

          {errorMsg && (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-telivity-orange/40 bg-telivity-orange/10 px-4 py-3 text-xs text-telivity-navy font-medium"
            >
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-telivity-slate mb-1">
                    Full Name *
                  </label>
                  <div className="relative">
                    <User size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-telivity-mid-grey" />
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Aarav Mehta"
                      className="w-full pl-9 pr-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-telivity-teal focus:ring-2 focus:ring-telivity-teal/20"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-telivity-slate mb-1">
                    Organization / Hospitality Group Name *
                  </label>
                  <div className="relative">
                    <Building2 size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-telivity-mid-grey" />
                    <input
                      type="text"
                      required
                      value={tenantName}
                      onChange={(e) => setTenantName(e.target.value)}
                      placeholder="Grand Horizon Hospitality"
                      className="w-full pl-9 pr-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-telivity-teal focus:ring-2 focus:ring-telivity-teal/20"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-telivity-slate mb-1">
                    Phone Number *
                  </label>
                  <div className="relative">
                    <Phone size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-telivity-mid-grey" />
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full pl-9 pr-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-telivity-teal focus:ring-2 focus:ring-telivity-teal/20"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-telivity-slate mb-1">
                Email Address *
              </label>
              <div className="relative">
                <Mail size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-telivity-mid-grey" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="owner@grandhorizon.com"
                  className="w-full pl-9 pr-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-telivity-teal focus:ring-2 focus:ring-telivity-teal/20"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-telivity-slate mb-1">
                Password *
              </label>
              <div className="relative">
                <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-telivity-mid-grey" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-10 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-telivity-teal focus:ring-2 focus:ring-telivity-teal/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-telivity-mid-grey hover:text-telivity-navy"
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
              {mode === 'register' && (
                <div className="mt-2 space-y-1 bg-telivity-light-grey/70 rounded-lg p-2.5">
                  {passwordRules.map((rule) => (
                    <div
                      key={rule.label}
                      className={`flex items-center gap-1.5 text-[11px] ${
                        rule.met ? 'text-telivity-dark-teal font-medium' : 'text-telivity-mid-grey'
                      }`}
                    >
                      <KeyRound size={11} />
                      <span>{rule.label}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-telivity-teal text-white font-semibold py-2.5 rounded-xl text-sm hover:bg-telivity-light-teal transition-colors disabled:opacity-50 shadow-sm"
            >
              {isLoading
                ? mode === 'login'
                  ? 'Signing in…'
                  : 'Creating workspace…'
                : mode === 'login'
                  ? 'Sign In'
                  : 'Create Workspace & Continue'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
