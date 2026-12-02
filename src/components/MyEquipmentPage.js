import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import api, { apiError } from '../api';
import ProductCard from './ProductCard';
import styles from './CSS/MyEquipmentPage.module.css';

export default function MyEquipmentPage() {
  const { state } = useLocation();
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    api.get('/api/equipment/my', { signal: controller.signal }).then(({ data }) => {
      if (!controller.signal.aborted) setResult({ attempt, items: data });
    }).catch(error => {
      if (!controller.signal.aborted) {
        setResult({ attempt, error: apiError(error, 'Не удалось загрузить ваше оборудование.') });
      }
    });
    return () => controller.abort();
  }, [attempt]);

  return (
    <main className={styles.pageWrapper}>
      <div className={styles.container}>
        <div className={styles.header}>
          <h1 className={styles.title}>Моё оборудование</h1>
          <Link to="/add-equipment" className={styles.addButton}>Добавить оборудование</Link>
        </div>

        {state?.equipmentUpdated && <p className={styles.success} role="status">Изменения сохранены.</p>}
        {state?.equipmentPublished && <p className={styles.success} role="status">Оборудование опубликовано.</p>}
        {result?.attempt !== attempt ? <p className={styles.center} role="status">Загрузка оборудования…</p> : result.error ? (
          <div className={styles.emptyState}>
            <p role="alert">{result.error}</p>
            <button type="button" className={styles.submitButton} onClick={() => setAttempt(attempt + 1)}>Повторить</button>
          </div>
        ) : result.items.length ? (
          <div className={styles.grid}>
            {result.items.map(item => <div key={item.id}><ProductCard product={item} /><Link to={`/add-equipment?edit=${item.id}`}>Редактировать</Link></div>)}
          </div>
        ) : (
          <div className={styles.emptyState}>
            <h2>У вас пока нет вещей</h2>
            <p>Добавьте оборудование, чтобы начать сдавать его в аренду.</p>
          </div>
        )}
      </div>
    </main>
  );
}
