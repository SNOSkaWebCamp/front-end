import { useState, useMemo } from 'react';
import ProductCard from './ProductCard'; // Используем карточку из прошлого шага
import UppearBar from './UppearBar';
import styles from './CSS/CatalogPage.module.css';

// Временные данные (моки), пока нет бэкенда
const MOCK_DATA = [
  { id: 1, name: 'Светодиодный прожектор', category: 'LIGHTING', pricePerDay: 850, imageUrl: 'https://images.unsplash.com/photo-1598899134739-24c46f58b8c0?auto=format&fit=crop&q=80&w=400' },
  { id: 2, name: 'Портативная колонка', category: 'SOUND', pricePerDay: 1200, imageUrl: 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&q=80&w=400' },
  { id: 3, name: 'Проектор Epson EB-FH06', category: 'PHOTO_VIDEO', pricePerDay: 1500, imageUrl: 'https://images.unsplash.com/photo-1535016120720-40c746765275?auto=format&fit=crop&q=80&w=400' },
  { id: 4, name: 'Дым-машина', category: 'SPECIAL_EFFECTS', pricePerDay: 1000, imageUrl: null }, // null вызовет заглушку
];

// Словарь категорий для выпадающего списка
const CATEGORIES = [
  { code: 'ALL', label: 'Все категории' },
  { code: 'LIGHTING', label: 'Световое оборудование' },
  { code: 'SOUND', label: 'Звуковое оборудование' },
  { code: 'PHOTO_VIDEO', label: 'Фото- и видеотехника' },
  { code: 'SPECIAL_EFFECTS', label: 'Оборудование для спецэффектов' },
  { code: 'POWER', label: 'Электропитание' },
  { code: 'STAGE_PROJECTION', label: 'Сценическое и проекционное оборудование' },
  { code: 'EVENT_FURNITURE', label: 'Мебель и оборудование для мероприятий' },
  { code: 'OTHER', label: 'Другое' },
];

const CatalogPage = () => {
  // Состояния для фильтров
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [priceFrom, setPriceFrom] = useState('');
  const [priceTo, setPriceTo] = useState('');

  // Фильтрация моковых данных
  const filteredEquipment = useMemo(() => {
    return MOCK_DATA.filter((item) => {
      const matchCategory = selectedCategory === 'ALL' || item.category === selectedCategory;
      const matchSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchPriceFrom = priceFrom === '' || item.pricePerDay >= Number(priceFrom);
      const matchPriceTo = priceTo === '' || item.pricePerDay <= Number(priceTo);

      return matchCategory && matchSearch && matchPriceFrom && matchPriceTo;
    });
  }, [searchQuery, selectedCategory, priceFrom, priceTo]);

  // Функция сброса фильтров
  const handleReset = () => {
    setSearchQuery('');
    setSelectedCategory('ALL');
    setPriceFrom('');
    setPriceTo('');
  };

  return (
    <>
    <UppearBar/>
    <div className={styles.pageWrapper}>
      <div className={styles.container}>
        
        <h1 className={styles.title}>Каталог оборудования</h1>

        {/* Панель поиска и фильтров */}
        <div className={styles.filtersBox}>
          {/* Строка поиска */}
          <div className={styles.searchRow}>
            <svg className={styles.searchIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
            <input
              type="text"
              className={styles.searchInput}
              placeholder="Поиск по названию оборудования"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          {/* Выпадающие списки и инпуты */}
          <div className={styles.filterRow}>
            <div className={styles.filterGroup}>
              <label>Категория</label>
              <select 
                className={styles.inputField} 
                value={selectedCategory} 
                onChange={(e) => setSelectedCategory(e.target.value)}
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat.code} value={cat.code}>{cat.label}</option>
                ))}
              </select>
            </div>

            <div className={styles.filterGroup}>
              <label>Цена за сутки, ₽</label>
              <div className={styles.priceInputs}>
                <input 
                  type="number" 
                  className={styles.inputField} 
                  placeholder="От" 
                  value={priceFrom}
                  onChange={(e) => setPriceFrom(e.target.value)}
                />
                <input 
                  type="number" 
                  className={styles.inputField} 
                  placeholder="До" 
                  value={priceTo}
                  onChange={(e) => setPriceTo(e.target.value)}
                />
              </div>
            </div>

            {/* Период аренды (календарь-заглушка, как просили) */}
            <div className={styles.filterGroup} style={{ flexGrow: 1 }}>
              <label>Период аренды</label>
              <div className={styles.dateInputWrapper}>
                <input type="text" className={styles.inputField} placeholder="Выберите даты" disabled />
                <svg className={styles.calendarIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                  <line x1="16" y1="2" x2="16" y2="6"></line>
                  <line x1="8" y1="2" x2="8" y2="6"></line>
                  <line x1="3" y1="10" x2="21" y2="10"></line>
                </svg>
              </div>
            </div>

            <button className={styles.resetButton} onClick={handleReset}>
              Сбросить
            </button>
          </div>
        </div>

        {/* Счетчик найденного */}
        <p className={styles.resultsCount}>
          Найдено {filteredEquipment.length} объявления
        </p>

        {/* Сетка карточек */}
        {filteredEquipment.length > 0 ? (
          <div className={styles.grid}>
            {filteredEquipment.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        ) : (
          <div className={styles.emptyState}>По вашему запросу ничего не найдено</div>
        )}

      </div>
    </div>
    </>
  );
};

export default CatalogPage;