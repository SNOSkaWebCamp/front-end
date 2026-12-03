import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import api, { apiError } from '../api';
import { useAuth } from '../auth/AuthContext';
import EquipmentRating from './EquipmentRating';
import BookingCalendar from './BookingCalendar';
import { overlapsBooking, rentalDays, todayDate } from './bookingDates';
import { CATEGORY_LABELS, ImagePlaceholder } from './productUtils';
import styles from './CSS/EquipmentDetailsPage.module.css';

const EMPTY_DATES = { startDate: '', endDate: '' };
const priceFormat = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', minimumFractionDigits: 0 });
const dateFormat = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium', timeZone: 'UTC' });

function EquipmentBooking({ equipment }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [unavailable, setUnavailable] = useState(null);
  const [availabilityError, setAvailabilityError] = useState('');
  const [availabilityVersion, setAvailabilityVersion] = useState(0);
  const [dates, setDates] = useState(EMPTY_DATES);
  const [bookingError, setBookingError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const pendingOrder = useRef(null);
  const ownEquipment = user?.id != null && user.id === equipment.owner?.id;
  const canBook = user?.role === 'RENTER' && !ownEquipment;
  const { startDate, endDate } = dates;
  const days = endDate ? rentalDays(startDate, endDate) : 0;
  const validPeriod = unavailable && startDate >= todayDate() && days > 0 &&
    !overlapsBooking(startDate, endDate, unavailable);

  useEffect(() => {
    const controller = new AbortController();
    api.get(`/api/equipment/${equipment.id}/availability`, { signal: controller.signal, skipAuth: true })
      .then(({ data }) => {
        if (!controller.signal.aborted) setUnavailable(data);
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setAvailabilityError(apiError(error, 'Не удалось загрузить доступные даты.'));
        }
      });
    return () => controller.abort();
  }, [equipment.id, availabilityVersion]);

  useEffect(() => () => pendingOrder.current?.abort(), []);

  function reloadAvailability() {
    setUnavailable(null);
    setAvailabilityError('');
    setAvailabilityVersion((version) => version + 1);
  }

  async function book() {
    if (loading || !canBook || !validPeriod || pendingOrder.current) return;

    const controller = new AbortController();
    pendingOrder.current = controller;
    setSubmitting(true);
    setBookingError('');
    try {
      await api.post('/api/orders', { equipmentId: equipment.id, startDate, endDate }, { signal: controller.signal });
      if (!controller.signal.aborted) {
        navigate('/my-orders', { state: { notice: 'Заявка отправлена' } });
      }
    } catch (error) {
      if (controller.signal.aborted) return;
      if (error.response?.status === 409) {
        setBookingError('Выбранные даты уже заняты. Выберите другой период.');
        setDates(EMPTY_DATES);
        reloadAvailability();
      } else {
        setBookingError(apiError(error, 'Не удалось отправить заявку. Попробуйте ещё раз.'));
      }
    } finally {
      pendingOrder.current = null;
      if (!controller.signal.aborted) setSubmitting(false);
    }
  }

  return (
    <div className={styles.actionBlock}>
      <BookingCalendar
        unavailable={unavailable ?? []}
        dates={dates}
        disabled={!unavailable || submitting}
        onChange={(nextDates) => {
          setDates(nextDates);
          setBookingError('');
        }}
      />
      {availabilityError ? (
        <p className={styles.error} role="alert">
          {availabilityError}{' '}
          <button type="button" className={styles.textButton} onClick={reloadAvailability}>Повторить</button>
        </p>
      ) : !unavailable && <p role="status">Загружаем доступные даты…</p>}
      {startDate && (
        <dl className={styles.bookingSummary}>
          <div><dt>Начало аренды</dt><dd>{dateFormat.format(new Date(startDate))}</dd></div>
          <div><dt>Возврат</dt><dd>{endDate ? dateFormat.format(new Date(endDate)) : 'Выберите дату'}</dd></div>
          {endDate && (
            <>
              <div><dt>Оплачиваемых дней</dt><dd>{days}</dd></div>
              <div><dt>Предварительная стоимость</dt><dd>{priceFormat.format(equipment.pricePerDay * days)}</dd></div>
            </>
          )}
        </dl>
      )}
      {bookingError && <p className={styles.error} role="alert">{bookingError}</p>}
      {!loading && canBook && (
        <button type="button" className={styles.bookButton} disabled={!validPeriod || submitting} onClick={book}>
          {submitting ? 'Отправляем заявку…' : 'Забронировать'}
        </button>
      )}
      {!loading && !user && (
        <Link className={styles.bookButton} to="/login" state={{ from: location }}>Войти для бронирования</Link>
      )}
      {!loading && user && !canBook && (
        <p className={styles.hint}>{ownEquipment ? 'Это ваше объявление.' : 'Бронирование доступно арендаторам.'}</p>
      )}
    </div>
  );
}

