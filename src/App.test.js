import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import App from './App';
import api, { getAuthToken, setAuthToken } from './api';
import { todayDate } from './components/bookingDates';

jest.mock('./api', () => ({
  __esModule: true,
  default: {
    get: jest.fn(), post: jest.fn(), patch: jest.fn(),
    interceptors: { response: { use: jest.fn(), eject: jest.fn() } },
  },
  getAuthToken: jest.fn(),
  setAuthToken: jest.fn(),
  apiError: (_error, fallback) => fallback,
}));

const pendingOrder = {
  id: 'order-1',
  equipment: { id: 'equipment-1', title: 'Проектор', imageUrl: '/uploads/equipment/photo.png' },
  counterparty: { id: 4, name: 'Виктор' },
  startDate: '2026-12-04',
  endDate: '2026-12-06',
  status: 'PENDING',
  totalPrice: 3000,
};

function openPage(path, role) {
  window.history.replaceState(null, '', path);
  getAuthToken.mockReturnValue(role ? 'token' : null);
  api.get.mockImplementation((url) => {
    if (url === '/api/auth/me') {
      return Promise.resolve({ data: { id: 2, name: 'Ирина', role } });
    }
    return Promise.resolve({ data: [] });
  });
  return render(<App />);
}

beforeEach(() => {
  jest.clearAllMocks();
});

test('opens the catalog and renders its empty state', async () => {
  openPage('/');
  expect(screen.getByRole('heading', { name: 'Каталог оборудования' })).toBeInTheDocument();
  expect(await screen.findByText('В каталоге пока нет объявлений')).toBeInTheDocument();
});

test('requests the selected catalog sort', async () => {
  openPage('/catalog');
  await screen.findByText('В каталоге пока нет объявлений');
  fireEvent.change(screen.getByRole('combobox', { name: 'Сортировка' }), { target: { value: 'price_desc' } });
  await waitFor(() => expect(api.get).toHaveBeenLastCalledWith('/api/equipment', expect.objectContaining({
    params: { sort: 'price_desc' },
  })));
});

test.each([
  ['Aa1!' + 'a'.repeat(69), 72],
  ['Аа1!' + 'а'.repeat(34), 37],
])('reports the registration password limit in characters', (password, maxCharacters) => {
  openPage('/register');
  fireEvent.change(screen.getByLabelText('Имя'), { target: { value: 'Анна' } });
  fireEvent.change(screen.getByLabelText('Электронная почта'), { target: { value: 'anna@example.com' } });
  fireEvent.change(screen.getByLabelText('Пароль', { exact: true }), { target: { value: password } });
  fireEvent.change(screen.getByLabelText('Повторите пароль'), { target: { value: password } });
  fireEvent.click(screen.getByRole('button', { name: 'Зарегистрироваться' }));

  expect(screen.getByRole('alert')).toHaveTextContent(`Допустимое количество символов — ${maxCharacters}.`);
  expect(api.post).not.toHaveBeenCalled();
});

test('redirects guests from owner pages to login', async () => {
  openPage('/add-equipment');
  await waitFor(() => expect(window.location.pathname).toBe('/login'));
  expect(api.get).not.toHaveBeenCalledWith('/api/equipment/my', expect.anything());
});

test('approves an incoming order and reloads the updated status', async () => {
  let order = pendingOrder;
  openPage('/incoming-orders', 'owner');
  api.get.mockImplementation((url) => Promise.resolve(url === '/api/auth/me'
    ? { data: { id: 2, name: 'Ирина', role: 'owner' } }
    : { data: [order] }));
  api.patch.mockImplementation((_url, { status }) => {
    order = { ...order, status };
    return Promise.resolve({ status: 204 });
  });

  expect(await screen.findByRole('link', { name: 'Проектор' })).toHaveAttribute('href', '/equipment/equipment-1');
  expect(screen.getByText('Арендатор: Виктор')).toBeInTheDocument();
  fireEvent.click(await screen.findByRole('button', { name: 'Одобрить' }));
  await waitFor(() => expect(api.patch).toHaveBeenCalledWith(
    '/api/orders/order-1/status', { status: 'AWAITING_DEPOSIT' }, expect.anything()
  ));
  expect(await screen.findByText('Ожидает залога')).toBeInTheDocument();
  await waitFor(() => expect(screen.getByRole('button', { name: 'Залог получен' })).toBeEnabled());
});

