import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ProductCard from './ProductCard'; // Переиспользуем карточку
import styles from './MyEquipmentPage.module.css';

const MyEquipmentPage = () => {
  const navigate = useNavigate();
  const [equipment, setEquipment] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchMyEquipment = async () => {
      setIsLoading(true);
      try {
        const token = localStorage.getItem('token');
        const response = await fetch('http://localhost:18080/api/equipment/my', {
          headers: {
            ...(token && { 'Authorization': `Bearer ${token}` })
          }
        });

        if (!response.ok) {
          if (response.status === 401) throw new Error('Необходимо авторизоваться');
          throw new Error('Не удалось загрузить данные');
        }

        const data = await response.json();
        setEquipment(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setIsLoading(false);
      }
    };

    fetchMyEquipment();
  }, []);

  if (isLoading) return <div className={styles.center}>Загрузка...</div>;
  if (error) return <div className={styles.center} style={{ color: 'red' }}>{error}</div>;

  return (
    <div className={styles.pageWrapper}>
      <div className={styles.container}>
        
        <div className={styles.header}>
          <h1 className={styles.title}>Моё оборудование</h1>
          <Link to="/add-equipment" className={styles.addButton}>
            + Добавить оборудование
          </Link>
        </div>

        {equipment.length === 0 ? (
          /* Пустое состояние */
          <div className={styles.emptyState}>
            <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect>
              <line x1="8" y1="21" x2="16" y2="21"></line>
              <line x1="12" y1="17" x2="12" y2="21"></line>
            </svg>
            <h2>У вас пока нет объявлений</h2>
            <p>Добавьте своё первое оборудование, чтобы начать сдавать его в аренду.</p>
            <button onClick={() => navigate('/add-equipment')} className={styles.submitButton}>
              Добавить оборудование
            </button>
          </div>
        ) : (
          /* Сетка карточек */
          <div className={styles.grid}>
            {equipment.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default MyEquipmentPage;