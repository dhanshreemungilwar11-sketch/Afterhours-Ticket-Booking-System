import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../services/apiError';
import { validateRegistration } from '../utils/validators';
import AuthShell from '../components/auth/AuthShell';
import FormInput from '../components/ui/FormInput';
import Button from '../components/ui/Button';

export default function RegisterPage() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [values, setValues] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.value }));

  async function handleSubmit(e) {
    e.preventDefault();
    if (submitting) return;
    const found = validateRegistration(values);
    setErrors(found);
    setFormError('');
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    try {
      const user = await register({ name: values.name.trim(), email: values.email.trim(), password: values.password });
      toast.success(`Account created. Welcome, ${user.name.split(' ')[0]}.`);
      navigate('/events', { replace: true });
    } catch (err) {
      setFormError(getErrorMessage(err, 'We couldn’t create your account. Please try again.'));
      setSubmitting(false);
    }
  }

  return (
    <AuthShell
      title="Create your account"
      intro="It takes a minute. You’ll be able to book straight away."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-flare hover:underline">
            Log in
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
        <FormInput label="Full name" autoComplete="name" value={values.name} onChange={set('name')} error={errors.name} />
        <FormInput label="Email" type="email" autoComplete="email" value={values.email} onChange={set('email')} error={errors.email} />
        <FormInput
          label="Password"
          type="password"
          autoComplete="new-password"
          value={values.password}
          onChange={set('password')}
          error={errors.password}
          hint="At least 8 characters, with a letter and a number."
        />
        <FormInput
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          value={values.confirmPassword}
          onChange={set('confirmPassword')}
          error={errors.confirmPassword}
        />
        <Button type="submit" size="lg" loading={submitting} className="w-full">
          {submitting ? 'Creating account' : 'Create account'}
        </Button>
      </form>
    </AuthShell>
  );
}
