<script setup lang="ts">
import { computed, defineAsyncComponent, onBeforeUnmount, onMounted, provide, ref } from 'vue';
import { ElMessageBox } from 'element-plus';
import { toolContextKey, type ToolContext } from '@app/context';
import { useFeedback } from '../../../composables/app/useFeedback';
import { getCurrentUser, logout as endSession } from '../../../services/auth';
import type { AccountUser, ToolKey } from '../../../types';
import '../../../styles/tools/application-market.css';
import '../../../styles/tools/profile-center.css';
import '../../../styles/tools/login-log-manager.css';
import '../../../styles/base/data-table.css';
import '../../../styles/tools/system-search-panel.css';

const props = defineProps<{ tool: 'applicationMarket' | 'profile' | 'loginLogs' | 'operationLogs'; hostId: number; visible: boolean }>();
const components = {
  applicationMarket: defineAsyncComponent(() => import('@features/application-market/components/ApplicationMarketPanel.vue')),
  profile: defineAsyncComponent(() => import('../../../components/tools/ProfileCenter.vue')),
  loginLogs: defineAsyncComponent(() => import('../../../components/tools/LoginLogManager.vue')),
  operationLogs: defineAsyncComponent(() => import('../../../components/tools/OperationLogManager.vue')),
};
const activeTool = ref<ToolKey>(props.tool);
const currentUser = ref<AccountUser | null>(null);
const loading = ref(true); const error = ref(''); const busy = ref(false);
let disposed = false;
const feedback = useFeedback(activeTool);
const allowed = computed(() => Boolean(currentUser.value && (currentUser.value.is_staff || currentUser.value.is_superuser || currentUser.value.featurePermissionCodes?.includes(`access_${props.tool}`))));
function canUsePageAction(page: string, action: string) {
  const user = currentUser.value;
  return Boolean(user && (user.is_staff || user.is_superuser || user.featurePermissionCodes?.includes(`action_${page}_${action}`)));
}
const context: ToolContext = {
  activeTool, currentUser,
  updateCurrentUser: user => { currentUser.value = user; },
  canUsePageAction,
  canUseAnyPageAction: (page, actions) => actions.some(action => canUsePageAction(page, action)),
  showToast: feedback.showToast, copyText: feedback.copyText,
  logout: async () => { await endSession(); window.location.assign('/'); },
  requestConfirm: (title, message, actionText, action) => {
    busy.value = true;
    void ElMessageBox.confirm(message, title, { confirmButtonText: actionText, cancelButtonText: '取消', type: 'warning' })
      .then(async () => { if (!disposed && props.visible) await action(); })
      .catch(reason => { if (reason !== 'cancel' && reason !== 'close') feedback.showToast('操作失败', String(reason), 'error'); })
      .finally(() => { busy.value = false; });
  },
};
provide(toolContextKey, context);
onMounted(async () => {
  try {
    const result = await getCurrentUser();
    if (result.locked) throw new Error('当前会话已锁定，请返回主页面解锁');
    if (!disposed) currentUser.value = result.user;
  } catch (reason) { error.value = (reason as Error).message; }
  finally { loading.value = false; }
});
onBeforeUnmount(() => { disposed = true; });
defineExpose({ busy });
</script>
<template>
  <section class="desktop-integrated-tool">
    <p v-if="loading" class="desktop-empty">正在加载账户权限…</p>
    <p v-else-if="error || !allowed" class="desktop-error" role="alert">{{ error || '当前账户没有此页面的访问权限' }}</p>
    <template v-else>
      <p v-if="tool !== 'applicationMarket'" class="desktop-muted">此窗口管理平台账户与平台审计记录，不是远程主机的 Linux 账户。</p>
      <component :is="components[tool]" :target-key="`host:${hostId}`" />
    </template>
  </section>
</template>
