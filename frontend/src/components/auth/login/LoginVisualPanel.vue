<script setup lang="ts">
import LoginCharacters from './LoginCharacters.vue';
import type { LoginCharacterProps } from '../../../composables/auth/useLoginCharacters';

defineProps<LoginCharacterProps>();
</script>

<template>
  <aside class="login-left-panel">

    <LoginCharacters :active="active" :is-typing="isTyping" :show-password="showPassword" :password-length="passwordLength" />
  </aside>
</template>
