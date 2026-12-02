import styles from './CSS/UppearBar.module.css'
import { Link } from 'react-router-dom';
import hol from '../icons/holiday.png';

const UppearBar = (props) => {
  return (
    <header className={styles.header}>
      <div className={styles.pair}>

        <div className={styles.holiday}>
          <img className={styles.holImg} src={hol}/>
          <div className={styles.holTextBlock}>
            <p className={styles.textLine}>БЕРИ НА</p> 
            <p className={styles.textLine}>ПРАЗДНИК</p>
          </div>
        </div>
        <button className={styles.catalogue}>
          Каталог
        </button>
      </div>

      <div className={styles.pair}>
        <button className={styles.technic}>
          + Сдать технику
        </button>
        <button className={styles.profile}>
          Профиль
        </button>
      </div>
    </header>
  );
}

export default UppearBar;
