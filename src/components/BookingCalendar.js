import { useId, useState } from 'react';
import { overlapsBooking, todayDate } from './bookingDates';
import styles from './CSS/EquipmentDetailsPage.module.css';

const WEEKDAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
const monthFormat = new Intl.DateTimeFormat('ru-RU', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const dayFormat = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'long', timeZone: 'UTC' });

export default function BookingCalendar({ unavailable, dates, onChange, disabled }) {
  const titleId = useId();
  const today = todayDate();
  const [month, setMonth] = useState(() => new Date(today.slice(0, 7) + '-01'));
  const [error, setError] = useState('');
  const { startDate, endDate } = dates;
  const choosingReturn = startDate && !endDate;
  const year = month.getUTCFullYear();
  const monthIndex = month.getUTCMonth();
  const leadingDays = (month.getUTCDay() + 6) % 7;
  const monthDays = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();

  function moveMonth(offset) {
    setMonth(new Date(Date.UTC(year, monthIndex + offset, 1)));
  }

  function selectDate(date) {
    setError('');
    if (!choosingReturn) {
      onChange({ startDate: date, endDate: '' });
      return;
    }

    if (date <= startDate) {
      setError('Дата возврата должна быть позже даты начала.');
      return;
    }
    if (overlapsBooking(startDate, date, unavailable)) {
      setError('В этом периоде есть занятые дни. Выберите другую дату или сбросьте период.');
      return;
    }
    onChange({ startDate, endDate: date });
  }

  return (
    <section className={styles.calendar} aria-labelledby={titleId}>
      <h2 id={titleId}>Календарь доступности</h2>
      <div className={styles.monthBar}>
        <button type="button" onClick={() => moveMonth(-1)}
          disabled={month.toISOString().slice(0, 7) <= today.slice(0, 7)} aria-label="Предыдущий месяц">‹</button>
        <strong aria-live="polite">{monthFormat.format(month)}</strong>
        <button type="button" onClick={() => moveMonth(1)} aria-label="Следующий месяц">›</button>
      </div>
      <div className={styles.days}>
        {WEEKDAYS.map((day) => <span key={day} className={styles.weekday}>{day}</span>)}
        {Array.from({ length: leadingDays }, (_, index) => <span key={index} aria-hidden="true" />)}
        {Array.from({ length: monthDays }, (_, index) => {
          const day = index + 1;
          const date = new Date(Date.UTC(year, monthIndex, day)).toISOString().slice(0, 10);
          const busy = unavailable.some((range) => range.startDate <= date && date < range.endDate);
          const validReturn = choosingReturn && date > startDate && !overlapsBooking(startDate, date, unavailable);
          const returnOnly = busy && validReturn;
          const endpoint = date === startDate || date === endDate;
          const inRange = startDate < date && date < endDate;
          const appearance = endpoint ? styles.endpoint : inRange || returnOnly ? styles.inRange : busy ? styles.busyDay : '';
          return (
            <button type="button" key={date} className={appearance}
              disabled={disabled || date < today || (busy && !validReturn)}
              aria-label={dayFormat.format(new Date(date)) + (returnOnly || (busy && endpoint) ? ', доступен только возврат' : busy ? ', занято' : '')}
              aria-pressed={Boolean(endpoint || inRange)} onClick={() => selectDate(date)}>
              {day}
            </button>
          );
        })}
      </div>
      <p className={styles.hint}>
        {choosingReturn ? 'Выберите дату возврата.' : 'Выберите дату начала аренды.'} Занятые даты зачёркнуты. День возврата не оплачивается.
      </p>
      {error && <p className={styles.error} role="alert">{error}</p>}
      {startDate && (
        <button
          type="button"
          className={styles.textButton}
          disabled={disabled}
          onClick={() => {
            setError('');
            onChange({ startDate: '', endDate: '' });
          }}
        >
          Сбросить даты
        </button>
      )}
    </section>
  );
}
