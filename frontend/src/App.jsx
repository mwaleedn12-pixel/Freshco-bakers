import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import Header from './components/Header';
import Footer from './components/Footer';
import ToastContainer from './components/ToastContainer';
import AuthModal from './components/AuthModal';
import CartModal from './components/CartModal';
import WishlistModal from './components/WishlistModal';
import ProductDetailsModal from './components/ProductDetailsModal';
import OrderConfirmModal from './components/OrderConfirmModal';
import ReceiptModal from './components/ReceiptModal';
import ChangePasswordModal from './components/ChangePasswordModal';
import AccessDenied from './components/AccessDenied';

import CustomerHome from './views/CustomerHome';
import CatalogView from './views/CatalogView';
import CustomCakeView from './views/CustomCakeView';
import OrdersView from './views/OrdersView';
import AdminOverview from './views/AdminOverview';
import AdminProducts from './views/AdminProducts';
import AdminKanban from './views/AdminKanban';
import AdminCakeRequests from './views/AdminCakeRequests';
import AdminSettings from './views/AdminSettings';
import PosView from './views/PosView';

function MainShell() {
  const { currentRole, currentTab, isStaff } = useApp();

  const renderContent = () => {
    if (currentRole === 'admin') {
      if (!isStaff) return <AccessDenied viewName="Admin Dashboard" />;
      if (currentTab === 'products') return <AdminProducts />;
      if (currentTab === 'orders-kanban') return <AdminKanban />;
      if (currentTab === 'cake-requests') return <AdminCakeRequests />;
      if (currentTab === 'settings') return <AdminSettings />;
      return <AdminOverview />;
    }

    if (currentRole === 'pos') {
      if (!isStaff) return <AccessDenied viewName="POS Counter Terminal" />;
      return <PosView />;
    }

    // Customer Portal
    if (currentTab === 'catalog') return <CatalogView />;
    if (currentTab === 'cake') return <CustomCakeView />;
    if (currentTab === 'orders') return <OrdersView />;
    return <CustomerHome />;
  };

  const isPos = currentRole === 'pos';

  return (
    <div className={`flex flex-col ${isPos ? 'h-screen overflow-hidden' : 'min-h-screen'}`}>
      <Header />
      <main className={`flex-1 max-w-[1280px] w-full mx-auto px-6 ${isPos ? 'py-4 min-h-0 flex flex-col overflow-hidden' : 'py-8'}`}>
        {renderContent()}
      </main>
      {currentRole === 'customer' && <Footer />}
      <AuthModal />
      <CartModal />
      <WishlistModal />
      <ProductDetailsModal />
      <OrderConfirmModal />
      <ReceiptModal />
      <ChangePasswordModal />
      <ToastContainer />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <MainShell />
    </AppProvider>
  );
}
