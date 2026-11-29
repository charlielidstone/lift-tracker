// Login — email + password auth screen with sign-in / sign-up / reset modes.
// Used when the app requires auth (see App.jsx). Errors surface inline; on sign-up
// with email confirmation enabled, we tell the user to check their inbox. "Forgot
// password?" sends a reset email (the link returns to the app → ResetPassword).

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/hooks/useAuth';

const TITLES = { signin: 'Sign in', signup: 'Create account', reset: 'Reset password' };

export function Login() {
  const { signIn, signUp, resetPasswordForEmail } = useAuth();
  const [mode, setMode] = useState('signin'); // 'signin' | 'signup' | 'reset'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);

  const isSignup = mode === 'signup';
  const isReset = mode === 'reset';

  const go = (next) => {
    setMode(next);
    setError(null);
    setNotice(null);
  };

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      if (isReset) {
        await resetPasswordForEmail(email);
        setNotice('If that email has an account, a reset link is on its way.');
      } else if (isSignup) {
        const { needsConfirmation } = await signUp(email, password);
        if (needsConfirmation) {
          setNotice('Account created — check your email to confirm, then sign in.');
          setMode('signin');
        }
      } else {
        await signIn(email, password);
      }
    } catch (err) {
      setError(err.message ?? 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  };

  const submitLabel = isReset ? 'Send reset link' : isSignup ? 'Sign up' : 'Sign in';

  return (
    <div className="max-w-sm mx-auto p-4 pt-16">
      <Card>
        <CardHeader>
          <CardTitle>{TITLES[mode]}</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} className="flex flex-col gap-3">
            <Input
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            {!isReset && (
              <Input
                type="password"
                autoComplete={isSignup ? 'new-password' : 'current-password'}
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
              />
            )}

            {error && <p className="text-sm text-destructive">{error}</p>}
            {notice && <p className="text-sm text-muted-foreground">{notice}</p>}

            <Button type="submit" disabled={busy}>
              {busy ? 'Please wait…' : submitLabel}
            </Button>
          </form>

          {/* Forgot password — only from the sign-in screen. */}
          {mode === 'signin' && (
            <button
              type="button"
              className="mt-3 block text-sm text-muted-foreground underline"
              onClick={() => go('reset')}
            >
              Forgot password?
            </button>
          )}

          <button
            type="button"
            className="mt-3 block text-sm text-muted-foreground underline"
            onClick={() => go(isSignup || isReset ? 'signin' : 'signup')}
          >
            {isSignup
              ? 'Have an account? Sign in'
              : isReset
                ? 'Back to sign in'
                : "No account? Sign up"}
          </button>
        </CardContent>
      </Card>
    </div>
  );
}
