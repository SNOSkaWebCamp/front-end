import React from 'react';
import { Link } from 'react-router-dom';
import styles from './CSS/ProductCard.module.css';
import { CATEGORY_LABELS, ImagePlaceholder } from './productUtils';

// Форматирование цены: 1000 -> 1 000
const formatPrice = (price) => {
  return new Intl.NumberFormat('ru-RU').format(price);
};

const ProductCard = ({ product }) => {
  // Деструктурируем данные (подставь реальные поля из своей БД/API)
  const { id, name, category, pricePerDay, imageUrl } = product;

  // Получаем красивое название категории по коду
  const categoryName = CATEGORY_LABELS[category] || category;

  return (
    <div className={styles.card}>
      {/* Изображение или заглушка */}
      <div className={styles.imageWrapper}>
        {imageUrl ? (
          <img src={imageUrl} alt={name} className={styles.image} loading="lazy" />
        ) : (
          <ImagePlaceholder />
        )}
      </div>

      {/* Контент */}
      <div className={styles.content}>
        <span className={styles.category}>{categoryName}</span>
        
        <h3 className={styles.title} title={name}>
          {name}
        </h3>

        {/* Цена и кнопка прижаты к низу */}
        <div className={styles.bottomBlock}>
          <div className={styles.priceRow}>
            <span className={styles.price}>{formatPrice(pricePerDay)}</span>
            <span className={styles.currency}>₽</span>
            <span className={styles.perDay}>/ сутки</span>
          </div>

          {/* Кнопка сделана как Link для перехода к детальной странице */}
          <Link to={`/product/${id}`} className={styles.button}>
            Подробнее
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ProductCard;