import { createSlice } from '@reduxjs/toolkit'

// Customer identity is intentionally memory-only on the web. It is restored
// from the server session on every page load; nothing is persisted locally.
const customerSlice = createSlice({
  name: 'customer',
  initialState: {
    customer: null,
    initialized: false,
  },
  reducers: {
    setCustomer(state, action) {
      state.customer = action.payload ?? null
      state.initialized = true
    },
    clearCustomer(state) {
      state.customer = null
      state.initialized = true
    },
    markCustomerInitialized(state) {
      state.initialized = true
    },
  },
})

export const { setCustomer, clearCustomer, markCustomerInitialized } =
  customerSlice.actions

export const selectCustomer = (state) => state.customer.customer
export const selectCustomerInitialized = (state) =>
  state.customer.initialized
export const selectIsCustomerAuthenticated = (state) =>
  Boolean(state.customer.customer)

export default customerSlice.reducer
