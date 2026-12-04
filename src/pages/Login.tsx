import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { useSettingsStore } from '@/stores/settingsStore';
import { t } from '@/lib/i18n';

export default function Login() {
  const [rememberMe, setRememberMe] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuthStore();
  const { language } = useSettingsStore();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const nextFieldErrors: { email?: string; password?: string } = {};
    if (!email.trim()) nextFieldErrors.email = 'Email is required';
    else if (!/^\S+@\S+\.\S+$/.test(email.trim())) nextFieldErrors.email = 'Enter a valid email address';
    if (!password) nextFieldErrors.password = 'Password is required';
    setFieldErrors(nextFieldErrors);

    if (nextFieldErrors.email || nextFieldErrors.password) {
      return;
    }

    setIsLoading(true);
    try {
      const normalizedEmail = email.trim();
      const ok = await login(normalizedEmail, password, rememberMe);
      if (!ok) {
        setError('Invalid email or password');
      } else {
        setError('');
        navigate('/');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred. Please try again.');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-50 lg:grid lg:grid-cols-[1.05fr_0.95fr]">
      <section className="relative flex min-h-[220px] flex-col overflow-hidden bg-gradient-to-br from-indigo-950 via-indigo-900 to-slate-900 px-6 py-6 text-white sm:px-10 lg:min-h-screen lg:px-14 lg:py-12">
        <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-32 h-96 w-96 rounded-full border border-white/10" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-48 -left-28 h-[30rem] w-[30rem] rounded-full border border-white/10" />

        <div className="relative flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white shadow-lg shadow-black/10">
            <img src="/logo.png" alt="" className="h-9 w-9 object-contain" />
          </div>
          <div>
            <p className="font-display text-lg font-bold tracking-tight">Float Walk</p>
            <p className="text-xs text-indigo-200">Retail Billing System</p>
          </div>
        </div>

        <div className="relative hidden max-w-xl lg:my-auto lg:block">
          <p className="mb-5 text-xs font-semibold uppercase tracking-[0.22em] text-indigo-200">
            Built for your business
          </p>
          <h1 className="font-display text-5xl font-bold leading-[1.12] tracking-tight xl:text-6xl">
            Every sale,
            <br />
            in steady stride.
          </h1>
          <p className="mt-6 max-w-md text-base leading-7 text-indigo-100/80">
            Keep billing, customers, and daily operations together in one clear workspace.
          </p>
          <div className="mt-10 flex items-center gap-3 text-sm text-indigo-100/80">
            <span className="h-px w-10 bg-indigo-300/60" />
            Made for the way your store works
          </div>
        </div>

        <p className="relative mt-auto hidden text-xs text-indigo-200/70 lg:block">
          © {new Date().getFullYear()} Float Walk
        </p>
      </section>

      <section className="flex items-center justify-center px-5 py-10 sm:px-8 lg:px-12">
        <div className="w-full max-w-[440px]">
          <div className="mb-7 lg:hidden">
            <p className="font-display text-2xl font-bold text-slate-900">Welcome back</p>
            <p className="mt-1 text-sm text-slate-500">Sign in to continue to your workspace.</p>
          </div>

          <div className="rounded-[10px] border border-slate-200 bg-white p-6 shadow-xl shadow-slate-200/60 sm:p-9">
            <div className="mb-8">
              <p className="text-sm font-semibold text-indigo-700">Float Walk Admin</p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-950">
                Sign in
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-500">
                Enter your account details to access the billing dashboard.
              </p>
            </div>

            <form onSubmit={handleSubmit} noValidate aria-busy={isLoading} className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="login-email" className="text-sm font-medium text-slate-700">
                  {t('email', language)}
                </Label>
                <Input
                  id="login-email"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    setFieldErrors((current) => ({ ...current, email: undefined }));
                  }}
                  type="email"
                  placeholder="name@example.com"
                  autoComplete="email"
                  autoCapitalize="none"
                  autoCorrect="off"
                  disabled={isLoading}
                  aria-invalid={!!fieldErrors.email}
                  aria-describedby={fieldErrors.email ? 'login-email-error' : undefined}
                  className={`h-12 rounded-[10px] border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus-visible:ring-indigo-600 ${fieldErrors.email ? 'border-destructive focus-visible:ring-destructive' : ''}`}
                />
                {fieldErrors.email && (
                  <p id="login-email-error" className="text-sm text-destructive" role="alert">
                    {fieldErrors.email}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="login-password" className="text-sm font-medium text-slate-700">
                  {t('password', language)}
                </Label>
                <div className="relative">
                  <Input
                    id="login-password"
                    type={showPw ? 'text' : 'password'}
                    value={password}
                    placeholder="Enter your password"
                    onChange={(event) => {
                      setPassword(event.target.value);
                      setFieldErrors((current) => ({ ...current, password: undefined }));
                    }}
                    autoComplete="current-password"
                    disabled={isLoading}
                    aria-invalid={!!fieldErrors.password}
                    aria-describedby={fieldErrors.password ? 'login-password-error' : undefined}
                    className={`h-12 rounded-[10px] border-slate-200 bg-white pr-12 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:ring-indigo-600 ${fieldErrors.password ? 'border-destructive focus-visible:ring-destructive' : ''}`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((visible) => !visible)}
                    disabled={isLoading}
                    aria-label={showPw ? 'Hide password' : 'Show password'}
                    aria-pressed={showPw}
                    className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 disabled:opacity-50"
                  >
                    {showPw ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                  </button>
                </div>
                {fieldErrors.password && (
                  <p id="login-password-error" className="text-sm text-destructive" role="alert">
                    {fieldErrors.password}
                  </p>
                )}
              </div>

              <label
                htmlFor="remember-me"
                className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-slate-600"
              >
                <input
                  id="remember-me"
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(event) => setRememberMe(event.target.checked)}
                  disabled={isLoading}
                  className="h-4 w-4 rounded border-slate-300 accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                />
                <span>Remember me</span>
                <span className="ml-auto text-xs text-slate-400">Keep me signed in</span>
              </label>

              {error && (
                <div role="alert" aria-live="polite" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {error}
                </div>
              )}

              <Button
                type="submit"
                disabled={isLoading}
                className="h-12 w-full rounded-[5px] bg-indigo-700 px-5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-800 focus-visible:ring-indigo-700"
              >
                {isLoading ? (
                  <>
                    <span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                    <span>Loading...</span>
                  </>
                ) : (
                  t('login', language)
                )}
              </Button>
            </form>
          </div>

          <p className="mt-6 flex items-center justify-center gap-2 text-center text-xs text-slate-500">
            <ShieldCheck className="h-4 w-4 text-emerald-700" aria-hidden="true" />
            Secure access to your retail operations
          </p>
        </div>
      </section>
    </main>
  );
}
