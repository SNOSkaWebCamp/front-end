import styles from './CSS/Auth.module.css'
import { useState } from 'react';
import UppearBar from "./UppearBar"
import { Link } from 'react-router-dom';
import vis from '../icons/vis.png';
import invis from '../icons/invis.png';


const Auth = () => {
    const [showPass1, showPassSet1] = useState(false)
    const [showPass2, showPassSet2] = useState(false)
    const changePass = (el, func, val) => {
      el.preventDefault();
      func(!val)
    }

    return (
      <>
        <div className={styles.auth}>
          <div className={styles.sign}>
            <h3>Вход в систему</h3>
          </div>  
          <form id={styles.form}>
            <p>
              <input type="text" placeholder="Введите эл. почту" id={styles.uppear}/>
            </p>
            <p className={styles.offSet}>
              <input type={showPass1 == 0 ? "password" : "text"} placeholder="Введите пароль" id={styles.uppear}/>
              <img className='eye' src={showPass1 == 1 ? vis : invis} onClick={(el) => changePass(el, showPassSet1, showPass1)}/> 
            </p> 
          </form>

          <button className={styles.enter}>Вход</button>
          
          <div className={styles.lowerButtons}>
          <Link to="/reg" >
            <button onClick={{}}>Нет аккаунта? Зарегистрироваться</button>
          </Link> 
          <button>Забыли пароль?</button>
          </div>
        </div>
      </>  
    )
}

export default Auth;