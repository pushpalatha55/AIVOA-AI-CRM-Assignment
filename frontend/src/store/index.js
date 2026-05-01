import { configureStore, createSlice } from '@reduxjs/toolkit';

const formSlice = createSlice({
  name: 'form',
  initialState: { hcpName: '', topics: '' },
  reducers: {
    setField: (state, action) => { state[action.payload.field] = action.payload.value; },
  },
});

export const { setField } = formSlice.actions;
export const store = configureStore({ reducer: { form: formSlice.reducer } });