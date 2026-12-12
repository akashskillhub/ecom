import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import config from '../../config';
import { clearSession } from '../slices/auth.slice';

const rawBaseQuery = fetchBaseQuery({
    baseUrl: `${config.API_URL}/admin`,
    credentials: 'include'
});

// The API now enforces the admin JWT cookie on every /admin route. If the
// cookie has expired, clear the stale client session so AdminProtected can
// redirect back to the login page.
const baseQuery = async (args, api, extraOptions) => {
    const result = await rawBaseQuery(args, api, extraOptions);

    if (result.error?.status === 401) {
        localStorage.removeItem('ecom-user');
        api.dispatch(clearSession());
    }

    return result;
};

export const adminApi = createApi({
    reducerPath: 'adminApi',
    baseQuery,
    tagTypes: ['Product', 'User', 'Order'],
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
        readUsers: builder.query({
            query: (params) => ({
                url: '/users',
                method: 'GET',
                params
            }),
            providesTags: ['User']
        }),
        readUser: builder.query({
            query: (id) => ({
                url: `/users/${id}`,
                method: 'GET'
            }),
            providesTags: ['User']
        }),
        updateUserStatus: builder.mutation({
            query: ({ id, status }) => ({
                url: `/users/${id}/status`,
                method: 'PATCH',
                body: { status }
            }),
            invalidatesTags: ['User']
        }),
        readOrders: builder.query({
            query: (params) => ({
                url: '/orders',
                method: 'GET',
                params
            }),
            providesTags: ['Order']
        }),
        readOrder: builder.query({
            query: (id) => ({
                url: `/orders/${id}`,
                method: 'GET'
            }),
            providesTags: ['Order']
        }),
        updateOrderStatus: builder.mutation({
            query: ({ id, status }) => ({
                url: `/orders/${id}/status`,
                method: 'PATCH',
                body: { status }
            }),
            invalidatesTags: ['Order']
        }),
    })
});

export const {
    useCreateProductMutation,
    useModifyProductMutation,
    useRemoveProductMutation,
    useReadProductQuery,
    useReadUsersQuery,
    useReadUserQuery,
    useUpdateUserStatusMutation,
    useReadOrdersQuery,
    useReadOrderQuery,
    useUpdateOrderStatusMutation
} = adminApi;
