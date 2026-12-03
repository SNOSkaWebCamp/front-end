import { useEffect, useState } from 'react';
import api, { apiError } from '../api';
import styles from './CSS/EquipmentDetailsPage.module.css';

/** @param {{equipment: any, editable?: boolean, onChange?: import('react').Dispatch<import('react').SetStateAction<any>>}} props */
export default function EquipmentRating({ equipment, editable = false, onChange }) {
  const [score, setScore] = useState(equipment.viewerRating ?? '');
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loadError, setLoadError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!editable) return undefined;
    const controller = new AbortController();
    api.get(`/api/equipment/${encodeURIComponent(equipment.id)}/rating`, { signal: controller.signal })
      .then(({ data }) => {
        if (controller.signal.aborted) return;
        onChange?.(previous => ({ ...previous, ...data }));
        setScore(data.viewerRating ?? '');
      })
      .catch(failure => {
        if (!controller.signal.aborted) {
          setLoadError(apiError(failure, 'Не удалось загрузить данные для оценки.'));
        }
      });
    return () => controller.abort();
  }, [editable, equipment.id, onChange, attempt]);

  async function submit(event) {
    event.preventDefault();
    if (pending || score === '') return;
    setPending(true);
    setError('');
    setMessage('');
    try {
      const { data } = await api.put(`/api/equipment/${encodeURIComponent(equipment.id)}/rating`, { score: Number(score) });
      onChange?.(previous => previous?.id === equipment.id ? { ...previous, ...data } : previous);
      setMessage('Оценка сохранена.');
    } catch (failure) {
      setError(apiError(failure, 'Не удалось сохранить оценку. Попробуйте ещё раз.'));
    } finally {
      setPending(false);
    }
  }

  const summary = equipment.ratingCount > 0
    ? `★ ${Number(equipment.ratingAverage).toLocaleString('ru-RU', { maximumFractionDigits: 1 })} из 5 · Оценок: ${equipment.ratingCount}`
    : 'Пока нет оценок';

  return (
    <div className={styles.rating}>
      <p>{summary}</p>
      {editable && equipment.canRate && (
        <form className={styles.ratingControls} onSubmit={submit}>
          <label>
            Ваша оценка
            <select value={score} disabled={pending} onChange={event => setScore(event.target.value)} required>
              <option value="" disabled>Выберите оценку</option>
              {[1, 2, 3, 4, 5].map(value => <option key={value} value={value}>{value} из 5</option>)}
            </select>
          </label>
          <button type="submit" disabled={pending || score === ''}>
            {pending ? 'Сохраняем…' : 'Сохранить оценку'}
          </button>
        </form>
      )}
      {loadError && (
        <div className={styles.ratingControls}>
          <p role="alert">{loadError}</p>
          <button type="button" onClick={() => { setLoadError(''); setAttempt(previous => previous + 1); }}>
            Повторить
          </button>
        </div>
      )}
      {error && <p role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
    </div>
  );
}
