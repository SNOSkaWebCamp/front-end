const passwordPattern = /^(?=.*\p{Lu})(?=.*\p{Ll})(?=.*\p{Nd})(?=.*[\p{P}\p{S}])\S+$/u;
const MAX_PASSWORD_BYTES = 72;

/** @param {string} password */
export function passwordError(password) {
  if (password.length < 8 || !passwordPattern.test(password)) {
    return 'Пароль должен содержать от 8 символов, включая заглавную и строчную буквы, цифру и спецсимвол. Пробелы запрещены.';
  }
  const { read } = new TextEncoder().encodeInto(password, new Uint8Array(MAX_PASSWORD_BYTES));
  if (read < password.length) {
    const maxCharacters = Array.from(password.slice(0, read)).length;
    return `Слишком длинный пароль. Допустимое количество символов — ${maxCharacters}.`;
  }
  return '';
}
