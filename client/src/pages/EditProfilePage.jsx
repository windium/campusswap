import { useState } from 'react';
import { api } from '../api/client.js';
import { useAuth } from '../hooks/useAuth.js';
import { checkLength } from '../utils/validation.js';
import FormField from '../components/FormField.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import styles from './FormPage.module.css';

export default function EditProfilePage() {
  const { user, updateUser } = useAuth();
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    fields.phone = fields.phone.trim();
    const issues = {
      name: checkLength(fields.name, 2, 80),
      department: checkLength(fields.department, 2, 80),
      phone: fields.phone && checkLength(fields.phone, 1, 1000),
    };
    setErrors(issues);
    setSaved(false);
    if (Object.values(issues).some(Boolean)) return;

    setSaving(true);
    try {
      const data = await api.patch('/users/me', fields);
      updateUser(data.user);
      setSaved(true);
    } catch (err) {
      setErrors({ form: err.message });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="container page">
      <form className={`card ${styles.panel}`} onSubmit={submit} onChange={() => setSaved(false)} noValidate>
        <h1>Edit profile</h1>
        <FormField label="Full name" name="name" defaultValue={user.name} autoComplete="name" error={errors.name} />
        <FormField label="Department" name="department" defaultValue={user.department} error={errors.department} />
        <FormField label="Phone (optional)" type="tel" name="phone" defaultValue={user.phone ?? ''}
          autoComplete="tel" error={errors.phone} />
        {errors.form && <ErrorMessage message={errors.form} />}
        <button className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</button>
        {saved && <p role="status">Profile saved.</p>}
      </form>
    </div>
  );
}
