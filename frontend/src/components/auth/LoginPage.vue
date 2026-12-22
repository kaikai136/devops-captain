<script setup lang="ts">
import { computed, ref, watch } from 'vue';

import { useLoginForm } from '../../composables/auth/useLoginForm';
import { useLoginWelcomeSplash } from '../../composables/auth/useLoginWelcomeSplash';
import { useLoginCharacterFormState } from '../../composables/auth/useLoginCharacterFormState';
import type { LoginPayload, LoginResult } from '../../types';
import AppIcon from '@shared/components/AppIcon.vue';
import LoginFormCard from './login/LoginFormCard.vue';
import LoginVisualPanel from './login/LoginVisualPanel.vue';
import LoginWelcomeSplash from './login/LoginWelcomeSplash.vue';
import LoginYantrBackground from './login/LoginYantrBackground.vue';

const props = defineProps<{
  login: (payload: LoginPayload) => Promise<LoginResult>;
  verifyTwoFactorLogin: (code: string) => Promise<unknown>;
  verifyTwoFactorSetupLogin: (code: string) => Promise<unknown>;
}>();

const APPEARANCE_KEY = 'ops-login-appearance';

const {
  account,
  password,
  remember,
  sliderToken,
  sliderResetKey,
  isSubmitting,
  isVerifyingTwoFactor,
  errorMessage,
  twoFactorCode,
  twoFactorChallenge,
  twoFactorSetupChallenge,
  canSubmit,
  canSubmitTwoFactor,
  submitLogin,
  submitTwoFactor,
  submitTwoFactorSetup,
  cancelTwoFactor,
} = useLoginForm(props.login, props.verifyTwoFactorLogin, props.verifyTwoFactorSetupLogin);

const effectiveDark = ref(readStoredDarkMode());
const { isVisible: isWelcomeVisible, isExiting: isWelcomeExiting } = useLoginWelcomeSplash();
const loginFormCard = ref<InstanceType<typeof LoginFormCard> | null>(null);
const { isTyping, showPassword, passwordLength } = useLoginCharacterFormState({
  getUsernameInput: () => loginFormCard.value?.getUsernameInputElement() ?? null,
  getPasswordInput: () => loginFormCard.value?.getPasswordInputElement() ?? null,
  getPasswordLength: () => password.value.length,
});
const modeButtonIcon = computed(() => (effectiveDark.value ? 'sun' : 'moon'));
const modeButtonLabel = computed(() => (effectiveDark.value ? '切换明亮模式' : '切换暗黑模式'));

function readStoredDarkMode(): boolean {
  try {
    const stored = window.localStorage.getItem(APPEARANCE_KEY);
    return stored ? JSON.parse(stored)?.mode === 'dark' : false;
  } catch {
    return false;
  }
}

function toggleMode() {
  effectiveDark.value = !effectiveDark.value;
  const mode = effectiveDark.value ? 'dark' : 'light';
  try {
    window.localStorage.setItem(APPEARANCE_KEY, JSON.stringify({ mode }));
  } catch {
    // The theme still works when browser storage is disabled.
  }
}

watch(effectiveDark, (dark) => document.documentElement.classList.toggle('dark', dark), { immediate: true });
</script>

<template>
  <LoginWelcomeSplash v-if="isWelcomeVisible" :exiting="isWelcomeExiting" />
  <main
    class="login-shell login-layout-glass"
    :class="{ 'login-dark': effectiveDark }"
    :inert="isWelcomeVisible"
    :aria-hidden="isWelcomeVisible ? true : undefined"
  >
    <div class="login-bg" aria-hidden="true">
      <LoginYantrBackground :dark="effectiveDark" />
      <div class="login-bg-vignette"></div>
    </div>

    <nav class="login-toolbar" aria-label="登录页外观设置">
      <el-button circle title="语言" aria-label="语言">
        <AppIcon name="globe" :size="18" />
      </el-button>
      <el-button circle :class="{ active: effectiveDark }" :title="modeButtonLabel" :aria-label="modeButtonLabel" @click="toggleMode">
        <AppIcon :name="modeButtonIcon" :size="18" />
      </el-button>
    </nav>

    <section class="login-card-shell">
      <div class="login-card-border" aria-hidden="true"></div>
      <div class="login-card">
        <LoginVisualPanel
          :active="!isWelcomeVisible"
          :is-typing="isTyping"
          :show-password="showPassword"
          :password-length="passwordLength"
        />
        <LoginFormCard
          ref="loginFormCard"
          v-model:account="account"
          v-model:password="password"
          v-model:remember="remember"
          v-model:slider-token="sliderToken"
          v-model:two-factor-code="twoFactorCode"
          :slider-reset-key="sliderResetKey"
          :is-submitting="isSubmitting"
          :is-verifying-two-factor="isVerifyingTwoFactor"
          :error-message="errorMessage"
          :two-factor-challenge="twoFactorChallenge"
          :two-factor-setup-challenge="twoFactorSetupChallenge"
          :can-submit="canSubmit"
          :can-submit-two-factor="canSubmitTwoFactor"
          @submit="submitLogin"
          @submit-two-factor="submitTwoFactor"
          @submit-two-factor-setup="submitTwoFactorSetup"
          @cancel-two-factor="cancelTwoFactor"
        />
      </div>
    </section>
  </main>
</template>
