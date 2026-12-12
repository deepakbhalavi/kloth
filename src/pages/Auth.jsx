import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import FormField from '../components/ui/FormField';
import { CheckIcon } from '../components/ui/Icons';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { validateSignIn, validateSignUp } from '../utils/validation';

const EMPTY_SIGNIN = { email: '', password: '' };
const EMPTY_SIGNUP = { fullName: '', email: '', password: '', confirmPassword: '' };

export default function Auth({ defaultMode }) {
  const { user, signIn, signUp, signOut } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [params, setParams] = useSearchParams();

  const initialMode =
    defaultMode || (params.get('mode') === 'signup' || location.pathname === '/signup' ? 'signup' : 'signin');

  const [mode, setMode] = useState(initialMode);
  const [signInVals, setSignInVals] = useState(EMPTY_SIGNIN);
  const [signUpVals, setSignUpVals] = useState(EMPTY_SIGNUP);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const next =
      defaultMode || (params.get('mode') === 'signup' || location.pathname === '/signup' ? 'signup' : 'signin');
    setMode(next);
    setErrors({});
    setFormError('');
  }, [defaultMode, params, location.pathname]);

  const switchMode = (next) => {
    setMode(next);
    setErrors({});
    setFormError('');
    setShowPassword(false);
    if (location.pathname === '/auth') {
      setParams(next === 'signup' ? { mode: 'signup' } : {}, { replace: true });
    }
  };

  const setIn = (field) => (e) => {
    setSignInVals((v) => ({ ...v, [field]: e.target.value }));
    if (errors[field]) setErrors((er) => ({ ...er, [field]: undefined }));
    if (formError) setFormError('');
  };

  const setUp = (field) => (e) => {
    setSignUpVals((v) => ({ ...v, [field]: e.target.value }));
    if (errors[field]) setErrors((er) => ({ ...er, [field]: undefined }));
    if (formError) setFormError('');
  };

  const handleSignIn = async (e) => {
    e.preventDefault();
    const errs = validateSignIn(signInVals);
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSubmitting(true);
    setFormError('');
    try {
      const session = await signIn(signInVals);
      showToast(`Welcome back, ${session.fullName.split(' ')[0]}!`);
      navigate(location.state?.from || '/shop');
    } catch (err) {
      setFormError(err.message || 'Could not sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignUp = async (e) => {
    e.preventDefault();
    const errs = validateSignUp(signUpVals);
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSubmitting(true);
    setFormError('');
    try {
      const session = await signUp(signUpVals);
      showToast(`Account created — welcome, ${session.fullName.split(' ')[0]}!`);
      navigate(location.state?.from || '/shop');
    } catch (err) {
      setFormError(err.message || 'Could not create account.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    showToast('Signed out');
  };

  if (user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-soft/40 px-4 py-12">
        <div className="auth-card-in w-full max-w-md rounded-2xl border border-line bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary text-white">
            <CheckIcon className="h-7 w-7" />
          </div>
          <h1 className="mt-5 text-2xl font-bold tracking-tight">Signed in as {user.fullName}</h1>
          <p className="mt-1.5 text-sm text-muted">{user.email}</p>
          <p className="mt-4 rounded-lg bg-soft px-3.5 py-2.5 text-xs text-muted">
            Demo account saved locally in your browser. No real authentication is used.
          </p>
          <div className="mt-7 flex flex-col gap-3">
            <Link to="/shop" className="btn-primary w-full">
              Continue Shopping
            </Link>
            <Link to="/orders" className="btn-outline w-full">
              My Orders & Tracking
            </Link>
            <Link to="/cart" className="btn-outline w-full">
              View Cart
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              className="mt-1 cursor-pointer text-sm font-medium text-muted hover:text-primary"
            >
              Sign out
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-soft/40 px-4 py-10 sm:px-6">
      <div className="w-full max-w-4xl">
        <div className="hero-fade-1 mb-5 flex items-center justify-between">
          <Link
            to="/"
            className="group inline-flex items-center gap-1.5 text-sm font-medium text-muted transition-colors hover:text-primary"
          >
            <span className="transition-transform duration-200 group-hover:-translate-x-1" aria-hidden>
              ←
            </span>
            Back to kloth
          </Link>
        </div>

        <div className="auth-card-in grid overflow-hidden rounded-2xl border border-line bg-white shadow-sm md:grid-cols-12">
          {/* Left editorial red panel */}
          <div className="relative flex flex-col justify-between overflow-hidden bg-primary p-8 text-white sm:p-10 md:col-span-5">
            <div
              aria-hidden
              className="pointer-events-none absolute -top-16 -right-16 h-56 w-56 rounded-full bg-white/10 blur-2xl"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 opacity-[0.07]"
              style={{
                backgroundImage:
                  'linear-gradient(to right, #fff 1px, transparent 1px), linear-gradient(to bottom, #fff 1px, transparent 1px)',
                backgroundSize: '40px 40px',
              }}
            />

            <div className="relative">
              <Link to="/" className="logo-animate">
                <img src="/assets/kloth-link-white.png" alt="kloth" className="h-7 w-auto" />
              </Link>
              <div key={mode} className="auth-form-swap">
                <h1 className="mt-8 text-3xl leading-tight font-bold tracking-tight">
                  {mode === 'signin' ? 'Welcome back.' : 'Join kloth.'}
                </h1>
                <p className="mt-3 text-sm leading-relaxed text-white/85">
                  {mode === 'signin'
                    ? 'Sign in to browse essentials, manage your cart, and list items on kloth.'
                    : 'Create a free demo account to save your profile, shop essentials, and sell your pieces.'}
                </p>
              </div>
            </div>

            <div className="relative mt-10 space-y-2 border-t border-white/20 pt-5 text-xs text-white/80">
              <p>Minimal everyday pieces · Free delivery ₹1,999+</p>
              <p className="text-white/65">Frontend demo only — stored locally in your browser.</p>
            </div>
          </div>

          {/* Right form panel */}
          <div className="p-6 sm:p-10 md:col-span-7">
            {/* Mode switcher */}
            <div
              className="grid grid-cols-2 rounded-xl bg-soft p-1"
              role="tablist"
              aria-label="Authentication mode"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signin'}
                onClick={() => switchMode('signin')}
                className={`cursor-pointer rounded-lg py-2.5 text-sm font-semibold transition-all duration-200 ${
                  mode === 'signin' ? 'bg-white text-ink shadow-xs' : 'text-muted hover:text-ink'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signup'}
                onClick={() => switchMode('signup')}
                className={`cursor-pointer rounded-lg py-2.5 text-sm font-semibold transition-all duration-200 ${
                  mode === 'signup' ? 'bg-white text-ink shadow-xs' : 'text-muted hover:text-ink'
                }`}
              >
                Sign Up
              </button>
            </div>

            {formError && (
              <div
                role="alert"
                className="auth-form-swap mt-5 rounded-lg border border-primary/25 bg-primary/5 px-4 py-3 text-sm text-primary"
              >
                {formError}
              </div>
            )}

            {mode === 'signin' ? (
              <form
                key="signin"
                onSubmit={handleSignIn}
                noValidate
                className="auth-form-swap mt-6 space-y-5"
                data-testid="signin-form"
              >
              <FormField label="Email address" required error={errors.email}>
                <input
                  className="input"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={signInVals.email}
                  onChange={setIn('email')}
                />
              </FormField>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label htmlFor="signin-password" className="block text-sm font-medium">
                    Password <span className="text-primary">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="cursor-pointer text-xs font-medium text-muted hover:text-primary"
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
                <input
                  id="signin-password"
                  className={`input ${errors.password ? 'input-error' : ''}`}
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  aria-invalid={!!errors.password}
                  value={signInVals.password}
                  onChange={setIn('password')}
                />
                {errors.password && (
                  <p className="mt-1.5 text-sm text-primary" role="alert">
                    {errors.password}
                  </p>
                )}
              </div>

              <button type="submit" disabled={submitting} className="btn-primary w-full py-3.5">
                {submitting ? 'Signing in…' : 'Sign In'}
              </button>

              <p className="text-center text-sm text-muted">
                Don&apos;t have an account?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('signup')}
                  className="cursor-pointer font-semibold text-primary hover:underline"
                >
                  Create one
                </button>
              </p>
            </form>
          ) : (
            <form
              key="signup"
              onSubmit={handleSignUp}
              noValidate
              className="auth-form-swap mt-6 space-y-5"
              data-testid="signup-form"
            >
              <FormField label="Full name" required error={errors.fullName}>
                <input
                  className="input"
                  type="text"
                  autoComplete="name"
                  placeholder="Aarav Sharma"
                  value={signUpVals.fullName}
                  onChange={setUp('fullName')}
                />
              </FormField>

              <FormField label="Email address" required error={errors.email}>
                <input
                  className="input"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={signUpVals.email}
                  onChange={setUp('email')}
                />
              </FormField>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label htmlFor="signup-password" className="block text-sm font-medium">
                    Password <span className="text-primary">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="cursor-pointer text-xs font-medium text-muted hover:text-primary"
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
                <input
                  id="signup-password"
                  className={`input ${errors.password ? 'input-error' : ''}`}
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="At least 6 characters"
                  aria-invalid={!!errors.password}
                  value={signUpVals.password}
                  onChange={setUp('password')}
                />
                {errors.password && (
                  <p className="mt-1.5 text-sm text-primary" role="alert">
                    {errors.password}
                  </p>
                )}
              </div>

              <FormField label="Confirm password" required error={errors.confirmPassword}>
                <input
                  className="input"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Re-enter your password"
                  value={signUpVals.confirmPassword}
                  onChange={setUp('confirmPassword')}
                />
              </FormField>

              <button type="submit" disabled={submitting} className="btn-primary w-full py-3.5">
                {submitting ? 'Creating account…' : 'Create Account'}
              </button>

              <p className="text-center text-sm text-muted">
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('signin')}
                  className="cursor-pointer font-semibold text-primary hover:underline"
                >
                  Sign in
                </button>
              </p>
            </form>
          )}
          </div>
        </div>
      </div>
    </div>
  );
}
