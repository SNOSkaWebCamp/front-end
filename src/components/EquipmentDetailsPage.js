import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import styles from './EquipmentDetailsPage.module.css';

const CATEGORY_LABELS = {
  LIGHTING: 'Световое оборудование',
  SOUND: 'Звуковое оборудование',
  PHOTO_VIDEO: 'Фото- и видеотехника',
  SPECIAL_EFFECTS: 'Оборудование для спецэффектов',
  POWER: 'Электропитание',
  STAGE_PROJECTION: 'Сценическое и проекционное оборудование',
  EVENT_FURNITURE: 'Мебель и оборудование для мероприятий',
  OTHER: 'Другое',
};

const EquipmentDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [equipment, setEquipment] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchEquipmentDetails = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const token = localStorage.getItem('token');
        const response = await fetch(`http://localhost:18080/api/equipment/${id}`, {
          headers: {
            ...(token && { 'Authorization': `Bearer ${token}` })
          }
        });

        if (!response.ok) {
          if (response.status === 404) throw new Error('Оборудование не найдено');
          throw new Error('Ошибка при загрузке данных');
        }

        const data = await response.json();
        setEquipment(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setIsLoading(false);
      }
    };

    fetchEquipmentDetails();
  }, [id]);

  const formatPrice = (price) => new Intl.NumberFormat('ru-RU').format(price);

  if (isLoading) return <div className={styles.centerMessage}>Загрузка...</div>;
  if (error) return <div className={styles.centerMessage} style={{ color: '#ef4444' }}>{error}</div>;
  if (!equipment) return null;

  // Проверка: является ли текущий пользователь владельцем
  // Предполагаем, что в localStorage хранится ID пользователя или объект user
  const currentUserId = JSON.parse(localStorage.getItem('userId') || 'null'); 
  // В зависимости от структуры ответа бэкенда, ID владельца может лежать в equipment.ownerId или equipment.owner.id
  const isOwner = currentUserId && (equipment.ownerId === currentUserId || equipment.owner?.id === currentUserId);

  return (
    <div className={styles.pageWrapper}>
      <div className={styles.container}>
        
        <button className={styles.backButton} onClick={() => navigate(-1)}>
          ← Назад
        </button>

        <div className={styles.contentLayout}>
          
          {/* Левая колонка: Большое фото */}
          <div className={styles.imageSection}>
            {equipment.imageUrl ? (
              <img 
                src={equipment.imageUrl} 
                alt={equipment.name} 
                className={styles.mainImage} 
              />
            ) : (
              <div className={styles.imagePlaceholder}>
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                  <circle cx="8.5" cy="8.5" r="1.5"></circle>
                  <polyline points="21 15 16 10 5 21"></polyline>
                </svg>
                <span>Фото недоступно</span>
              </div>
            )}
          </div>

          {/* Правая колонка: Данные */}
          <div className={styles.infoSection}>
            <div className={styles.categoryBadge}>
              {CATEGORY_LABELS[equipment.category] || equipment.category}
            </div>
            
            <h1 className={styles.title}>{equipment.name}</h1>
            
            <div className={styles.priceBlock}>
              <span className={styles.price}>{formatPrice(equipment.pricePerDay)}</span>
              <span className={styles.currency}>₽</span>
              <span className={styles.perDay}>/ сутки</span>
            </div>

            <div className={styles.divider}></div>

            <div className={styles.descriptionBlock}>
              <h3>Описание</h3>
              <p>{equipment.description || 'Описание не указано.'}</p>
            </div>

            {/* Карточка владельца */}
            <div className={styles.ownerBlock}>
              <h3>Владелец</h3>
              <div className={styles.ownerCard}>
                <div className={styles.ownerAvatar}>
                  {equipment.owner?.name?.charAt(0).toUpperCase() || '?'}
                </div>
                <div className={styles.ownerDetails}>
                  <span className={styles.ownerName}>{equipment.owner?.name || 'Пользователь'}</span>
                  {equipment.owner?.email && (
                    <span className={styles.ownerEmail}>{equipment.owner.email}</span>
                  )}
                </div>
              </div>
            </div>

            {/* Блок действия */}
            <div className={styles.actionBlock}>
              {isOwner ? (
                <button className={styles.editButton} onClick={() => navigate(`/equipment/${id}/edit`)}>
                  Редактировать объявление
                </button>
              ) : (
                <>
                  <button className={styles.bookButton}>
                    Забронировать
                  </button>
                  <p className={styles.hint}>Вы сможете выбрать даты на следующем шаге</p>
                </>
              )}
            </div>

          </div>
        </div>
      </div>
    </div>
  );
};

export default EquipmentDetailsPage;