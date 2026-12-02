import { useId, useState } from 'react';
import visibleIcon from '../icons/vis.png';
import hiddenIcon from '../icons/invis.png';
import styles from './CSS/Auth.module.css';

export default function PasswordField({ children, ...inputProps }) {
  const [visible, setVisible] = useState(false);
  const id = useId();

  return (
    <div className={styles.field}>
      <label htmlFor={id}>{children}</label>
      <div className={styles.password}>
        <input id={id} type={visible ? 'text' : 'password'} required {...inputProps} />
        <button type="button" onClick={() => setVisible(!visible)}
          aria-label={visible ? 'Скрыть пароль' : 'Показать пароль'}>
          <img src={visible ? visibleIcon : hiddenIcon} alt="" />
        </button>
      </div>
    </div>
  );
}
