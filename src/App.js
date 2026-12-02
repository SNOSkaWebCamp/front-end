import logo from './logo.svg';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { PageOne, PageTwo } from './components/pages';
import Reg from './components/Reg';
import Auth from './components/Auth';
import MainPage from './components/MainPage';
import CatalogPage from './components/CatalogPage';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<CatalogPage />} />
        <Route path="reg" element={<Reg />} />
        <Route path="auth" element={<Auth />} />
      </Routes>  
    </BrowserRouter>
  );
}

export default App;
