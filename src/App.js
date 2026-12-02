import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './auth/AuthContext';
import ProtectedRoute from './auth/ProtectedRoute';
import AddEquipmentPage from './components/AddEquipmentPage';
import Auth from './components/Auth';
import CatalogPage from './components/CatalogPage';
import { CheckEmail, VerifyEmail } from './components/EmailVerification';
import EquipmentDetailsPage from './components/EquipmentDetailsPage';
import MyEquipmentPage from './components/MyEquipmentPage';
import OrdersPage from './components/OrdersPage';
import Reg from './components/Reg';
import UppearBar from './components/UppearBar';

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <UppearBar />
        <Routes>
          <Route path="/" element={<CatalogPage />} />
          <Route path="/catalog" element={<Navigate to="/" replace />} />
          <Route path="/login" element={<Auth />} />
          <Route path="/auth" element={<Navigate to="/login" replace />} />
          <Route path="/register" element={<Reg />} />
          <Route path="/reg" element={<Navigate to="/register" replace />} />
          <Route path="/check-email" element={<CheckEmail />} />
          <Route path="/verify-email" element={<VerifyEmail />} />
          <Route path="/equipment/:id" element={<EquipmentDetailsPage />} />
          <Route element={<ProtectedRoute role="OWNER" />}>
            <Route path="/add-equipment" element={<AddEquipmentPage />} />
            <Route path="/my-equipment" element={<MyEquipmentPage />} />
            <Route path="/incoming-orders" element={<OrdersPage key="incoming" incoming />} />
          </Route>
          <Route element={<ProtectedRoute role="RENTER" />}>
            <Route path="/my-orders" element={<OrdersPage key="sent" />} />
          </Route>
          <Route path="*" element={
            <main className="page-shell">
              <h1>Страница не найдена</h1>
              <Link to="/">Вернуться в каталог</Link>
            </main>
          } />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
