import { useEffect, useState } from 'react';
import api, { apiError } from '../api';
import ProductCard from './ProductCard';
import { CATEGORY_LABELS } from './productUtils';
import styles from './CSS/CatalogPage.module.css';

const EMPTY_FILTERS = { search: '', category: '', minPrice: '', maxPrice: '', startDate: '', endDate: '', sort: 'newest' };

function validateFilters({ minPrice, maxPrice, startDate, endDate }) {
  if (Number(minPrice) < 0 || Number(maxPrice) < 0 || (minPrice && maxPrice && Number(minPrice) > Number(maxPrice))) {
    return 'Укажите корректный диапазон цены.';
  }
  if (Boolean(startDate) !== Boolean(endDate)) {
    return 'Выберите дату начала и дату возврата.';
  }
  if (startDate && startDate >= endDate) {
    return 'Дата возврата должна быть позже даты начала.';
  }
  return '';
}

export default function CatalogPage() {
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState(null);
  const filterError = validateFilters(filters);
  const hasFilters = Object.entries(filters).some(([name, value]) => name !== 'sort' && value.trim());
  const isPending = result?.filters !== filters || result?.attempt !== attempt;

  useEffect(() => {
    if (filterError) return undefined;

    const controller = new AbortController();
    const params = Object.fromEntries(
      Object.entries({ ...filters, search: filters.search.trim() }).filter(([, value]) => value !== '')
    );
    const timer = setTimeout(async () => {
      try {
        const { data } = await api.get('/api/equipment', { params, signal: controller.signal, skipAuth: true });
        if (!controller.signal.aborted) setResult({ filters, attempt, items: data });
      } catch (error) {
        if (!controller.signal.aborted) {
          setResult({ filters, attempt, error: apiError(error, 'Не удалось загрузить каталог.') });
        }
      }
    }, params.search ? 350 : 0);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [filters, attempt, filterError]);

  const updateFilter = ({ target: { name, value } }) => setFilters(previous => ({ ...previous, [name]: value }));
  const reset = () => setFilters(EMPTY_FILTERS);
  const priceInput = (name, label) => (
    <input type="number" min="0" step="0.01" name={name} aria-label={label}
      className={styles.inputField} placeholder={label} value={filters[name]} onChange={updateFilter} />
  );
  const dateInput = (name, label) => (
    <label className={styles.filterGroup}>
      {label}
      <input type="date" name={name} className={styles.inputField} value={filters[name]} onChange={updateFilter} />
    </label>
  );

  return (
    <main className={styles.pageWrapper}>
      <div className={styles.container}>
        <h1 className={styles.title}>Каталог оборудования</h1>
        <section className={styles.filtersBox} aria-label="Поиск и фильтры">
          <div className={styles.searchRow}>
            <svg aria-hidden="true" className={styles.searchIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.35-4.35" />
            </svg>
            <input type="search" name="search" aria-label="Поиск по названию оборудования" className={styles.searchInput}
              placeholder="Поиск по названию оборудования" value={filters.search} onChange={updateFilter} />
          </div>
          <button type="button" className={styles.toggleButton} aria-expanded={filtersOpen}
            aria-controls="catalog-filters" onClick={() => setFiltersOpen(!filtersOpen)}>
            Фильтры
          </button>
          <div id="catalog-filters" className={`${styles.filterRow} ${filtersOpen ? styles.filtersOpen : ''}`}>
            <label className={styles.filterGroup}>
              Категория
              <select name="category" className={styles.inputField} value={filters.category} onChange={updateFilter}>
                <option value="">Все категории</option>
                {Object.entries(CATEGORY_LABELS).map(([code, label]) => <option key={code} value={code}>{label}</option>)}
              </select>
            </label>
            <fieldset className={styles.filterGroup}>
              <legend>Цена за сутки, ₽</legend>
              <div className={styles.priceInputs}>
                {priceInput('minPrice', 'От')}
                {priceInput('maxPrice', 'До')}
              </div>
            </fieldset>
            {dateInput('startDate', 'Начало аренды')}
            {dateInput('endDate', 'Возврат')}
            <button type="button" className={styles.resetButton} onClick={reset}>Сбросить</button>
          </div>
        </section>

        <label className={`${styles.filterGroup} ${styles.sortGroup}`}>
          Сортировка
          <select name="sort" className={styles.inputField} value={filters.sort} onChange={updateFilter}>
            <option value="newest">Сначала новые</option>
            <option value="oldest">Сначала старые</option>
            <option value="price_asc">Сначала дешевле</option>
            <option value="price_desc">Сначала дороже</option>
          </select>
        </label>
        {filterError ? <p className={styles.error} role="alert">{filterError}</p> : isPending ? (
          <>
            <p className={styles.resultsCount} role="status">{hasFilters ? 'Поиск оборудования…' : 'Загрузка каталога…'}</p>
            <div className={styles.grid} aria-hidden="true">
              {Array.from({ length: 4 }, (_, index) => <div key={index} className={styles.skeleton}><span /><span /><span /></div>)}
            </div>
          </>
        ) : result.error ? (
          <div className={styles.emptyState}>
            <p role="alert">{result.error}</p>
            <button type="button" className={styles.resetButton} onClick={() => setAttempt(attempt + 1)}>Повторить</button>
          </div>
        ) : result.items.length ? (
          <div className={styles.grid}>
            {result.items.map(item => <ProductCard key={item.id} product={item} />)}
          </div>
        ) : (
          <div className={styles.emptyState} role="status">
            <h2>{hasFilters ? 'Ничего не найдено' : 'В каталоге пока нет объявлений'}</h2>
            {hasFilters && <button type="button" className={styles.resetButton} onClick={reset}>Сбросить фильтры</button>}
          </div>
        )}
      </div>
    </main>
  );
}
