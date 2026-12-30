import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, Lock, QrCode } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { extractErrorMessage } from '@/lib/apiClient';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card, CardContent } from '@/components/ui/Card';
import { Alert } from '@/components/ui/Alert';

const loginSchema = z.object({
  username: z.string().trim().min(1, 'Username is required'),
  password: z.string().min(1, 'Password is required'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export function LoginPage() {
  const { isAuthenticated, role, login, sessionExpiredNotice, dismissSessionExpiredNotice } =
    useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [serverError, setServerError] = useState<string | null>(null);

  const fromState = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname;
  const registeredSuccess = Boolean(
    (location.state as { registered?: boolean } | null)?.registered,
  );

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { username: '', password: '' },
  });

  if (isAuthenticated && role) {
    const defaultDestination = role === 'ROLE_ADMIN' ? '/admin' : '/organizer';
    return <Navigate to={defaultDestination} replace />;
  }

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    dismissSessionExpiredNotice();
    try {
      const session = await login(values);
      const fallback = session.role === 'ROLE_ADMIN' ? '/admin' : '/organizer';
      const target =
        fromState &&
        ((session.role === 'ROLE_ADMIN' && fromState.startsWith('/admin')) ||
          (session.role === 'ROLE_ORGANIZER' && fromState.startsWith('/organizer')))
          ? fromState
          : fallback;
      navigate(target, { replace: true });
    } catch (error) {
      setServerError(extractErrorMessage(error, 'Invalid username or password.'));
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-surface-subtle px-4 py-12 sm:px-6">
      <div className="mx-auto w-full max-w-md">
        <Link
          to="/"
          className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to home</span>
        </Link>

        <Card className="shadow-elevated">
          <CardContent className="p-7 sm:p-8">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white">
                <QrCode className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900">Sign in to SmartQR</h1>
                <p className="text-sm text-slate-500">Organizer &amp; Administrator Portal</p>
              </div>
            </div>

            <div className="mt-6 space-y-3">
              {sessionExpiredNotice ? (
                <Alert tone="warning">
                  Your session has expired or is no longer valid. Please sign in again.
                </Alert>
              ) : null}

              {registeredSuccess ? (
                <Alert tone="success">
                  Organizer account created! Sign in with your username and password.
                </Alert>
              ) : null}

              {serverError ? <Alert tone="error">{serverError}</Alert> : null}
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
              <Input
                label="Username"
                autoComplete="username"
                placeholder="Enter your username"
                required
                error={errors.username?.message}
                {...register('username')}
              />

              <Input
                label="Password"
                type="password"
                autoComplete="current-password"
                placeholder="Enter your password"
                maxLength={72}
                required
                error={errors.password?.message}
                {...register('password')}
              />

              <Button
                type="submit"
                className="w-full"
                size="lg"
                isLoading={isSubmitting}
                leftIcon={<Lock className="h-4 w-4" />}
              >
                Sign in
              </Button>
            </form>

            <div className="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-slate-600">
              Need an organizer account?{' '}
              <Link to="/register" className="font-semibold text-brand-600 hover:text-brand-700">
                Register here
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
