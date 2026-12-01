import styles from './CSS/UppearBar.module.css'
import { Link } from 'react-router-dom';

const UppearBar = (props) => {
  return (
    <header className={StyleSheet.header}>
      <span>Маркетплейс</span>
      <div className={styles.div} >
        <Link to="/reg" >
          <button className={styles.button} disabled={props.dis == 1}>Регистрация</button>
        </Link>
        <Link to="/auth" >
          <button disabled={props.dis == 2}>Вход</button>
        </Link>  
      </div>
    </header>
  );
}

export default UppearBar;
