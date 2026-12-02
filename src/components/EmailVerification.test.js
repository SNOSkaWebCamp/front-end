import { StrictMode } from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import api from '../api';
import { VerifyEmail } from './EmailVerification';

jest.mock('../api', () => ({
  __esModule: true,
  default: { get: jest.fn() },
}));

test('confirms a one-use email token with a single request under StrictMode', async () => {
  api.get.mockResolvedValue({ status: 204 });
  render(
    <StrictMode>
      <MemoryRouter initialEntries={['/verify-email?token=email-token']}>
        <VerifyEmail />
      </MemoryRouter>
    </StrictMode>
  );

  expect(await screen.findByText(/адрес подтверждён/i)).toBeInTheDocument();
  expect(api.get).toHaveBeenCalledTimes(1);
  expect(api.get).toHaveBeenCalledWith('/api/auth/verify-email', {
    params: { token: 'email-token' },
    skipAuth: true,
  });
});
