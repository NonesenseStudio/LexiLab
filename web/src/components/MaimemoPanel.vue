<script setup lang="ts">
import { ref } from 'vue'
import { NButton, NInput } from 'naive-ui'
import type { Word } from '../data'
import { getNotepads, getNotepadWords, getWord, messageFor, type Notepad } from '../services/api'
const emit = defineEmits<{ import: [words: Word[]] }>()
const token = ref(''), notepads = ref<Notepad[]>([]), offset = ref(0), hasNext = ref(false), loaded = ref(false), busy = ref(false), error = ref(''), message = ref(''), query = ref('')
async function list(nextOffset = 0) {
  if (!token.value.trim()) { error.value = '请输入墨墨 Token。'; return }
  busy.value = true; error.value = ''; message.value = ''
  try { const result = await getNotepads(token.value.trim(), nextOffset); notepads.value = result; offset.value = nextOffset; hasNext.value = result.length === 50; loaded.value = true }
  catch (e) { error.value = messageFor(e) } finally { busy.value = false }
}
async function importNotepad(id: string) {
  busy.value = true; error.value = ''; message.value = ''
  try { const words = await getNotepadWords(token.value.trim(), id); emit('import', words.map(word => ({ word, meaning: '', usage: '', example: '', translation: '', collocation: '' }))); message.value = `已读取 ${words.length} 个词汇。没有释义的词汇可通过单词查询补充。` }
  catch (e) { error.value = messageFor(e) } finally { busy.value = false }
}
async function lookup() {
  if (!token.value.trim() || !query.value.trim()) { error.value = '请输入墨墨 Token 和要查询的单词。'; return }
  busy.value = true; error.value = ''; message.value = ''
  try { const word = await getWord(token.value.trim(), query.value.trim()); emit('import', [word]); message.value = word.meaning || word.example ? `已读取 ${word.word} 的个人释义和例句。` : `已读取 ${word.word}，墨墨未返回个人释义或例句。` }
  catch (e) { error.value = messageFor(e) } finally { busy.value = false }
}
function clear() { token.value = ''; notepads.value = []; loaded.value = false; offset.value = 0; error.value = ''; message.value = '' }
</script>
<template>
  <section class="card integration-card">
    <h2>墨墨开放 API</h2>
    <p>读取云词本、个人释义与例句，不修改墨墨的学习记录。Token 仅保留在当前页面，刷新后清除。</p>
    <label>个人 API Token<n-input v-model:value="token" type="password" show-password-on="click" placeholder="输入墨墨 Token" /></label>
    <p class="hint">墨墨 App：我的 → 更多设置 → 实验功能 → 开放 API。</p>
    <div class="actions"><n-button type="primary" :loading="busy" @click="list()">读取云词本</n-button><n-button @click="clear">清除凭证</n-button></div>
    <div v-if="loaded" class="notepad-list"><p v-if="!notepads.length">没有找到云词本。</p><div v-for="item in notepads" :key="item.id" class="notepad-row"><div><strong>{{ item.title }}</strong><p v-if="item.brief">{{ item.brief }}</p></div><n-button size="small" :disabled="busy" @click="importNotepad(item.id)">导入</n-button></div><div class="actions"><n-button v-if="offset" size="small" :disabled="busy" @click="list(Math.max(0, offset - 50))">上一页</n-button><n-button v-if="hasNext" size="small" :disabled="busy" @click="list(offset + 50)">下一页</n-button></div></div>
    <label>查询单个词汇<n-input v-model:value="query" placeholder="输入英文单词" @keyup.enter="lookup" /></label>
    <n-button :loading="busy" @click="lookup">查询并添加</n-button>
    <p v-if="error" class="error" role="alert">{{ error }}</p><p v-if="message" role="status">{{ message }}</p>
  </section>
</template>
