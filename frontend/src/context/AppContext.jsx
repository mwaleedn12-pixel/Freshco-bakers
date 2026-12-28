import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiFetch } from '../api/client';

const AppContext = createContext(null);

const CUSTOMER_TABS = ['home', 'catalog', 'cake', 'orders'];
const ADMIN_TABS = ['overview', 'products', 'orders-kanban', 'cake-requests', 'settings'];

function isPageReload() {
  try {
    const navEntry = performance.getEntriesByType?.('navigation')?.[0];
    return navEntry?.type === 'reload';
  } catch (_) {
    return false;
  }
}

export function AppProvider({ children }) {
  const [token, setToken] = useState(() => (isPageReload() ? sessionStorage.getItem('freshco_token') || null : null));
  const [currentUser, setCurrentUser] = useState(null);
  const [currentRole, setCurrentRole] = useState(() => (isPageReload() ? sessionStorage.getItem('freshco_role') || 'customer' : 'customer'));
  const [currentTab, setCurrentTab] = useState(() => (isPageReload() ? sessionStorage.getItem('freshco_tab') || 'home' : 'home'));
  const [theme, setTheme] = useState(() => localStorage.getItem('freshco_theme') || 'light');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('freshco_theme', theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  useEffect(() => {
    if (token) sessionStorage.setItem('freshco_token', token);
    else sessionStorage.removeItem('freshco_token');
  }, [token]);

  useEffect(() => {
    sessionStorage.setItem('freshco_role', currentRole);
    sessionStorage.setItem('freshco_tab', currentTab);
  }, [currentRole, currentTab]);

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [settings, setSettings] = useState({});
  const [isLoadingCatalog, setIsLoadingCatalog] = useState(true);

  const [cart, setCart] = useState([]);
  const [posCart, setPosCart] = useState([]);
  const [wishlistIds, setWishlistIds] = useState([]);
  const [wishlistItems, setWishlistItems] = useState([]);
  const [toasts, setToasts] = useState([]);

  // Modals
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [cartModalOpen, setCartModalOpen] = useState(false);
  const [wishlistModalOpen, setWishlistModalOpen] = useState(false);
  const [changePwModalOpen, setChangePwModalOpen] = useState(false);
  const [detailsProduct, setDetailsProduct] = useState(null);
  const [productFormModal, setProductFormModal] = useState({ open: false, product: null });
  const [orderConfirmData, setOrderConfirmData] = useState(null);
  const [receiptOrder, setReceiptOrder] = useState(null);

  const showToast = useCallback((message, type = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }, []);

  const logout = useCallback((notify = true) => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('freshco_active_role');
    localStorage.removeItem('freshco_active_tab');
    sessionStorage.removeItem('freshco_token');
    sessionStorage.setItem('freshco_role', 'customer');
    sessionStorage.setItem('freshco_tab', 'home');
    setToken(null);
    setCurrentUser(null);
    setWishlistIds([]);
    setWishlistItems([]);
    setCurrentRole('customer');
    setCurrentTab('home');
    window.location.hash = '#home';
    if (notify) showToast('Signed out successfully.', 'info');
  }, [showToast]);

  const request = useCallback(
    (path, options = {}) => apiFetch(path, options, token, () => logout(false)),
    [token, logout]
  );

  const loadCatalogData = useCallback(async () => {
    setIsLoadingCatalog(true);
    try {
      const [prodRes, catRes] = await Promise.all([
        apiFetch('/products?limit=100', { auth: false }),
        apiFetch('/categories', { auth: false }),
      ]);
      setProducts(prodRes?.items || []);
      setCategories(Array.isArray(catRes) ? catRes : []);
    } catch (e) {
      showToast(e.message, 'error');
    } finally {
      setIsLoadingCatalog(false);
    }
  }, [showToast]);

  const refreshWishlist = useCallback(async (tok = token) => {
    if (!tok) {
      setWishlistIds([]);
      setWishlistItems([]);
      return;
    }
    try {
      const items = await apiFetch('/wishlist', {}, tok);
      setWishlistItems(items || []);
      setWishlistIds((items || []).map((i) => i.product_id));
    } catch (_) {}
  }, [token]);

  const refreshSettings = useCallback(async () => {
    try {
      const s = await apiFetch('/settings', { auth: false });
      if (s) setSettings(s);
    } catch (_) {}
  }, []);

  // Init app — stay on current page on reload, but start fresh on guest home for new/duplicated tabs
  useEffect(() => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('freshco_active_role');
    localStorage.removeItem('freshco_active_tab');
    if (!isPageReload()) {
      sessionStorage.removeItem('freshco_token');
      sessionStorage.setItem('freshco_role', 'customer');
      sessionStorage.setItem('freshco_tab', 'home');
      setToken(null);
      setCurrentRole('customer');
      setCurrentTab('home');
      window.location.hash = '#home';
    }
    refreshSettings();
    loadCatalogData();
  }, [loadCatalogData, refreshSettings]);

  // Restore session from token
  useEffect(() => {
    if (!token) return;
    (async () => {
      try {
        const user = await apiFetch('/auth/me', {}, token, () => logout(false));
        setCurrentUser(user);
        if (user.role === 'admin' || user.role === 'owner') {
          setCurrentRole('admin');
          if (!ADMIN_TABS.includes(currentTab)) setCurrentTab('overview');
        } else if (user.role === 'cashier') {
          setCurrentRole('pos');
          setCurrentTab('pos');
        }
        refreshWishlist(token);
        const addrs = await apiFetch('/addresses', {}, token).catch(() => []);
        if (addrs?.[0]?.line1) {
          localStorage.setItem('freshco_saved_address', addrs[0].line1);
        }
      } catch (_) {}
    })();
  }, [token]); // eslint-disable-line react-hooks/exhaustive-deps

  const switchTab = useCallback((tab) => {
    setCurrentRole('customer');
    setCurrentTab(tab);
    window.location.hash = `#${tab}`;
    if (tab === 'home' || tab === 'catalog') {
      loadCatalogData();
    }
  }, [loadCatalogData]);

  const switchAdminTab = useCallback((tab) => {
    setCurrentRole('admin');
    setCurrentTab(tab);
    window.location.hash = `#${tab}`;
  }, []);

  const switchRole = useCallback((role) => {
    if (currentUser?.role === 'admin' && role !== 'admin') return;
    if (currentUser?.role === 'cashier' && role !== 'pos') return;
    setCurrentRole(role);
    const nextTab = role === 'admin' ? 'overview' : role === 'pos' ? 'pos' : 'home';
    setCurrentTab(nextTab);
    window.location.hash = `#${nextTab}`;
  }, [currentUser]);

  const addToCart = useCallback((product, qty = 1, customLabel = null) => {
    const unitPrice = Number(product.price);
    const displayName = customLabel ? `${product.name} (${customLabel})` : product.name;
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.product_id === product.id && i.name === displayName);
      if (idx !== -1) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], quantity: copy[idx].quantity + qty };
        return copy;
      }
      return [...prev, { product_id: product.id, name: displayName, price: unitPrice, quantity: qty }];
    });
    showToast(`Added ${product.name} to cart!`, 'success');
  }, [showToast]);

  const updateCartQty = useCallback((idx, delta) => {
    setCart((prev) => {
      const copy = [...prev];
      const nextQty = (copy[idx]?.quantity || 1) + delta;
      if (nextQty <= 0) copy.splice(idx, 1);
      else copy[idx] = { ...copy[idx], quantity: nextQty };
      return copy;
    });
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const toggleWishlist = useCallback(async (productId) => {
    if (!currentUser) {
      showToast('Please sign in to save favorites.', 'error');
      setAuthModalOpen(true);
      return;
    }
    try {
      if (wishlistIds.includes(productId)) {
        const match = wishlistItems.find((w) => w.product_id === productId);
        if (match) {
          const updated = await request(`/wishlist/items/${match.id}`, { method: 'DELETE' });
          setWishlistItems(updated || []);
          setWishlistIds((updated || []).map((i) => i.product_id));
        }
        showToast('Removed from wishlist', 'info');
      } else {
        const updated = await request('/wishlist/items', { method: 'POST', body: { product_id: productId } });
        setWishlistItems(updated || []);
        setWishlistIds((updated || []).map((i) => i.product_id));
        showToast('Added to wishlist ❤️', 'success');
      }
    } catch (e) {
      showToast(e.message, 'error');
    }
  }, [currentUser, wishlistIds, wishlistItems, request, showToast]);

  const isStaff = !!currentUser && ['cashier', 'manager', 'admin', 'owner'].includes(currentUser.role);
  const isAdminOrOwner = !!currentUser && ['admin', 'owner'].includes(currentUser.role);

  return (
    <AppContext.Provider
      value={{
        token,
        setToken,
        currentUser,
        setCurrentUser,
        currentRole,
        currentTab,
        switchTab,
        switchAdminTab,
        switchRole,
        isStaff,
        isAdminOrOwner,
        products,
        categories,
        settings,
        refreshSettings,
        isLoadingCatalog,
        loadCatalogData,
        cart,
        addToCart,
        updateCartQty,
        clearCart,
        posCart,
        setPosCart,
        wishlistIds,
        wishlistItems,
        toggleWishlist,
        refreshWishlist,
        toasts,
        showToast,
        request,
        logout,
        authModalOpen,
        setAuthModalOpen,
        cartModalOpen,
        setCartModalOpen,
        wishlistModalOpen,
        setWishlistModalOpen,
        changePwModalOpen,
        setChangePwModalOpen,
        detailsProduct,
        setDetailsProduct,
        productFormModal,
        setProductFormModal,
        orderConfirmData,
        setOrderConfirmData,
        receiptOrder,
        setReceiptOrder,
        theme,
        toggleTheme,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export const useApp = () => useContext(AppContext);
