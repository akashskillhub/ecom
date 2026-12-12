import { configureStore } from '@reduxjs/toolkit';
import { authApi } from './services/auth.service';
import authSlice from "./slices/auth.slice"
import { adminApi } from './services/admin.service';
import { publicApi } from './services/public.service';
const reduxStore = configureStore({
    reducer: {
        [authApi.reducerPath]: authApi.reducer,
        [adminApi.reducerPath]: adminApi.reducer,
        [publicApi.reducerPath]: publicApi.reducer,
        auth: authSlice
    },
    middleware: (defaultMiddleware) =>
        defaultMiddleware().concat(
            authApi.middleware,
            adminApi.middleware,
            publicApi.middleware,
        ),
});

export default reduxStore;
