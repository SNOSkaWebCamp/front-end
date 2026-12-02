import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import api, { apiError } from '../api';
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
  const token = searchParams.get('token');
  const pendingRequest = useRef(null);
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (!token) return;
    if (pendingRequest.current?.token !== token) {
      pendingRequest.current = {
        token,
        promise: api.get('/api/auth/verify-email', { params: { token }, skipAuth: true })
          .then(() => ({ token, error: '' }))
          .catch((error) => ({
            token,
            error: error.response?.status === 400
              ? 'Ссылка недействительна или срок её действия истёк.'
              : apiError(error, 'Не удалось подтвердить адрес. Попробуйте открыть ссылку ещё раз.')
          })),
      };
    }
    let active = true;
    pendingRequest.current.promise.then((response) => {
      if (active) setResult(response);
    });
    return () => { active = false; };
  }, [token]);

  const checking = token && result?.token !== token;
  const error = token ? result?.error : 'Ссылка для подтверждения неполная.';

  return (
    <main className={styles.page}>
      <section className={styles.card}>
        <h1>Подтверждение почты</h1>
        {checking ? (
          <p role="status">Проверяем ссылку…</p>
        ) : error ? (
          <>
            <p className={styles.error} role="alert">{error}</p>
            <p><Link to="/check-email">Запросить новое письмо</Link></p>
            <p><Link to="/login">Перейти ко входу</Link></p>
          </>
        ) : (
          <>
            <p role="status">Адрес подтверждён. Теперь можно войти в аккаунт.</p>
            <p><Link to="/login">Войти</Link></p>
          </>
        )}
      </section>
    </main>
  );
}
