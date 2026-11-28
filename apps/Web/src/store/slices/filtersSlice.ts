import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type {
  ChannelStatus,
  Platform,
  TaskPriority,
  TaskStatus,
} from '@channel-manager/shared';

interface TaskFilters {
  status?: TaskStatus;
  channelId?: string;
  due?: 'today' | 'week' | 'overdue';
  priority?: TaskPriority;
}

interface ChannelFilters {
  platform?: Platform;
  group?: string;
  status?: ChannelStatus;
  search?: string;
}

interface FiltersState {
  tasks: TaskFilters;
  channels: ChannelFilters;
}

const initialState: FiltersState = {
  tasks: {},
  channels: {},
};

export const filtersSlice = createSlice({
  name: 'filters',
  initialState,
  reducers: {
    setTaskFilters(state, action: PayloadAction<Partial<TaskFilters>>) {
      state.tasks = { ...state.tasks, ...action.payload };
    },
    clearTaskFilters(state) {
      state.tasks = {};
    },
    setChannelFilters(state, action: PayloadAction<Partial<ChannelFilters>>) {
      state.channels = { ...state.channels, ...action.payload };
    },
    clearChannelFilters(state) {
      state.channels = {};
    },
  },
});

export const {
  setTaskFilters,
  clearTaskFilters,
  setChannelFilters,
  clearChannelFilters,
} = filtersSlice.actions;
