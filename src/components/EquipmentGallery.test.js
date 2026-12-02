import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import EquipmentDetailsPage from './EquipmentDetailsPage';
import api from '../api';

jest.mock('../api', () => ({ __esModule: true, default: { get: jest.fn() }, apiError: (_error, fallback) => fallback }));
jest.mock('../auth/AuthContext', () => ({ useAuth: () => ({ user: null, loading: false }) }));

test('selects additional equipment photos and recovers after a broken image', async () => {
  api.get.mockImplementation(url => Promise.resolve({ data: url.endsWith('/availability') ? [] : {
    id: '1', title: 'Проектор', imageUrl: '/main.png', additionalPhotoUrls: ['/detail.png'], pricePerDay: 100,
  } }));
  render(<MemoryRouter><EquipmentDetailsPage /></MemoryRouter>);
  const main = await screen.findByRole('img', { name: 'Проектор' });
  expect(main).toHaveAttribute('src', '/main.png');
  fireEvent.error(main);
  fireEvent.click(screen.getByRole('button', { name: 'Фотография 2' }));
  expect(screen.getByRole('img', { name: 'Проектор' })).toHaveAttribute('src', '/detail.png');
  expect(screen.getByRole('button', { name: 'Фотография 2' })).toHaveAttribute('aria-pressed', 'true');
});
