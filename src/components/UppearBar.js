import { useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import styles from './CSS/UppearBar.module.css';

export default function UppearBar() {
  const { user, loading, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const profile = useRef(null);
  const owner = user?.role === 'OWNER';
  const initials = user?.name.trim().split(/\s+/).slice(0, 2)
    .map((word) => Array.from(word)[0]).join('').toUpperCase();

  useEffect(() => {
    if (profile.current) profile.current.open = false;
  }, [location]);

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  function handleEscape(event) {
    if (event.key === 'Escape' && event.currentTarget.open) {
      event.currentTarget.open = false;
      event.currentTarget.querySelector('summary').focus();
    }
  }

  return (
    <header className={styles.header}>
      <nav className={styles.inner} aria-label="Основная навигация">
        <div className={styles.pair}>
          <Link className={styles.holiday} to="/" aria-label="Бери на праздник — главная">
            <img className={styles.holImg} src={`${process.env.PUBLIC_URL || ''}/holiday.png`} alt="" />
            <span>БЕРИ НА<br />ПРАЗДНИК</span>
          </Link>
          <Link className={styles.catalogue} to="/catalog">Каталог</Link>
        </div>

        <div className={styles.pair}>
          {owner && <Link className={styles.technic} to="/add-equipment">+ Сдать технику</Link>}
          {user ? (
            <details className={styles.profile} ref={profile} onKeyDown={handleEscape}
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
              }}>
              <summary className={styles.profileButton}>
                <span className={styles.avatar} aria-hidden="true">{initials}</span>
                <span className={styles.profileName}>{user.name}</span>
                <span className={styles.chevron} aria-hidden="true">⌄</span>
              </summary>
              <div className={styles.menu}>
                {owner && <Link to="/my-equipment">Мои вещи</Link>}
                {user.role === 'RENTER' && <Link to="/my-orders">Мои заказы</Link>}
                {owner && <Link to="/incoming-orders">Входящие заявки</Link>}
                <button type="button" onClick={handleLogout}>Выйти</button>
              </div>
            </details>
          ) : !loading && <Link className={styles.profileButton} to="/login">Войти</Link>}
        </div>
      </nav>
    </header>
  );
}
