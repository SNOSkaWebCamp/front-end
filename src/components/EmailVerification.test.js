import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from '../auth/AuthContext';
import api, { getAuthToken, setAuthToken } from '../api';
import { VerifyEmail } from './EmailVerification';

jest.mock('../api', () => ({
  __esModule: true,
  default: {
    post: jest.fn(),
    get: jest.fn(),
    interceptors: { response: { use: jest.fn(), eject: jest.fn() } },
  },
  getAuthToken: jest.fn(),
  setAuthToken: jest.fn(),
  apiError: (_error, fallback) => fallback,
}));

function Catalog() {
  const { user } = useAuth();
  return <h1>Каталог для {user?.name}</h1>;
}

test('confirms the emailed code and opens the catalog with an authenticated profile', async () => {
  getAuthToken.mockReturnValue(null);
  setAuthToken.mockImplementation(token => getAuthToken.mockReturnValue(token));
  api.post.mockResolvedValue({ data: { accessToken: 'confirmed-session' } });
  api.get.mockResolvedValue({ data: { name: 'Анна', role: 'owner' } });
  render(
    <MemoryRouter initialEntries={[{ pathname: '/check-email', state: { email: 'anna@example.com' } }]}>
      <AuthProvider>
        <Routes>
          <Route path="/check-email" element={<VerifyEmail />} />
          <Route path="/catalog" element={<Catalog />} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>
  );

  fireEvent.change(screen.getByLabelText('Код из письма'), { target: { value: '01234567' } });
  fireEvent.change(screen.getByLabelText('Пароль для входа'), { target: { value: 'StrongPass1!' } });
  fireEvent.change(screen.getByLabelText('Повторите пароль'), { target: { value: 'OtherPass1!' } });
  fireEvent.click(screen.getByRole('button', { name: /подтвердить почту/i }));
  expect(screen.getByRole('alert')).toHaveTextContent('Пароли не совпадают');
  expect(api.post).not.toHaveBeenCalled();

  fireEvent.change(screen.getByLabelText('Повторите пароль'), { target: { value: 'StrongPass1!' } });
  fireEvent.click(screen.getByRole('button', { name: /подтвердить почту/i }));
  expect(await screen.findByRole('heading', { name: 'Каталог для Анна' })).toBeVisible();
  expect(api.post).toHaveBeenCalledTimes(1);
  expect(api.post).toHaveBeenCalledWith('/api/auth/verify-email', {
    email: 'anna@example.com', code: '01234567', password: 'StrongPass1!',
  }, { skipAuth: true });
  expect(setAuthToken).toHaveBeenCalledWith('confirmed-session');
  expect(api.get).toHaveBeenCalledWith('/api/auth/me');
});
