<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import type { UpdateState } from '../../shared/update'

const state = ref<UpdateState>({
  phase: 'checking',
  currentVersion: '',
  version: '',
  percent: 0,
  message: '正在检查更新…',
  manual: true
})

const showProgress = computed(() =>
  ['available', 'downloading', 'extracting', 'downloaded', 'installing'].includes(state.value.phase)
)
const canConfirm = computed(() =>
  ['available', 'downloading', 'extracting', 'downloaded'].includes(state.value.phase)
)
const confirmText = computed(() => (state.value.phase === 'downloaded' ? '安装并重启' : '更新'))
const cancelText = computed(() =>
  ['not-available', 'error', 'unsupported'].includes(state.value.phase) ? '关闭' : '取消'
)

function applyState(next: UpdateState): void {
  state.value = next
}

async function confirm(): Promise<void> {
  await window.electronAPI.confirmUpdate()
}

async function cancel(): Promise<void> {
  await window.electronAPI.cancelUpdate()
}

let stop: (() => void) | undefined

onMounted(() => {
  stop = window.electronAPI.onUpdateState(applyState)
  void window.electronAPI.getUpdateState().then(applyState)
})

onUnmounted(() => {
  stop?.()
})
</script>

<template>
  <main class="panel">
    <h1>检查更新</h1>
    <p class="status">{{ state.message }}</p>
    <p v-if="state.currentVersion" class="meta">当前版本 {{ state.currentVersion }}</p>
    <div v-if="showProgress" class="progress">
      <div class="progress-bar" :style="{ width: `${state.percent}%` }" />
    </div>
    <p v-if="showProgress" class="meta">{{ state.percent }}%</p>
    <div class="actions">
      <button type="button" class="ghost" @click="cancel">{{ cancelText }}</button>
      <button v-if="canConfirm" type="button" class="primary" @click="confirm">
        {{ confirmText }}
      </button>
    </div>
  </main>
</template>

<style>
html,
body,
#app {
  margin: 0;
  width: 100%;
  height: 100%;
}
</style>

<style scoped>
.panel {
  display: flex;
  flex-direction: column;
  gap: 10px;
  box-sizing: border-box;
  height: 100%;
  padding: 22px 24px;
  color: #1d1d1f;
  background: rgba(255, 255, 255, 0.92);
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
}

h1 {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
}

.status,
.meta {
  margin: 0;
}

.meta {
  color: #6e6e73;
  font-size: 12px;
}

.progress {
  overflow: hidden;
  height: 6px;
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.08);
}

.progress-bar {
  height: 100%;
  border-radius: inherit;
  background: #1d1d1f;
}

.actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: auto;
}

button {
  min-width: 72px;
  padding: 6px 12px;
  border: none;
  border-radius: 8px;
  font-size: 13px;
  cursor: pointer;
}

.ghost {
  background: rgba(0, 0, 0, 0.06);
  color: inherit;
}

.primary {
  background: #1d1d1f;
  color: #fff;
}
</style>
