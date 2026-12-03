import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { apiError } from '../api';
import PasswordField from './PasswordField';
import styles from './CSS/Auth.module.css';

export default function Auth() {
  const { login, loading } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get('email') ?? '').trim();
    setSubmitting(true);
    setError('');
    try {
      await login({ email, password: String(form.get('password') ?? '') });
      navigate(location.state?.from || '/catalog', { replace: true });
    } catch (requestError) {
      const status = requestError.response?.status;
      const verificationToken = requestError.response?.data?.verificationToken;
      if (status === 403 && verificationToken) {
        navigate('/check-email', { state: { email, verificationToken, from: location.state?.from } });
      } else if (status === 401) {
        setError('Неверная электронная почта или пароль.');
      } else if (status === 429) {
        setError('Слишком много попыток. Попробуйте позже.');
      } else {
        setError(apiError(requestError, 'Не удалось войти. Попробуйте ещё раз.'));
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className={styles.page}>
      <section className={styles.card}>
        <h1>Вход в систему</h1>
        <form className={styles.form} onSubmit={handleSubmit}>
          <label>
            Электронная почта
            <input name="email" type="email" autoComplete="email" maxLength={255} required />
          </label>
          <PasswordField name="password" autoComplete="current-password">Пароль</PasswordField>
          {error && <p className={styles.error} role="alert">{error}</p>}
          <button className={styles.primary} disabled={loading || submitting}>
            {submitting ? 'Входим…' : 'Войти'}
          </button>
        </form>
        <p>Нет аккаунта? <Link to="/register" state={location.state}>Зарегистрироваться</Link></p>
      </section>
    </main>
  );
}
