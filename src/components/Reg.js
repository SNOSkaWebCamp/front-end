import styles from './CSS/Reg.module.css'
import { useState } from 'react';
import UppearBar from "./UppearBar"
import vis from '../icons/vis.png';
import invis from '../icons/invis.png';
import { Link } from 'react-router-dom';


function ValidEmail(email) {
  // 1. Это строка и не пустая
  if (typeof email !== 'string') return 'Email должен быть строкой';
  const value = email.trim();
  if (value === '') return 'Email не заполнен';

  // 2. Нет пробелов
  if (value.includes(' ')) return 'Email не должен содержать пробелы';

  // 3. Ровно один @
  let atCount = 0;
  for (let i = 0; i < value.length; i++) {
    if (value[i] === '@') atCount++;
  }
  if (atCount === 0) return 'Email должен содержать @';
  if (atCount > 1) return 'Email должен содержать ровно один @';

  // 4. Разделяем на имя и домен
  const atIndex = value.indexOf('@');
  const local = value.slice(0, atIndex);
  const domain = value.slice(atIndex + 1);

  // 5. Имя до @ не пустое
  if (local === '') return 'Перед @ должно быть имя пользователя';

  // 6. Домен после @ не пустой
  if (domain === '') return 'После @ должен быть домен';

  // 7. В домене есть точка
  if (!domain.includes('.')) return 'Домен должен содержать точку (например, mail.ru)';

  // 8. Точка не в начале и не в конце домена
  if (domain[0] === '.') return 'Домен не может начинаться с точки';
  if (domain[domain.length - 1] === '.') return 'Домен не может заканчиваться точкой';

  // 9. Зона после последней точки ≥ 2 символов
  const lastDot = domain.lastIndexOf('.');
  const tld = domain.slice(lastDot + 1);
  if (tld.length < 2) return 'Зона домена слишком короткая';

  // 10. Запрещённые символы
  const forbidden = [' ', ',', ';', ':', '<', '>', '(', ')', '[', ']', '\\', '"'];
  for (let i = 0; i < value.length; i++) {
    if (forbidden.includes(value[i])) {
      return `Недопустимый символ: "${value[i]}"`;
    }
  }

  // 11. Имя не начинается/не заканчивается точкой
  if (local[0] === '.') return 'Имя не может начинаться с точки';
  if (local[local.length - 1] === '.') return 'Имя не может заканчиваться точкой';

  // 12. Нет двух точек подряд
  if (value.includes('..')) return 'Email не должен содержать две точки подряд';

  return null;   // null = ошибок нет  
}

function ValidPass(password) {
  // 1. Это строка
  if (typeof password !== 'string') return 'Пароль должен быть строкой';

  // 2. Длина 8–30
  if (password.length < 8) return 'Пароль должен быть не короче 8 символов';
  if (password.length > 30) return 'Пароль должен быть не длиннее 30 символов';

  // 3. Нет пробелов
  if (password.includes(' ')) return 'Пароль не должен содержать пробелы';

  // 4. Подсчёт категорий символов
  let hasUpper = false;   // A-Z
  let hasLower = false;   // a-z
  let hasDigit = false;   // 0-9
  let hasSpecial = false; // всё остальное (не буква, не цифра, не пробел)

  for (let i = 0; i < password.length; i++) {
    const ch = password[i];
    const code = ch.charCodeAt(0);

    if (code >= 65 && code <= 90) hasUpper = true;          // A-Z
    else if (code >= 97 && code <= 122) hasLower = true;    // a-z
    else if (code >= 48 && code <= 57) hasDigit = true;     // 0-9
    else hasSpecial = true;                                  // спецсимвол
  }

  if (!hasUpper) return 'Пароль должен содержать хотя бы одну заглавную букву';
  if (!hasLower) return 'Пароль должен содержать хотя бы одну строчную букву';
  if (!hasDigit) return 'Пароль должен содержать хотя бы одну цифру';
  if (!hasSpecial) return 'Пароль должен содержать хотя бы один спецсимвол';

  // 5. Запрет очевидных последовательностей (qwerty, 1234, abcd)
  const sequences = [
    'abcdefghijklmnopqrstuvwxyz',
    '0123456789',
    'qwertyuiop',
    'asdfghjkl',
    'zxcvbnm',
  ];

  const lower = password.toLowerCase();

  for (let s = 0; s < sequences.length; s++) {
    const seq = sequences[s];
    // проверяем подстроки длиной от 3 и больше
    for (let len = 3; len <= seq.length; len++) {
      for (let start = 0; start + len <= seq.length; start++) {
        const chunk = seq.slice(start, start + len);
        if (lower.includes(chunk)) {
          return `Пароль содержит очевидную последовательность: "${chunk}"`;
        }
        // и в обратном порядке (cba, 987)
        const reversed = chunk.split('').reverse().join('');
        if (lower.includes(reversed)) {
          return `Пароль содержит очевидную последовательность: "${reversed}"`;
        }
      }
    }
  }

  // 6. Запрет повторений: 3+ одинаковых символа подряд (aaa, 111, !!!)
  let run = 1;
  for (let i = 1; i < password.length; i++) {
    if (password[i] === password[i - 1]) {
      run++;
      if (run >= 3) return 'Пароль не должен содержать 3 одинаковых символа подряд';
    } else {
      run = 1;
    }
  }

  // 7. Запрет повторов вида "abcabcabc" — один и тот же блок 2-3 раза подряд
  for (let blockLen = 2; blockLen <= Math.floor(password.length / 2); blockLen++) {
    const block = password.slice(0, blockLen);
    if (password === block.repeat(Math.ceil(password.length / blockLen)).slice(0, password.length)) {
      // убедимся, что это реально повторение целого блока
      let isRepeating = true;
      for (let i = 0; i < password.length; i++) {
        if (password[i] !== block[i % blockLen]) {
          isRepeating = false;
          break;
        }
      }
      if (isRepeating) return 'Пароль не должен состоять из повторяющегося блока';
    }
  }

  return null;   // null = ошибок нет  
}

