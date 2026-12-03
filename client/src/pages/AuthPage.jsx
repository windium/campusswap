import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../hooks/useAuth.js';
import { checkEmail, checkLength } from '../utils/validation.js';
import FormField from '../components/FormField.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import styles from './FormPage.module.css';

export default function AuthPage({ signup = false }) {
  const { login, register } = useAuth();
  const { state } = useLocation();
  const navigate = useNavigate();
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const title = signup ? 'Sign up' : 'Log in';

  async function submit(event) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    fields.password = fields.password.trim();
    const issues = {
      email: checkEmail(fields.email),
      password: checkLength(fields.password, 8, 200),
    };
    if (signup) {
      issues.name = checkLength(fields.name, 2, 80);
      issues.department = checkLength(fields.department, 2, 80);
    }
    setErrors(issues);
    if (Object.values(issues).some(Boolean)) return;

    setBusy(true);
    try {
      if (signup) await register(fields);
      else await login(fields.email, fields.password);
      navigate(state?.from || '/', { replace: true });
    } catch (error) {
      setErrors(error.status === 409 ? { email: error.message } : { form: error.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="container page">
      <form className={`card ${styles.panel}`} onSubmit={submit} noValidate>
        <h1>{title}</h1>
        {signup && (
          <>
            <FormField name="name" label="Full name" autoComplete="name" error={errors.name} />
            <FormField name="department" label="Department" error={errors.department} />
          </>
        )}
        <FormField name="email" label="University email" type="email" autoComplete="email"
          placeholder="name@university.edu.tr" error={errors.email} />
        <FormField name="password" label="Password" type="password" error={errors.password}
          autoComplete={signup ? 'new-password' : 'current-password'} />
        {errors.form && <ErrorMessage message={errors.form} />}
        <button className="btn btn-primary" disabled={busy}>{busy ? 'Please wait…' : title}</button>
        <p className="muted">
          {signup ? 'Already have an account? ' : 'New to CampusSwap? '}
          <Link to={signup ? '/login' : '/register'} state={state}>{signup ? 'Log in' : 'Sign up'}</Link>
        </p>
      </form>
    </div>
  );
}
