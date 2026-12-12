import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

const KEY = 'bdg-recent-projects';
const MAX_RECENT = 5;

/** Most recently opened first; the first one is the active project. */
export interface ActiveProjectState {
  recent: string[];
}

export function loadRecentProjects(): ActiveProjectState {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    if (Array.isArray(saved)) return { recent: saved.filter((id) => typeof id === 'string') };
  } catch {
    // Unreadable preference: start over.
  }
  return { recent: [] };
}

export const saveRecentProjects = ({ recent }: ActiveProjectState) =>
  localStorage.setItem(KEY, JSON.stringify(recent));

const slice = createSlice({
  name: 'activeProject',
  initialState: { recent: [] } as ActiveProjectState,
  reducers: {
    projectOpened: (state, { payload }: PayloadAction<string>) => {
      state.recent = [payload, ...state.recent.filter((id) => id !== payload)].slice(0, MAX_RECENT);
    },
  },
});

export const { projectOpened } = slice.actions;
export const activeProjectReducer = slice.reducer;