function RegFin(data) {
  const forma = document.getElementById('form')
  for (var i=0; i<=3; i++) forma[i].classList.remove(styles.error)

  //Проверка на пустоту полей
  if (data[0].value == '') {
    forma[0].classList.add(styles.error);
    alert('Имя не введено!')
  }

  if (data[1].value == '') {
    forma[1].classList.add(styles.error)
    alert('Не указана эл. почта!')
  }
  if (data[2].value == '') {
    forma[2].classList.add(styles.error)
    alert('Не введён пароль!')
  }
  if (data[3].value == '') {
    forma[3].classList.add(styles.error)
    alert('Пароль повторно не введён!')
  }

  if ((forma[0].classList.contains(styles.error)) || (forma[1].classList.contains(styles.error)) || (forma[2].classList.contains(styles.error)) || (forma[3].classList.contains(styles.error))) return;

  //Валидация email
  if (ValidEmail(data[1].value) != null) {
    data[1].classList.add(styles.error)
    alert(ValidEmail(data[1].value))
    return;
  }

  //Валидация пароля
  if (ValidPass(data[2].value) != null) {
    data[2].classList.add(styles.error)
    alert(ValidPass(data[2].value))
    return;
  }

  //Проверка на совпадение паролей
  if (data[2].value !== data[3].value) {
    forma[2].classList.add(styles.error)
    forma[3].classList.add(styles.error)
    alert('Пароли не совпадают!')
    return;
  }

  //Если всё пройдено, то формируется объект и отправляется в запрос
  const userData = {
    name: forma[0].value,
    email: forma[1].value,
    password: forma[2].value,
    role: forma[4].checked == 1 ? forma[4].value : forma[5].value
  };

  console.log(userData)

  Request(userData);
}

async function Request(userData) {
  try {
    const response = await fetch(
      'http://localhost:18080/api/auth/register',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(userData)
      }
    );

    if (response.status === 201) {
      alert('Регистрация прошла успешно! Проверьте почту.');
    } else if (response.status === 409) {
      alert('Такой пользователь уже существует!');
    } else if (response.status === 400) {
      alert('Сервер отклонил введённые данные.');
    } else {
      alert(`Ошибка регистрации: ${response.status}`);
    }

  } catch (error) {
    console.error(error);
    alert('Не удалось подключиться к серверу!');
  }
}

const Reg = () => {
    const [showPass1, showPassSet1] = useState(false)
    const [showPass2, showPassSet2] = useState(false)
    const changePass = (el, func, val) => {
      el.preventDefault();
      func(!val)
    }

    return (
      <>
        <UppearBar/>
        <div className={styles.reg}>
          <div className={styles.sign}>
            <h3>Регистрация</h3>
          </div>  
          <form id='form' className={styles.form}>
            <p >
              <input type="text" placeholder="Введите имя" className={styles.uppear}/>
            </p>
            <p>
              <input type="text" placeholder="Введите эл. почту" className={styles.uppear}/>
            </p>
            <p className={styles.offSet}>
              <input type={showPass1 == 0 ? "password" : "text"} placeholder="Введите пароль" className={styles.uppear}/>
              <img className='eye' src={showPass1 == 1 ? vis : invis} onClick={(el) => changePass(el, showPassSet1, showPass1)}/> 
            </p>
            <p className={styles.offSet}>
              <input type={showPass2 == 0 ? "password" : "text"} placeholder="Повторите пароль" className={styles.uppear}/>
              <img className='eye' src={showPass2 == 1 ? vis : invis} onClick={(el) => changePass(el, showPassSet2, showPass2)}/>
            </p>
            
            <div className={styles.choiseOfRole}>
              <p>Выберите роль</p>
              <div>
                <input  type="radio" name="role" value="buyer" checked='True' id={styles.lower}/>
                <span>Я ищу оборудование</span>
              </div>
              <div>
                <input type="radio" name="role" value="seller" checked='False' id={styles.lower}/>
                <span>Я сдаю оборудование</span>
              </div>
            </div>  
          </form>

          <div className={styles.lowerButtons}>
            <button className={styles.regBut}
              onClick={(e) => RegFin(document.getElementById('form').elements)}>
              Зарегистрироваться
            </button>

            <Link to="/auth" className={styles.authBut}>
              <button className={styles.authBut}>
                Уже есть аккаунт? Войти
              </button>
            </Link>
          </div>

        </div>
      </>  
    )
}

export default Reg;