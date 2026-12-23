import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { initialWords, type Word } from '../data'

export interface RecordItem { word: string; dimension: string; score: number; date: string; seconds: number }
export interface LearningState { words: Word[]; records: RecordItem[]; minutes: number; newWords: number }
export const dimensions = ['词义理解', '拼写', '语境理解', '固定搭配', '近义词辨析', '主动运用']
export const dateKey = () => new Date().toLocaleDateString('en-CA')
const storageKey = 'lexilab-vue-v1'
function load(): LearningState {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || 'null')
    if (saved && Array.isArray(saved.words) && Array.isArray(saved.records) && typeof saved.minutes === 'number' && typeof saved.newWords === 'number') return saved
  } catch { /* use the starter library */ }
  return { words: initialWords.map(word => ({ ...word })), records: [], minutes: 20, newWords: 8 }
}
export const useLearningStore = defineStore('learning', () => {
  const state = ref<LearningState>(load())
  watch(state, value => localStorage.setItem(storageKey, JSON.stringify(value)), { deep: true })
  const todayRecords = computed(() => state.value.records.filter(record => record.date === dateKey()))
  const studied = computed(() => new Set(state.value.records.map(record => record.word)))
  const minutesUsed = computed(() => Math.ceil(todayRecords.value.reduce((total, record) => total + record.seconds, 0) / 60))
  const scores = computed(() => dimensions.map(dimension => {
    const records = state.value.records.filter(record => record.dimension === dimension)
    return records.length ? Math.round(records.reduce((total, record) => total + record.score, 0) / records.length) : 0
  }))
  const due = computed(() => state.value.words.filter(word => {
    const records = state.value.records.filter(record => record.word === word.word)
    return records.length && records[records.length - 1]!.score < 70
  }).length)
  const planCount = computed(() => {
    const eligible = state.value.words.filter(word => word.meaning && word.example && word.translation && word.collocation)
    const weak = eligible.filter(word => {
      const records = state.value.records.filter(record => record.word === word.word)
      return records.length > 0 && records[records.length - 1]!.score < 70
    }).length
    const fresh = eligible.filter(word => !studied.value.has(word.word)).length
    return Math.min(Math.max(0, Math.floor((state.value.minutes - minutesUsed.value) / 2)), weak + Math.min(fresh, state.value.newWords))
  })
  function status(word: Word) {
    const records = state.value.records.filter(record => record.word === word.word)
    return !records.length ? '未学习' : records.reduce((total, record) => total + record.score, 0) / records.length >= 80 ? '熟悉' : '学习中'
  }
  function addRecord(record: RecordItem) { state.value.records.push(record) }
  function restore(value: LearningState) { state.value = value }
  return { state, todayRecords, studied, minutesUsed, scores, due, planCount, status, addRecord, restore }
})
