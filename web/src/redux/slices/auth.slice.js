// will store data from this file
// excatly like reducer

import { createSlice } from '@reduxjs/toolkit';
import { authApi } from '../services/auth.service';

const authSlice = createSlice({
    name: 'authSlice',
    initialState: { count: 10, user: JSON.parse(localStorage.getItem("ecom-user")) },
    reducers: {
        inc: (state, { payload }) => {
            state.count++;
        }
    },
    extraReducers: builder =>
        builder
            .addMatcher(authApi.endpoints.adminLogin.matchFulfilled, (state, { payload }) => {
                state.user = payload.result; // from backend
                localStorage.setItem("ecom-user", JSON.stringify(payload.result))
            })
            .addMatcher(authApi.endpoints.adminLogout.matchFulfilled, (state, { payload }) => {
                state.user = null // from backend
                localStorage.removeItem("ecom-user")
            }),

})

export const { inc } = authSlice.actions;
export default authSlice.reducer;