import { useState } from 'react';
import UppearBar from "./UppearBar"
import { Link } from 'react-router-dom';
import vis from '../icons/vis.png';
import invis from '../icons/invis.png';


const Auth = () => {
    const [showPass, showPassSet] = useState(false)
    const changePass = (el) => {
      el.preventDefault();
      showPassSet(!showPass)
    }

    return (
      <>
        <UppearBar dis={2} />
        <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <h3>Вход</h3>
          <form>
            <p>
              <input type="text" placeholder="Введите эл. почту"/>
            </p>
            <p style={{display: 'flex'}}>
              <input type={showPass == 0 ? "password" : "text"} placeholder="Введите пароль"/>
              <img src={showPass == 1 ? vis : invis} onClick={(el) => changePass(el)}/>
            </p>
          </form><button>Вход</button>
          
          <Link to="/reg" >
            <button onClick={{}}>Нет аккаунта? Зарегистрироваться</button>
          </Link> 
          <button>Забыли пароль?</button>
        </div>
      </>  
    )
}

export default Auth;