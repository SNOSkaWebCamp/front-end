import './CSS/UppearBar.css'
import { Link } from 'react-router-dom';

const UppearBar = (props) => {
  return (
    <header>
      <span>Маркетплейс</span>
      <div >
        <Link to="/reg" >
          <button disabled={props.dis == 1}>Регистрация</button>
        </Link>
        <Link to="/auth" >
          <button disabled={props.dis == 2}>Вход</button>
        </Link>  
      </div>
    </header>
  );
}

export default UppearBar;
