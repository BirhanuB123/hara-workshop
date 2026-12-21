import React, { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAdminAuth } from '../../store/adminAuthStore';
import { adminAuthApi, apiError } from '../../services/adminApi';
import { Button, ErrorNote, InfoNote, TextInput } from '../../components/admin/ui';

export const AdminLoginPage: React.FC = () => {
  const { access, notice, setSession, setNotice } = useAdminAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // The notice explains a session that ended (expiry, sign-out). It is read once on
  // arrival and cleared, so it does not reappear on the next visit to this screen.
  useEffect(() => () => setNotice(null), [setNotice]);

  if (access) return <Navigate to="/admin" replace />;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const { data } = await adminAuthApi.login(email.trim(), password);
      setSession(data);
      const from = (location.state as { from?: { pathname: string } } | null)?.from?.pathname;
      navigate(from && from.startsWith('/admin') ? from : '/admin', { replace: true });
    } catch (err) {
      setError(apiError(err, 'Could not sign in. Please try again.'));
      setPassword('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-lime text-forge flex flex-col">
      <div className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-sm">
          <div className="flex items-baseline gap-2 justify-center">
            <span className="font-display text-3xl font-semibold tracking-tight leading-none">Hara</span>
            <span className="text-[11px] font-semibold tracking-[0.18em] text-forge-600 leading-none">ADMIN</span>
          </div>
          <p className="mt-2 text-center text-sm text-forge-500">Workshop staff only.</p>

          <form onSubmit={submit} className="mt-8 space-y-4">
            {notice && !error && <InfoNote>{notice}</InfoNote>}
            {error && <ErrorNote>{error}</ErrorNote>}

            <div>
              <label htmlFor="admin-email" className="block text-[11px] font-semibold tracking-[0.12em] uppercase text-forge-500 mb-1">
                E-mail
              </label>
              <TextInput
                id="admin-email"
                type="email"
                autoComplete="username"
                required
                autoFocus
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div>
              <label htmlFor="admin-password" className="block text-[11px] font-semibold tracking-[0.12em] uppercase text-forge-500 mb-1">
                Password
              </label>
              <TextInput
                id="admin-password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <Button type="submit" variant="primary" full busy={busy} disabled={!email.trim() || !password}>
              {busy ? 'Signing in…' : 'Sign in'}
            </Button>
          </form>

          {/*
            Tokens are held in memory only, so this is worth saying plainly — otherwise a
            reload looks like a bug rather than the intended behaviour.
          */}
          <p className="mt-6 text-xs text-forge-500 text-center leading-relaxed">
            Your session is kept in this tab only. Reloading the page signs you out.
          </p>

          <p className="mt-6 text-center">
            <Link to="/" className="text-sm text-forge-500 hover:text-brand-red transition-colors">
              ← Back to the website
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};