test('shows a server capability error in the renter dashboard', async () => {
  openPage('/my-orders', 'renter');
  api.get.mockImplementation((url) => url === '/api/auth/me'
    ? Promise.resolve({ data: { id: 4, name: 'Виктор', role: 'renter' } })
    : Promise.reject({ response: { status: 404 } }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Список заявок пока недоступен на сервере');
});

test('preserves the session and lets the user retry a failed profile request', async () => {
  window.history.replaceState(null, '', '/my-equipment');
  getAuthToken.mockReturnValue('token');
  api.get.mockRejectedValueOnce(new Error('Network error'))
    .mockResolvedValueOnce({ data: { id: 2, name: 'Ирина', role: 'owner' } })
    .mockResolvedValue({ data: [] });
  render(<App />);

  expect(await screen.findByRole('alert')).toHaveTextContent('Не удалось загрузить профиль');
  expect(setAuthToken).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Повторить' }));
  expect(await screen.findByText('У вас пока нет вещей')).toBeInTheDocument();
});

test('requires a reason and sends it when a renter opens a dispute', async () => {
  const descriptor = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'showModal');
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
    configurable: true,
    value() { this.open = true; },
  });
  try {
    let order = { ...pendingOrder, counterparty: { id: 2, name: 'Ирина' }, status: 'IN_RENT' };
    openPage('/my-orders', 'renter');
    api.get.mockImplementation((url) => Promise.resolve(url === '/api/auth/me'
      ? { data: { id: 4, name: 'Виктор', role: 'renter' } }
      : { data: [order] }));
    api.patch.mockImplementation((_url, { status, reason }) => {
      order = { ...order, status, reason };
      return Promise.resolve({ status: 204 });
    });

    expect(await screen.findByText('Владелец: Ирина')).toBeInTheDocument();
    fireEvent.click(await screen.findByRole('button', { name: 'Открыть спор' }));
    fireEvent.click(screen.getByRole('button', { name: 'Отправить' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Опишите причину спора');
    expect(api.patch).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText('Причина спора'), { target: { value: 'Комплект неполный' } });
    fireEvent.click(screen.getByRole('button', { name: 'Отправить' }));

    expect(await screen.findByText('Спор открыт')).toBeInTheDocument();
    expect(api.patch).toHaveBeenCalledWith(
      '/api/orders/order-1/status', { status: 'DISPUTED', reason: 'Комплект неполный' }, expect.anything()
    );
    expect(await screen.findByText('Причина спора: Комплект неполный')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Открыть спор' })).not.toBeInTheDocument();
  } finally {
    if (descriptor) Object.defineProperty(HTMLDialogElement.prototype, 'showModal', descriptor);
    else delete HTMLDialogElement.prototype.showModal;
  }
});

test('clears the token and opens login after logout', async () => {
  openPage('/my-equipment', 'owner');
  const logout = await screen.findByRole('button', { name: 'Выйти', hidden: true });
  fireEvent.click(logout);
  expect(setAuthToken).toHaveBeenCalledWith(null);
  await waitFor(() => expect(window.location.pathname).toBe('/login'));
});

test('sends search and category parameters to the equipment API', async () => {
  openPage('/');
  await screen.findByText('В каталоге пока нет объявлений');
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'Проектор' } });
  fireEvent.change(screen.getByRole('combobox', { name: 'Категория' }), { target: { value: 'PHOTO_VIDEO' } });
  expect(screen.getByRole('status')).toHaveTextContent('Поиск оборудования');
  await screen.findByText('Ничего не найдено');
  expect(api.get).toHaveBeenCalledTimes(2);
  expect(api.get).toHaveBeenLastCalledWith('/api/equipment', expect.objectContaining({
    params: { search: 'Проектор', category: 'PHOTO_VIDEO', sort: 'newest' }, skipAuth: true,
  }));
});

