import { useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import api, { apiError } from '../api';
import PasswordField from './PasswordField';
import { passwordError } from './passwordValidation';
import styles from './CSS/Auth.module.css';

export function CheckEmail() {
  const { state } = useLocation();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get('email') ?? '').trim();
    setSubmitting(true);
    setError('');
    setSent(false);
    try {
      await api.post('/api/auth/resend-verification', { email }, { skipAuth: true });
      setSent(true);
    } catch (requestError) {
      setError(requestError.response?.status === 429
        ? 'Слишком много попыток. Попробуйте позже.'
        : apiError(requestError, 'Не удалось отправить письмо. Попробуйте ещё раз.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className={styles.page}>
      <section className={styles.card}>
        <h1>Проверьте почту</h1>
        <p>Откройте ссылку из письма, чтобы подтвердить адрес. Если письма нет, проверьте папку «Спам» или запросите его повторно.</p>
        <form className={styles.form} onSubmit={handleSubmit}>
          <label>
            Электронная почта
            <input name="email" type="email" autoComplete="email" maxLength={255}
              defaultValue={state?.email} required />
          </label>
          {error && <p className={styles.error} role="alert">{error}</p>}
          {sent && <p role="status">Если адрес ещё не подтверждён, мы отправили новую ссылку.</p>}
          <button className={styles.primary} disabled={submitting}>
            {submitting ? 'Отправляем…' : 'Отправить письмо ещё раз'}
          </button>
        </form>
        <p><Link to="/login" state={{ from: state?.from }}>Перейти ко входу</Link></p>
      </section>
    </main>
  );
}

export function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const { hash } = useLocation();
  const token = new URLSearchParams(hash.slice(1)).get('token') || searchParams.get('token');
  return <VerifyEmailForm key={token} token={token} />;
}

function VerifyEmailForm({ token }) {
  const [verified, setVerified] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    if (!token || submitting) return;
    const form = new FormData(event.currentTarget);
    const password = String(form.get('password') ?? '');
    if (password !== form.get('confirmPassword')) {
      setError('Пароли не совпадают.');
      return;
    }
    const validationError = passwordError(password);
    if (validationError) {
      setError(validationError);
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await api.post('/api/auth/verify-email', { token, password }, { skipAuth: true });
      setVerified(true);
    } catch (requestError) {
      setError(apiError(requestError, 'Не удалось подтвердить адрес. Попробуйте ещё раз.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className={styles.page}>
      <section className={styles.card}>
        <h1>Подтверждение почты</h1>
        {verified ? (
          <>
            <p role="status">Адрес подтверждён. Теперь можно войти в аккаунт.</p>
            <p><Link to="/login">Войти</Link></p>
          </>
        ) : !token ? (
          <p className={styles.error} role="alert">Ссылка для подтверждения неполная.</p>
        ) : <form className={styles.form} onSubmit={handleSubmit}>
          <PasswordField name="password" autoComplete="new-password" minLength={8} disabled={submitting}>
            Пароль для входа
          </PasswordField>
          <small>От 8 символов. Добавьте заглавную и строчную буквы, цифру и спецсимвол.</small>
          <PasswordField name="confirmPassword" autoComplete="new-password" disabled={submitting}>
            Повторите пароль
          </PasswordField>
          {error && <p className={styles.error} role="alert">{error}</p>}
          <button className={styles.primary} disabled={submitting}>{submitting ? 'Подтверждаем…' : 'Подтвердить почту'}</button>
        </form>}
        {!verified && <p><Link to="/check-email">Запросить новое письмо</Link></p>}
      </section>
    </main>
  );
}
