import { useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import api, { apiError } from '../api';
import PasswordField from './PasswordField';
import { passwordError } from './passwordValidation';
import styles from './CSS/Auth.module.css';

export function VerifyEmail() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const { verifyEmail } = useAuth();
  const emailInput = useRef(/** @type {HTMLInputElement | null} */ (null));
  const codeInput = useRef(/** @type {HTMLInputElement | null} */ (null));
  const [pending, setPending] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (pending) return;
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

    setPending('verify');
    setError('');
    setSent(false);
    try {
      await verifyEmail({
        email: String(form.get('email') ?? '').trim(),
        code: form.get('code'),
        password,
      });
      navigate(state?.from || '/catalog', { replace: true });
    } catch (requestError) {
      setError(requestError.response?.status === 429
        ? 'Слишком много попыток. Попробуйте позже.'
        : apiError(requestError, 'Не удалось подтвердить адрес. Попробуйте ещё раз.'));
    } finally {
      setPending('');
    }
  }

  async function handleResend() {
    if (pending || !emailInput.current?.reportValidity()) return;
    setPending('resend');
    setError('');
    setSent(false);
    try {
      await api.post('/api/auth/resend-verification', { email: emailInput.current.value.trim() }, { skipAuth: true });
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
        <p>Введите восьмизначный код из письма. Он действует 10 минут.</p>
        <form className={styles.form} onSubmit={handleSubmit}>
          <label>
            Электронная почта
            <input ref={emailInput} name="email" type="email" autoComplete="email" maxLength={255}
              defaultValue={state?.email} readOnly={Boolean(pending)} required />
          </label>
          <label>
            Код из письма
            <input ref={codeInput} name="code" inputMode="numeric" autoComplete="one-time-code"
              pattern="[0-9]{8}" maxLength={8} required />
          </label>
          <PasswordField name="password" autoComplete="new-password" minLength={8}
            aria-describedby="verify-password-hint">
            Пароль для входа
          </PasswordField>
          <small id="verify-password-hint">От 8 символов. Добавьте заглавную и строчную буквы, цифру и спецсимвол.</small>
          <PasswordField name="confirmPassword" autoComplete="new-password">Повторите пароль</PasswordField>
          {error && <p className={styles.error} role="alert">{error}</p>}
          {sent && <p role="status">Если адрес ещё не подтверждён, мы отправили новый код.</p>}
          <button className={styles.primary} disabled={Boolean(pending)}>
            {pending === 'verify' ? 'Подтверждаем…' : 'Подтвердить почту и войти'}
          </button>
          <button type="button" className={styles.secondary} disabled={Boolean(pending)} onClick={handleResend}>
            {pending === 'resend' ? 'Отправляем…' : 'Отправить новый код'}
          </button>
        </form>
        <p><Link to="/login" state={{ from: state?.from }}>Перейти ко входу</Link></p>
      </section>
    </main>
  );
}
