import { configureStore, createListenerMiddleware } from '@reduxjs/toolkit';
import { api } from './api';
import { authReducer, signedIn, signedOut } from './auth/authSlice';

export function createStore(token: string | null = null) {
  const listeners = createListenerMiddleware();
  listeners.startListening({
    actionCreator: signedIn,
    effect: async ({ payload }) => {
      await window.bdg?.credentials.save(payload);
    },
  });
  listeners.startListening({
    actionCreator: signedOut,
    effect: async (_, { dispatch }) => {
      // Cached data belongs to the user who just left.
      dispatch(api.util.resetApiState());
      await window.bdg?.credentials.clear();
    },
  });

  return configureStore({
    reducer: { [api.reducerPath]: api.reducer, auth: authReducer },
    middleware: (getDefault) =>
      getDefault().prepend(listeners.middleware).concat(api.middleware),
    preloadedState: { auth: { token } },
  });
}

type Store = ReturnType<typeof createStore>;
export type RootState = ReturnType<Store['getState']>;
export type AppDispatch = Store['dispatch'];
