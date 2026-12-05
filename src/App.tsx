import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useEffect } from 'react';

import { StoreProvider } from './lib/store';
import { ToastHost } from './components/ui';
import { Boot } from './components/Boot';
import { CustomerLayout, ArtisanLayout } from './components/Layout';

import Landing from './pages/Landing';
import LanguageSelect from './pages/LanguageSelect';

import Dashboard from './pages/artisan/Dashboard';
import VoiceStudio from './pages/artisan/VoiceStudio';
import Catalogue from './pages/artisan/Catalogue';
import Published from './pages/artisan/Published';
import Products from './pages/artisan/Products';
import Schemes from './pages/artisan/Schemes';
import Markets from './pages/artisan/Markets';
import ArtisanOrders from './pages/artisan/Orders';

import Marketplace from './pages/customer/Marketplace';
import ProductDetail from './pages/customer/ProductDetail';
import Enquiry from './pages/customer/Enquiry';
import MyOrders from './pages/customer/MyOrders';
import OrderTracking from './pages/customer/OrderTracking';
import RatingPage from './pages/customer/Rating';
import Wishlist from './pages/customer/Wishlist';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior }); }, [pathname]);
  return null;
}

export default function App() {
  return (
    <BrowserRouter>
      <StoreProvider>
        <ToastHost>
          <Boot>
          <ScrollToTop />
          <Routes>
            {/* Standalone */}
            <Route path="/language" element={<LanguageSelect />} />

            {/* Public / customer site */}
            <Route element={<CustomerLayout />}>
              <Route path="/" element={<Landing />} />
              <Route path="/marketplace" element={<Marketplace />} />
              <Route path="/product/:id" element={<ProductDetail />} />
              <Route path="/product/:id/enquiry" element={<Enquiry />} />
              <Route path="/orders" element={<MyOrders />} />
              <Route path="/orders/:id" element={<OrderTracking />} />
              <Route path="/orders/:id/rate" element={<RatingPage />} />
              <Route path="/wishlist" element={<Wishlist />} />
            </Route>

            {/* Artisan console */}
            <Route path="/artisan" element={<ArtisanLayout />}>
              <Route index element={<Dashboard />} />
              <Route path="voice" element={<VoiceStudio />} />
              <Route path="catalogue" element={<Catalogue />} />
              <Route path="published" element={<Published />} />
              <Route path="products" element={<Products />} />
              <Route path="schemes" element={<Schemes />} />
              <Route path="markets" element={<Markets />} />
              <Route path="orders" element={<ArtisanOrders />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          </Boot>
        </ToastHost>
      </StoreProvider>
    </BrowserRouter>
  );
}