function EquipmentDetailsContent({ id }) {
  const { user, loading } = useAuth();
  const [equipment, setEquipment] = useState(null);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);
  const [imageFailed, setImageFailed] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState(0);
  const photos = equipment ? [equipment.imageUrl, ...(equipment.additionalPhotoUrls || [])].filter(Boolean) : [];

  useEffect(() => {
    const controller = new AbortController();
    api.get(`/api/equipment/${encodeURIComponent(id)}`, { signal: controller.signal, skipAuth: !user })
      .then(({ data }) => {
        if (!controller.signal.aborted) setEquipment(data);
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setError(error.response?.status === 404
            ? 'Оборудование не найдено.'
            : apiError(error, 'Не удалось загрузить оборудование.'));
        }
      });
    return () => controller.abort();
  }, [id, version, user]);

  return (
    <main className={styles.pageWrapper}>
      <div className={styles.container}>
        <Link className={styles.backButton} to="/">← В каталог</Link>
        {error ? (
          <div className={styles.centerMessage} role="alert">
            <p>{error}</p>
            <button type="button" className={styles.textButton} onClick={() => {
              setError('');
              setVersion((previousVersion) => previousVersion + 1);
            }}>Повторить</button>
          </div>
        ) : !equipment ? (
          <p className={styles.centerMessage} role="status">Загружаем оборудование…</p>
        ) : (
          <div className={styles.contentLayout}>
            <div className={styles.imageSection}>
              {photos[selectedPhoto] && !imageFailed ? (
                <img src={photos[selectedPhoto]} alt={equipment.title} className={styles.mainImage}
                  onError={() => setImageFailed(true)} />
              ) : <ImagePlaceholder />}
              {photos.length > 1 && <div role="group" aria-label="Фотографии оборудования" className={styles.thumbnails}>
                {photos.map((url, index) => <button key={url} type="button" aria-label={`Фотография ${index + 1}`} aria-pressed={selectedPhoto === index}
                  onClick={() => { setSelectedPhoto(index); setImageFailed(false); }}>
                  <img src={url} alt="" width="64" height="64" className={styles.thumbnail} />
                </button>)}
              </div>}
            </div>
            <div className={styles.infoSection}>
              <span className={styles.categoryBadge}>{CATEGORY_LABELS[equipment.category] || equipment.category}</span>
              <h1 className={styles.title}>{equipment.title}</h1>
              <EquipmentRating key={`${id}-${user?.id ?? 'guest'}`} equipment={equipment}
                editable={!loading && user?.role === 'RENTER'} onChange={setEquipment} />
              <div className={styles.priceBlock}>
                <span className={styles.price}>{priceFormat.format(equipment.pricePerDay)}</span>
                <span className={styles.perDay}>/ сутки</span>
              </div>
              <section className={styles.descriptionBlock}>
                <h2>Описание</h2>
                <p>{equipment.description || 'Описание не указано.'}</p>
              </section>
              <section className={styles.ownerBlock}>
                <h2>Владелец</h2>
                <div className={styles.ownerCard}>
                  <span className={styles.ownerAvatar} aria-hidden="true">
                    {equipment.owner?.name?.charAt(0).toUpperCase() || '?'}
                  </span>
                  <span className={styles.ownerName}>{equipment.owner?.name || 'Пользователь'}</span>
                </div>
              </section>
              <EquipmentBooking equipment={equipment} />
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

export default function EquipmentDetailsPage() {
  const { id } = useParams();
  return <EquipmentDetailsContent key={id} id={id} />;
}
