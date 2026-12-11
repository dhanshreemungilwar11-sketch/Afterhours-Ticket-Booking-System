import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../services/apiError';
import { IS_MOCK } from '../services/config';
import { validateLogin } from '../utils/validators';
import AuthShell from '../components/auth/AuthShell';
import FormInput from '../components/ui/FormInput';
import Button from '../components/ui/Button';

// Shown only in mock mode, so reviewers can try both roles. The real backend has no such accounts.
const DEMO_ACCOUNTS = [
  { label: 'Customer', email: 'asha@afterhours.dev', password: 'Asha@2026' },
  { label: 'Admin', email: 'admin@afterhours.dev', password: 'Admin@2026' },
];

export default function LoginPage() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [values, setValues] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.value }));

  async function handleSubmit(e) {
    e.preventDefault();
    if (submitting) return;
    const found = validateLogin(values);
    setErrors(found);
    setFormError('');
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    try {
      const user = await login({ email: values.email.trim(), password: values.password });
      toast.success(`Welcome back, ${user.name.split(' ')[0]}.`);
      const fallback = user.role === 'admin' ? '/admin' : '/events';
      navigate(location.state?.from || fallback, { replace: true });
    } catch (err) {
      setFormError(getErrorMessage(err, 'Log in failed. Please try again.'));
      setSubmitting(false);
    }
  }

  return (
    <AuthShell
      title="Welcome back"
      intro="Log in to book tickets and manage your bookings."
      footer={
        <>
          New to AFTERHOURS?{' '}
          <Link to="/register" className="font-semibold text-flare hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {formError && (
          <p role="alert" className="rounded-xl border border-stop/40 bg-stop/10 px-4 py-3 text-sm text-ivory">
            {formError}
          </p>
        )}
        <FormInput label="Email" type="email" autoComplete="email" value={values.email} onChange={set('email')} error={errors.email} />
        <FormInput label="Password" type="password" autoComplete="current-password" value={values.password} onChange={set('password')} error={errors.password} />
        <Button type="submit" size="lg" loading={submitting} className="w-full">
          {submitting ? 'Logging in' : 'Log in'}
        </Button>
      </form>

      {IS_MOCK && (
        <div className="mt-6 rounded-xl border border-dashed border-amber/40 p-4">
          <p className="text-sm text-amber">Demo mode: fill in a test account</p>
          <div className="mt-3 flex gap-2">
            {DEMO_ACCOUNTS.map((account) => (
              <Button
                key={account.label}
                variant="secondary"
                size="sm"
                onClick={() => {
                  setValues({ email: account.email, password: account.password });
                  setErrors({});
                }}
              >
                {account.label}
              </Button>
            ))}
          </div>
        </div>
      )}
    </AuthShell>
  );
}
