import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import api, { apiError } from '../api';
import { useAuth } from '../auth/AuthContext';
import { ImagePlaceholder } from './productUtils';
import styles from './CSS/OrdersPage.module.css';

const labels = {
  PENDING: 'Заявка отправлена',
  AWAITING_DEPOSIT: 'Ожидает залога',
  IN_RENT: 'В аренде',
  COMPLETED: 'Завершена',
  DISPUTED: 'Спор',
  REJECTED: 'Отклонена',
  CANCELLED: 'Отменена',
};

const ownerActions = {
  PENDING: [['AWAITING_DEPOSIT', 'Одобрить'], ['REJECTED', 'Отклонить']],
  AWAITING_DEPOSIT: [['IN_RENT', 'Залог получен'], ['CANCELLED', 'Отменить одобрение']],
  IN_RENT: [['COMPLETED', 'Завершить аренду']],
};

const currency = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB' });
const date = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium', timeZone: 'UTC' });

function formatDate(value) {
  const timestamp = Date.parse(value);
  return Number.isNaN(timestamp) ? 'дата не указана' : date.format(timestamp);
}

function isUnavailable(error) {
  return [404, 405, 501].includes(error.response?.status);
}

async function loadOrders(signal) {
  const { data } = await api.get('/api/orders/my', { signal });
  if (!Array.isArray(data)) {
    throw new Error('Некорректный ответ списка заявок');
  }

  const equipmentIds = new Set(data
    .filter((order) => order.equipmentId && (!(order.equipment?.imageUrl || order.equipmentImageUrl)
      || !(order.equipment?.owner || order.owner || order.ownerName)))
    .map((order) => order.equipmentId));
  const equipmentPairs = await Promise.all([...equipmentIds].map(async (id) => {
    try {
      const { data: equipment } = await api.get(`/api/equipment/${encodeURIComponent(id)}`, { signal, skipAuth: true });
      return { id, equipment };
    } catch (error) {
      if (signal.aborted) throw error;
      return { id, equipment: null };
    }
  }));
  const equipmentById = new Map(equipmentPairs.map(({ id, equipment }) => [id, equipment]));

  return data.map((order) => {
    const equipment = equipmentById.get(order.equipmentId);
    return {
      ...order,
      equipmentTitle: order.equipmentTitle || order.equipment?.title || equipment?.title || 'Оборудование',
      equipmentImageUrl: order.equipmentImageUrl || order.equipment?.imageUrl || equipment?.imageUrl,
      ownerName: order.ownerName || order.owner?.name || order.equipment?.owner?.name || equipment?.owner?.name,
      renterName: order.renterName || order.renter?.name,
    };
  });
}

function OrderPhoto({ url }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className={styles.photo}>
      {url && !failed
        ? <img src={url} alt="" loading="lazy" onError={() => setFailed(true)} />
        : <ImagePlaceholder />}
    </div>
  );
}

