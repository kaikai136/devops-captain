import { inject, type InjectionKey } from 'vue';

import type { AppState } from '../composables/useAppState';

export const appContextKey = Symbol('app-context') as InjectionKey<AppState>;

export type ToolContext = Pick<AppState, 'activeTool' | 'currentUser' | 'updateCurrentUser' | 'showToast' | 'logout' | 'copyText' | 'canUsePageAction' | 'canUseAnyPageAction' | 'requestConfirm'>;
export const toolContextKey = Symbol('tool-context') as InjectionKey<ToolContext>;
export function useToolContext(): ToolContext {
  const context = inject(toolContextKey, null) ?? inject(appContextKey, null);
  if (!context) throw new Error('Tool context is not available.');
  return context;
}

export function useAppContext() {
  const context = inject(appContextKey);
  if (!context) throw new Error('App context is not available.');
  return context;
}