test('publishes equipment and opens the owner list after API success', async () => {
  openPage('/add-equipment', 'owner');
  api.post.mockResolvedValue({ status: 201 });
  fireEvent.click(await screen.findByRole('button', { name: 'Опубликовать' }));
  expect(screen.getByText('Введите название.')).toBeInTheDocument();
  expect(api.post).not.toHaveBeenCalled();

  fireEvent.change(screen.getByLabelText('Название'), { target: { value: 'Проектор' } });
  fireEvent.change(screen.getByLabelText('Описание'), { target: { value: 'С пультом' } });
  fireEvent.change(screen.getByLabelText('Цена за сутки, ₽'), { target: { value: '1000000000.01' } });
  fireEvent.change(screen.getByLabelText('Категория'), { target: { value: 'PHOTO_VIDEO' } });
  Object.defineProperties(URL, {
    createObjectURL: { configurable: true, value: jest.fn(() => 'blob:photo') },
    revokeObjectURL: { configurable: true, value: jest.fn() },
  });
  const image = new File(['image'], 'photo.png', { type: 'image/png' });
  fireEvent.change(screen.getByLabelText('Фотография'), { target: { files: [image] } });
  fireEvent.click(screen.getByRole('button', { name: 'Опубликовать' }));
  expect(screen.getByText('Цена за сутки не должна превышать 1 000 000 000 ₽.')).toBeInTheDocument();
  expect(api.post).not.toHaveBeenCalled();

  fireEvent.change(screen.getByLabelText('Цена за сутки, ₽'), { target: { value: '1000000000' } });
  fireEvent.click(screen.getByRole('button', { name: 'Опубликовать' }));
  expect(await screen.findByText('Оборудование опубликовано.')).toBeInTheDocument();
  expect(window.location.pathname).toBe('/my-equipment');
  const [path, body] = api.post.mock.calls[0];
  expect(path).toBe('/api/equipment');
  expect(body).toBeInstanceOf(FormData);
  expect(Object.fromEntries(body.entries())).toEqual({
    title: 'Проектор', description: 'С пультом', pricePerDay: '1000000000',
    category: 'PHOTO_VIDEO', image,
  });
  expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:photo');
});

test('refreshes available dates when the booking API reports a conflict', async () => {
  const start = new Date(todayDate());
  const end = new Date(start.valueOf() + 86400000);
  const format = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'long', timeZone: 'UTC' });
  const dateValue = (value) => value.toISOString().slice(0, 10);
  const onDate = (value) => screen.getByRole('button', { name: format.format(value) });
  const availability = jest.fn().mockResolvedValueOnce({ data: [] })
    .mockResolvedValue({ data: [{ startDate: dateValue(start), endDate: dateValue(end) }] });
  window.history.replaceState(null, '', '/equipment/equipment-1');
  getAuthToken.mockReturnValue('token');
  api.get.mockImplementation((url) => {
    if (url === '/api/auth/me') {
      return Promise.resolve({ data: { id: 4, name: 'Виктор', role: 'renter' } });
    }
    if (url.endsWith('/availability')) return availability();
    return Promise.resolve({ data: {
      id: 'equipment-1', title: 'Проектор', category: 'PHOTO_VIDEO',
      pricePerDay: 1500, owner: { id: 2, name: 'Ирина' },
    } });
  });
  api.post.mockRejectedValue({ response: { status: 409 } });
  render(<App />);

  await waitFor(() => expect(onDate(start)).toBeEnabled());
  fireEvent.click(onDate(start));
  if (start.getUTCMonth() !== end.getUTCMonth()) {
    fireEvent.click(screen.getByRole('button', { name: 'Следующий месяц' }));
  }
  fireEvent.click(onDate(end));
  fireEvent.click(await screen.findByRole('button', { name: 'Забронировать' }));

  expect(await screen.findByRole('alert')).toHaveTextContent('Выбранные даты уже заняты');
  expect(api.post).toHaveBeenCalledWith('/api/orders', {
    equipmentId: 'equipment-1', startDate: dateValue(start), endDate: dateValue(end),
  }, expect.anything());
  expect(availability).toHaveBeenCalledTimes(2);
  expect(window.location.pathname).toBe('/equipment/equipment-1');
});