function OrderCard({ order, incoming, busy, pending, error, onAction, onDispute }) {
  const actions = incoming ? (ownerActions[order.status] || []) : [];
  const partyName = incoming ? order.renterName : order.ownerName;
  const party = incoming ? 'Арендатор' : 'Владелец';
  return (
    <article className={styles.order}>
      <OrderPhoto url={order.equipmentImageUrl} key={order.equipmentImageUrl} />
      <div className={styles.orderInfo}>
        <h2>
          {order.equipmentId
            ? <Link to={`/equipment/${encodeURIComponent(order.equipmentId)}`}>{order.equipmentTitle}</Link>
            : order.equipmentTitle}
        </h2>
        <p>{party}: {partyName || 'имя не указано'}</p>
        <p>Период аренды: {formatDate(order.startDate)} — {formatDate(order.endDate)}</p>
        <p className={styles.price}>{currency.format(order.totalPrice)}</p>
        {order.status === 'AWAITING_DEPOSIT' && (
          <p>Аренда начнётся после того, как владелец подтвердит получение залога.</p>
        )}
        {error && <p className={styles.error} role="alert">{error}</p>}
      </div>
      <div className={styles.side}>
        <span className={`${styles.badge} ${styles[order.status] || ''}`}>
          {labels[order.status] || 'Неизвестный статус'}
        </span>
        <div className={styles.actions}>
          {actions.map(([status, title], index) => (
            <button type="button" key={status} className={index === 0 ? styles.primary : styles.secondary}
              disabled={busy} onClick={() => onAction(order.id, status)}>
              {pending === status ? 'Сохраняем…' : title}
            </button>
          ))}
          {!incoming && order.status === 'IN_RENT' && (
            <button type="button" className={styles.secondary} disabled={busy} onClick={() => onDispute(order.id)}>
              Открыть спор
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

function DisputeDialog({ onCancel, onSubmit, busy, error }) {
  const dialogRef = useRef(null);
  const [reason, setReason] = useState('');
  const [invalid, setInvalid] = useState(false);

  useEffect(() => {
    dialogRef.current.showModal();
  }, []);

  function submit(event) {
    event.preventDefault();
    if (!reason.trim()) {
      setInvalid(true);
      return;
    }
    onSubmit(reason.trim());
  }

  return (
    <dialog ref={dialogRef} className={styles.dialog} aria-labelledby="dispute-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onCancel();
      }}>
      <form onSubmit={submit} noValidate>
        <h2 id="dispute-title">Открыть спор</h2>
        <label htmlFor="dispute-reason">Причина спора</label>
        <textarea id="dispute-reason" value={reason} rows={4} disabled={busy} required
          aria-invalid={invalid} aria-describedby={invalid ? 'dispute-error' : undefined}
          onChange={(event) => {
            setReason(event.target.value);
            setInvalid(false);
          }} />
        {invalid && <p className={styles.error} id="dispute-error" role="alert">Опишите причину спора.</p>}
        {error && <p className={styles.error} role="alert">{error}</p>}
        <div className={styles.dialogActions}>
          <button type="button" className={styles.secondary} disabled={busy} onClick={onCancel}>Отмена</button>
          <button type="submit" className={styles.primary} disabled={busy}>{busy ? 'Отправляем…' : 'Отправить'}</button>
        </div>
      </form>
    </dialog>
  );
}

export default function OrdersPage({ incoming = false }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [notice, setNotice] = useState(location.state?.notice || '');
  const [result, setResult] = useState({ orders: [], error: '', loading: true });
  const [reload, setReload] = useState(0);
  const [pending, setPending] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [disputeId, setDisputeId] = useState(null);
  const mutation = useRef(null);

  useEffect(() => {
    if (location.state?.notice) {
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.pathname, location.state, navigate]);

  useEffect(() => {
    const controller = new AbortController();
    setResult((previous) => ({ ...previous, loading: true, error: '' }));
    loadOrders(controller.signal)
      .then((orders) => {
        if (!controller.signal.aborted) setResult({ orders, loading: false, error: '' });
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        const message = isUnavailable(error)
          ? 'Список заявок пока недоступен на сервере.'
          : apiError(error, 'Не удалось загрузить заявки.');
        setResult((previous) => ({ ...previous, loading: false, error: message }));
      });
    return () => controller.abort();
  }, [reload, user.id]);

  useEffect(() => () => mutation.current?.abort(), []);

  async function changeStatus(id, status, reason = '') {
    if (mutation.current) return;
    const controller = new AbortController();
    mutation.current = controller;
    setPending({ id, status });
    setActionError(null);
    try {
      const body = reason ? { status, reason } : { status };
      await api.patch(`/api/orders/${encodeURIComponent(id)}/status`, body, { signal: controller.signal });
      if (controller.signal.aborted) return;
      setResult((previous) => ({
        ...previous,
        loading: true,
        orders: previous.orders.map((order) => order.id === id ? { ...order, status } : order),
      }));
      if (reason) setDisputeId(null);
      setNotice(reason ? 'Спор открыт' : 'Статус заявки обновлён');
      setReload((value) => value + 1);
    } catch (error) {
      if (controller.signal.aborted) return;
      const message = isUnavailable(error)
        ? 'Изменение статуса пока недоступно на сервере.'
        : apiError(error, 'Не удалось изменить статус заявки.');
      setActionError({ id, message });
    } finally {
      mutation.current = null;
      if (!controller.signal.aborted) setPending(null);
    }
  }

  return (
    <main className={`page-shell ${styles.page}`} aria-busy={result.loading}>
      <h1>{incoming ? 'Входящие заявки' : 'Мои заказы'}</h1>
      {notice && <p className={styles.notice} role="status">{notice}</p>}
      {result.loading && <p role="status">Загружаем заявки…</p>}
      {result.error && (
        <div className={styles.state}>
          <p className={styles.error} role="alert">{result.error}</p>
          <button className={styles.primary} type="button" onClick={() => setReload((value) => value + 1)}>Повторить</button>
        </div>
      )}
      {!result.loading && !result.error && result.orders.length === 0 && (
        <div className={styles.state}>
          <h2>{incoming ? 'У вас пока нет входящих заявок' : 'У вас пока нет заказов'}</h2>
          <Link className={styles.primary} to={incoming ? '/my-equipment' : '/'}>
            {incoming ? 'Перейти к моим вещам' : 'Перейти в каталог'}
          </Link>
        </div>
      )}
      <div className={styles.orders}>
        {result.orders.map((order) => (
          <OrderCard key={order.id} order={order} incoming={incoming} busy={Boolean(pending) || result.loading}
            pending={pending?.id === order.id ? pending.status : null}
            error={actionError?.id === order.id && disputeId !== order.id ? actionError.message : null}
            onAction={changeStatus} onDispute={(id) => {
              setActionError(null);
              setDisputeId(id);
            }} />
        ))}
      </div>
      {disputeId && (
        <DisputeDialog busy={Boolean(pending)} error={actionError?.id === disputeId ? actionError.message : null}
          onCancel={() => {
            setActionError(null);
            setDisputeId(null);
          }}
          onSubmit={(reason) => changeStatus(disputeId, 'DISPUTED', reason)} />
      )}
    </main>
  );
}
