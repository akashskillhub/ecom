import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'
import config from '../../config'

export const publicApi = createApi({
  reducerPath: 'publicApi',
  baseQuery: fetchBaseQuery({
    baseUrl: `${config.API_URL}/public`,
    credentials: 'include',
  }),
  tagTypes: ['Home', 'Products', 'Product', 'Cart'],
  endpoints: (builder) => ({
    getHome: builder.query({
      query: (params = {}) => ({
        url: '/home',
        method: 'GET',
        params,
      }),
      providesTags: ['Home', 'Products'],
    }),

    getProducts: builder.query({
      query: (params = {}) => ({
        url: '/products',
        method: 'GET',
        params,
      }),
      providesTags: ['Products'],
    }),

    getProduct: builder.query({
      query: (slug) => ({
        url: `/products/${encodeURIComponent(slug)}`,
        method: 'GET',
      }),
      providesTags: (result, error, slug) => [
        { type: 'Product', id: slug },
        'Products',
      ],
    }),

    getCart: builder.query({
      query: () => ({
        url: '/cart',
        method: 'GET',
      }),
      providesTags: ['Cart'],
    }),

    addToCart: builder.mutation({
      query: (body) => ({
        url: '/cart',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Cart'],
    }),

    updateCartItem: builder.mutation({
      query: ({ itemId, qty }) => ({
        url: `/cart/${itemId}`,
        method: 'PATCH',
        body: { qty },
      }),
      invalidatesTags: ['Cart'],
    }),

    removeCartItem: builder.mutation({
      query: (itemId) => ({
        url: `/cart/${itemId}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Cart'],
    }),

    placeOrder: builder.mutation({
      query: ({ idempotencyKey, ...body }) => ({
        url: '/orders',
        method: 'POST',
        body,
        headers: {
          'Idempotency-Key': idempotencyKey,
        },
      }),
      invalidatesTags: ['Cart', 'Home', 'Products', 'Product'],
    }),
  }),
})

export const {
  useGetHomeQuery,
  useGetProductsQuery,
  useGetProductQuery,
  useGetCartQuery,
  useAddToCartMutation,
  useUpdateCartItemMutation,
  useRemoveCartItemMutation,
  usePlaceOrderMutation,
} = publicApi
