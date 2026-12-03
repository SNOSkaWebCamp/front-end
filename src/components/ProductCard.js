import { useState } from 'react';
import { Link } from 'react-router-dom';
import styles from './CSS/ProductCard.module.css';
import EquipmentRating from './EquipmentRating';
import { CATEGORY_LABELS, ImagePlaceholder } from './productUtils';

const priceFormat = new Intl.NumberFormat('ru-RU');

export default function ProductCard({ product }) {
  const { id, title = product.name, category, pricePerDay, imageUrl } = product;
  const [failedUrl, setFailedUrl] = useState(null);

  return (
    <article className={styles.card}>
      <div className={styles.imageWrapper}>
        {imageUrl && failedUrl !== imageUrl
          ? <img src={imageUrl} alt={title} className={styles.image} loading="lazy" onError={() => setFailedUrl(imageUrl)} />
          : <ImagePlaceholder />}
      </div>
      <div className={styles.content}>
        <h2 className={styles.title} title={title}>{title}</h2>
        <span className={styles.category}>{CATEGORY_LABELS[category] || category}</span>
        <EquipmentRating equipment={product} />
        <div className={styles.bottomBlock}>
          <div className={styles.priceRow}>
            <span className={styles.price}>{priceFormat.format(pricePerDay)} ₽</span>
            <span className={styles.perDay}>/ сутки</span>
          </div>
          <Link to={`/equipment/${id}`} className={styles.button} aria-label={`Подробнее: ${title}`}>
            Подробнее
          </Link>
        </div>
      </div>
    </article>
  );
}
