import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'
import config from '../../config'
import {
  clearCustomer,
  markCustomerInitialized,
  setCustomer,
} from '../slices/customer.slice'
import {
  clearCustomerCsrfToken,
  getCustomerCsrfToken,
  setCustomerCsrfToken,
} from './customer-session'

const rawBaseQuery = fetchBaseQuery({
  baseUrl: config.API_URL,
  credentials: 'include',
  prepareHeaders: (headers) => {
    const csrfToken = getCustomerCsrfToken()

    if (csrfToken) {
      headers.set('X-CSRF-Token', csrfToken)
    }

    return headers
  },
})

const baseQuery = async (args, api, extraOptions) => {
  const result = await rawBaseQuery(args, api, extraOptions)
  const nextCsrfToken = result.data?.result?.csrfToken

  if (nextCsrfToken) {
    setCustomerCsrfToken(nextCsrfToken)
  }

  if (result.error?.status === 401) {
    clearCustomerCsrfToken()
    api.dispatch(clearCustomer())
  }

  return result
}

export const customerApi = createApi({
  reducerPath: 'customerApi',
  baseQuery,
  tagTypes: [
    'CustomerProfile',
    'CustomerDashboard',
    'CustomerOrders',
    'CustomerOrder',
  ],
  endpoints: (builder) => ({
    sendOtp: builder.mutation({
      query: (body) => ({
        url: '/auth/customer/send-otp',
        method: 'POST',
        body,
      }),
    }),

    resendOtp: builder.mutation({
      query: (body) => ({
        url: '/auth/customer/resend-otp',
        method: 'POST',
        body,
      }),
    }),

    verifyOtp: builder.mutation({
      query: (body) => ({
        url: '/auth/customer/verify-otp',
        method: 'POST',
        body,
      }),
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled

          if (data?.result?.customer) {
            dispatch(setCustomer(data.result.customer))
          }
        } catch {
          // The login form renders the error; state stays signed out.
        }
      },
    }),

    getSession: builder.query({
      query: () => ({
        url: '/auth/customer/session',
        method: 'GET',
      }),
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled

          if (data?.result?.customer) {
            dispatch(setCustomer(data.result.customer))
          }
        } catch {
          dispatch(markCustomerInitialized())
        }
      },
    }),

    logout: builder.mutation({
      query: () => ({
        url: '/auth/customer/logout',
        method: 'POST',
        body: {},
      }),
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled
        } catch {
          // Logout is idempotent and always clears local state.
        } finally {
          clearCustomerCsrfToken()
          dispatch(clearCustomer())
        }
      },
    }),

    getProfile: builder.query({
      query: () => ({
        url: '/customer/profile',
        method: 'GET',
      }),
      providesTags: ['CustomerProfile'],
    }),

    updateProfile: builder.mutation({
      query: (body) => ({
        url: '/customer/profile',
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['CustomerProfile', 'CustomerDashboard'],
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled

          if (data?.result?.customer) {
            dispatch(setCustomer(data.result.customer))
          }
        } catch {
          // Field errors are handled by the profile form.
        }
      },
    }),

    resendEmailChange: builder.mutation({
      query: () => ({
        url: '/customer/profile/email/resend',
        method: 'POST',
        body: {},
      }),
    }),

    verifyEmailChange: builder.mutation({
      query: (body) => ({
        url: '/customer/profile/email/verify',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['CustomerProfile', 'CustomerDashboard'],
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled

          if (data?.result?.customer) {
            dispatch(setCustomer(data.result.customer))
          }
        } catch {
          // Field errors are handled by the profile form.
        }
      },
    }),

    getDashboard: builder.query({
      query: () => ({
        url: '/customer/dashboard',
        method: 'GET',
      }),
      providesTags: ['CustomerDashboard', 'CustomerOrders'],
    }),

    getOrders: builder.query({
      query: (params = {}) => ({
        url: '/customer/orders',
        method: 'GET',
        params,
      }),
      providesTags: ['CustomerOrders'],
    }),

    getOrder: builder.query({
      query: (id) => ({
        url: `/customer/orders/${encodeURIComponent(id)}`,
        method: 'GET',
      }),
      providesTags: (result, error, id) => [
        { type: 'CustomerOrder', id: String(id) },
        'CustomerOrders',
      ],
    }),
  }),
})

export const {
  useSendOtpMutation,
  useResendOtpMutation,
  useVerifyOtpMutation,
  useGetSessionQuery,
  useLogoutMutation,
  useGetProfileQuery,
  useUpdateProfileMutation,
  useResendEmailChangeMutation,
  useVerifyEmailChangeMutation,
  useGetDashboardQuery,
  useGetOrdersQuery,
  useGetOrderQuery,
} = customerApi
