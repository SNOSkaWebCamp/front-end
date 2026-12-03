import { useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import api, { apiError, MAIL_REQUEST_TIMEOUT_MS } from '../api';
import styles from './CSS/Auth.module.css';

export function VerifyEmail() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const { verifyEmail } = useAuth();
  const codeInput = useRef(/** @type {HTMLInputElement | null} */ (null));
  const [pending, setPending] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const { email, verificationToken, from } = state ?? {};
  const canVerify = Boolean(email && verificationToken);

  async function handleSubmit(event) {
    event.preventDefault();
    if (pending || !canVerify) return;
    const form = new FormData(event.currentTarget);
    setPending('verify');
    setError('');
    setSent(false);
    try {
      await verifyEmail({
        email,
        code: form.get('code'),
        verificationToken,
      });
      navigate(from || '/catalog', { replace: true });
    } catch (requestError) {
      setError(requestError.response?.status === 429
        ? 'Слишком много попыток. Попробуйте позже.'
        : apiError(requestError, 'Не удалось подтвердить адрес. Попробуйте ещё раз.'));
    } finally {
      setPending('');
    }
  }

  async function handleResend() {
    if (pending || !canVerify) return;
    setPending('resend');
    setError('');
    setSent(false);
    try {
      await api.post('/api/auth/resend-verification', { email, verificationToken }, {
        skipAuth: true,
        timeout: MAIL_REQUEST_TIMEOUT_MS,
      });
      if (codeInput.current) {
        codeInput.current.value = '';
        codeInput.current.focus();
      }
      setSent(true);
    } catch (requestError) {
      setError(requestError.response?.status === 429
        ? 'Слишком много запросов. Попробуйте позже.'
        : apiError(requestError, 'Не удалось отправить письмо. Попробуйте ещё раз.'));
    } finally {
      setPending('');
    }
  }

  return (
    <main className={styles.page}>
      <section className={styles.card}>
        <h1>Подтверждение почты</h1>
        {canVerify ? (
          <>
            <p>Введите восьмизначный код из письма на {email}. Он действует 10 минут.</p>
            <form className={styles.form} onSubmit={handleSubmit}>
              <label>
                Код из письма
                <input ref={codeInput} name="code" inputMode="numeric" autoComplete="one-time-code"
                  pattern="[0-9]{8}" maxLength={8} required />
              </label>
              {error && <p className={styles.error} role="alert">{error}</p>}
              {sent && <p role="status">Если адрес ещё не подтверждён, мы отправили новый код.</p>}
              <button className={styles.primary} disabled={Boolean(pending)}>
                {pending === 'verify' ? 'Подтверждаем…' : 'Подтвердить почту и войти'}
              </button>
              <button type="button" className={styles.secondary} disabled={Boolean(pending)} onClick={handleResend}>
                {pending === 'resend' ? 'Отправляем…' : 'Отправить новый код'}
              </button>
            </form>
          </>
        ) : <p>Войдите в аккаунт, чтобы продолжить подтверждение почты.</p>}
        <p><Link to="/login" state={{ from }}>Перейти ко входу</Link></p>
      </section>
    </main>
  );
}
