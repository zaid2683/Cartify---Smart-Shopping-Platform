import { action, createStore, thunk } from 'easy-peasy';
import { authAPI, cartAPI } from '../services/api';

const store = createStore({
  user: null,
  isAuthenticated: !!localStorage.getItem('access_token'),
  cart: { items: [], subtotal: 0, item_count: 0 },
  wishlist: [],
  loading: false,
  error: null,

  setUser: action((state, payload) => {
    state.user = payload;
    state.isAuthenticated = !!payload;
  }),

  setCart: action((state, payload) => {
    state.cart = payload;
  }),

  setWishlist: action((state, payload) => {
    state.wishlist = payload;
  }),

  setLoading: action((state, payload) => {
    state.loading = payload;
  }),

  setError: action((state, payload) => {
    state.error = payload;
  }),

  login: thunk(async (actions, { email, password }) => {
    actions.setLoading(true);
    try {
      const { data } = await authAPI.login({ email, password });
      localStorage.setItem('access_token', data.access);
      localStorage.setItem('refresh_token', data.refresh);
      actions.setUser(data.user);
      actions.fetchCart();
      return data;
    } catch (err) {
      actions.setError(err.response?.data?.detail || 'Login failed');
      throw err;
    } finally {
      actions.setLoading(false);
    }
  }),

  register: thunk(async (actions, userData) => {
    actions.setLoading(true);
    try {
      const { data } = await authAPI.register(userData);
      localStorage.setItem('access_token', data.tokens.access);
      localStorage.setItem('refresh_token', data.tokens.refresh);
      actions.setUser(data.user);
      return data;
    } catch (err) {
      actions.setError(err.response?.data || 'Registration failed');
      throw err;
    } finally {
      actions.setLoading(false);
    }
  }),

  logout: action((state) => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    state.user = null;
    state.isAuthenticated = false;
    state.cart = { items: [], subtotal: 0, item_count: 0 };
    state.wishlist = [];
  }),

  fetchProfile: thunk(async (actions) => {
    if (!localStorage.getItem('access_token')) return;
    try {
      const { data } = await authAPI.profile();
      actions.setUser(data);
    } catch {
      actions.logout();
    }
  }),

  fetchCart: thunk(async (actions) => {
    if (!localStorage.getItem('access_token')) return;
    try {
      const { data } = await cartAPI.get();
      actions.setCart(data);
    } catch {
      /* cart may not exist yet */
    }
  }),

  addToCart: thunk(async (actions, { productId, quantity = 1 }) => {
    const { data } = await cartAPI.add(productId, quantity);
    actions.setCart(data);
  }),

  updateCartItem: thunk(async (actions, { id, quantity }) => {
    const { data } = await cartAPI.update(id, quantity);
    actions.setCart(data);
  }),

  removeFromCart: thunk(async (actions, id) => {
    const { data } = await cartAPI.remove(id);
    actions.setCart(data);
  }),
});

export default store;
