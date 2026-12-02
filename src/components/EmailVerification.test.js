import { StrictMode } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import api from '../api';
import { VerifyEmail } from './EmailVerification';

jest.mock('../api', () => ({
  __esModule: true,
  default: { post: jest.fn() },
  apiError: (_error, fallback) => fallback,
}));

test.each([
  '/verify-email#token=email-token',
  '/verify-email?token=email-token',
])('confirms the email token from %s with one POST', async (url) => {
  api.post.mockClear();
  api.post.mockResolvedValue({ status: 204 });
  render(
    <StrictMode>
      <MemoryRouter initialEntries={[url]}>
        <VerifyEmail />
      </MemoryRouter>
    </StrictMode>
  );

  expect(api.post).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText('Пароль для входа'), { target: { value: 'StrongPass1!' } });
  fireEvent.change(screen.getByLabelText('Повторите пароль'), { target: { value: 'OtherPass1!' } });
  fireEvent.click(screen.getByRole('button', { name: /подтвердить почту/i }));
  expect(screen.getByRole('alert')).toHaveTextContent('Пароли не совпадают');
  expect(api.post).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText('Повторите пароль'), { target: { value: 'StrongPass1!' } });
  fireEvent.click(screen.getByRole('button', { name: /подтвердить почту/i }));
  expect(await screen.findByText(/адрес подтверждён/i)).toBeInTheDocument();
  expect(api.post).toHaveBeenCalledTimes(1);
  expect(api.post).toHaveBeenCalledWith('/api/auth/verify-email', {
    token: 'email-token', password: 'StrongPass1!'
  }, { skipAuth: true });
});
