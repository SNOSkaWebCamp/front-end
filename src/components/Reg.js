import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import api, { apiError } from '../api';
import PasswordField from './PasswordField';
import styles from './CSS/Auth.module.css';

const passwordPattern = /^(?=.*\p{Lu})(?=.*\p{Ll})(?=.*\p{Nd})(?=.*[\p{P}\p{S}])\S+$/u;
const MAX_PASSWORD_BYTES = 72;

export default function Reg() {
  const location = useLocation();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get('name') ?? '').trim();
    const email = String(form.get('email') ?? '').trim();
    const password = String(form.get('password') ?? '');
    const role = form.get('role');

    if (!name) {
      setError('Введите имя.');
      return;
    }
    if (password !== form.get('confirmPassword')) {
      setError('Пароли не совпадают.');
      return;
    }
    if (password.length < 8 || !passwordPattern.test(password)) {
      setError('Пароль должен содержать от 8 символов, включая заглавную и строчную буквы, цифру и спецсимвол. Пробелы запрещены.');
      return;
    }

    const { read } = new TextEncoder().encodeInto(password, new Uint8Array(MAX_PASSWORD_BYTES));
    if (read < password.length) {
      const maxCharacters = Array.from(password.slice(0, read)).length;
      setError(`Слишком длинный пароль. Допустимое количество символов — ${maxCharacters}.`);
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      await api.post('/api/auth/register', { name, email, password, role }, { skipAuth: true });
      navigate('/check-email', { state: { email, from: location.state?.from }, replace: true });
    } catch (requestError) {
      const status = requestError.response?.status;
      if (status === 409) setError('Эта электронная почта уже зарегистрирована.');
      else if (status === 429) setError('Слишком много попыток. Попробуйте позже.');
      else setError(apiError(requestError, 'Не удалось зарегистрироваться. Попробуйте ещё раз.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className={styles.page}>
      <section className={styles.card}>
        <h1>Регистрация</h1>
        <form className={styles.form} onSubmit={handleSubmit}>
          <label>Имя<input name="name" autoComplete="name" maxLength={255} required /></label>
          <label>
            Электронная почта
            <input name="email" type="email" autoComplete="email" maxLength={255} required />
          </label>
          <PasswordField name="password" autoComplete="new-password" minLength={8}
            aria-describedby="password-hint">
            Пароль
          </PasswordField>
          <small id="password-hint">От 8 символов. Добавьте заглавную и строчную буквы, цифру и спецсимвол.</small>
          <PasswordField name="confirmPassword" autoComplete="new-password">Повторите пароль</PasswordField>
          <fieldset className={styles.roles}>
            <legend>Выберите роль</legend>
            <label><input type="radio" name="role" value="RENTER" defaultChecked /> Арендатор</label>
            <label><input type="radio" name="role" value="OWNER" /> Владелец</label>
          </fieldset>
          {error && <p className={styles.error} role="alert">{error}</p>}
          <button className={styles.primary} disabled={submitting}>
            {submitting ? 'Регистрируем…' : 'Зарегистрироваться'}
          </button>
        </form>
        <p>Уже есть аккаунт? <Link to="/login" state={location.state}>Войти</Link></p>
      </section>
    </main>
  );
}
