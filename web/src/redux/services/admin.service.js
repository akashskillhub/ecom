import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import config from '../../config';

export const adminApi = createApi({
    reducerPath: 'adminApi',
    baseQuery: fetchBaseQuery({ baseUrl: `${config.API_URL}/admin` }),
    tagTypes: ['Product'],
    endpoints: (builder) => ({
        readProduct: builder.query({
            query: () => ({
                url: '/product',
                method: 'GET'
            }),
            providesTags: ['Product']
        }),

        createProduct: builder.mutation({
            query: (productData) => ({
                url: '/product',
                method: 'POST',
                body: productData
            }),
            invalidatesTags: ['Product']
        }),
        modifyProduct: builder.mutation({
            query: ({ id, formData }) => ({
                url: `/product/${id}`,
                method: 'PUT',
                body: formData
            }),
            invalidatesTags: ['Product']
        }),
        removeProduct: builder.mutation({
            query: (id) => ({
                url: `/product/${id}`,
                method: 'DELETE'
            }),
            invalidatesTags: ['Product']
        }),
    })
});

export const {
    useCreateProductMutation,
    useModifyProductMutation,
    useRemoveProductMutation,
    useReadProductQuery
} = adminApi;