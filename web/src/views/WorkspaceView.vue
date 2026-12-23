<script setup lang="ts">
import { computed, ref } from "vue";
import { storeToRefs } from "pinia";
import { useRoute, useRouter } from "vue-router";
import { dateKey, dimensions, useLearningStore } from "../stores/learning";
import { NButton, NInput, NSlider, NSelect, NModal } from "naive-ui";
import { groups, type Word, type Group } from "../data";
import MaimemoPanel from "../components/MaimemoPanel.vue";
import { getConfig, judge, messageFor, type Judgment } from "../services/api";

const learningStore = useLearningStore();
const { state, todayRecords, studied, minutesUsed, scores, due, planCount } = storeToRefs(learningStore);
const { status, addRecord } = learningStore;
const route = useRoute();
const router = useRouter();
const pages = [
  { id: "home", icon: "⌂", name: "今日学习" },
  { id: "learn", icon: "◇", name: "语境训练" },
  { id: "compare", icon: "⇄", name: "易混词辨析" },
  { id: "library", icon: "▤", name: "我的词库" },
  { id: "stats", icon: "▥", name: "掌握档案" },
  { id: "settings", icon: "⚙", name: "设置与数据" },
];
const page = computed(() => String(route.name || 'home'));
function go(id: string) {
  group.value = null; selected.value = null; session.value = false;
  if (page.value !== id) void router.push({ name: id });
}
const modes = [
  { name: "混合练习", description: "按掌握状态选择不同维度。", icon: "✦" },
  { name: "语境填空", description: "在句子中练习单词用法。", icon: "◇" },
  {
    name: "近义词辨析",
    description: "从语境中辨别易混词的习惯用法。",
    icon: "⇄",
  },
  {
    name: "固定搭配",
    description: "回想词汇搭配，在例句中加强语感。",
    icon: "⌘",
  },
  {
    name: "主动运用",
    description: "把情景翻译成英文，自评自然程度。",
    icon: "✎",
  },
  { name: "词义理解", description: "回忆词义与常见用法。", icon: "◎" },
  { name: "拼写训练", description: "凭语义主动回忆拼写。", icon: "Aa" },
];
const today = new Date().toLocaleDateString("zh-CN", {
  month: "long",
  day: "numeric",
  weekday: "short",
});
const group = ref<Group | null>(null),
  selected = ref<Word | null>(null),
  search = ref(""),
  filter = ref("全部状态");
const filtered = computed(() =>
  state.value.words.filter(
    (w) =>
      (w.word + " " + w.meaning)
        .toLowerCase()
        .includes(search.value.toLowerCase()) &&
      (filter.value === "全部状态" || status(w) === filter.value),
  ),
);
const session = ref(false),
  mode = ref("混合练习"),
  queue = ref<Word[]>([]),
  index = ref(0),
  answer = ref(""),
  checked = ref(false),
  started = ref(0),
  feedback = ref("");
const current = computed(() => queue.value[index.value]);
const aiConfigured = ref(false), serviceAvailable = ref(false), aiBusy = ref(false), aiError = ref(''), aiResult = ref<Judgment | null>(null);
void getConfig().then(config => { serviceAvailable.value = true; aiConfigured.value = config.aiConfigured }).catch(() => { serviceAvailable.value = false });
function eligible(word: Word, name: string) {
  if (name === '混合练习') return !!(word.meaning && word.example && word.translation && word.collocation);
  if (name === '词义理解' || name === '拼写训练') return !!word.meaning;
  if (name === '主动运用') return !!(word.translation && word.example);
  if (name === '固定搭配') return !!(word.example && word.collocation);
  return !!word.example;
}
function importFromMaimemo(words: Word[]) {
  let added = 0, updated = 0;
  for (const incoming of words) {
    const word = incoming.word.trim(); if (!word) continue;
    const existing = state.value.words.find(item => item.word.toLowerCase() === word.toLowerCase());
    if (!existing) { state.value.words.push({ ...incoming, word }); added++; }
    else { let changed = false; for (const key of ['meaning','usage','example','translation','collocation'] as const) { if (!existing[key] && incoming[key]) { existing[key] = incoming[key]; changed = true; } } if (changed) updated++; }
  }
  notice.value = `新增 ${added} 词，补充 ${updated} 词；已有内容不会被覆盖。`;
}
async function checkWithAI() {
  const word = current.value; const answerText = answer.value.trim();
  if (!word || !answerText || aiBusy.value) { aiError.value = '请输入答案后再判题。'; return; }
  const questionIndex = index.value, questionMode = dimension.value;
  const prompt = questionMode === '主动运用' ? word.translation : questionMode === '拼写' ? word.meaning : sentence(word);
  aiBusy.value = true; aiError.value = ''; aiResult.value = null;
  try {
    const result = await judge({ dimension: questionMode, prompt, answer: answerText, reference: questionMode === '主动运用' ? word.example : word.word, usage: word.usage, translation: word.translation });
    if (!session.value || index.value !== questionIndex || current.value !== word) return;
    aiResult.value = result; feedback.value = 'AI 评价：' + result.verdict; checked.value = true;
  } catch (error) { aiError.value = messageFor(error); } finally { aiBusy.value = false; }
}
const dimension = computed(() =>
  mode.value === "混合练习"
    ? dimensions[index.value % dimensions.length]!
    : ({ 语境填空: "语境理解", 拼写训练: "拼写" } as Record<string, string>)[
        mode.value
      ] || mode.value,
);
function start(m: string, daily = false, subset?: string[]) {
  mode.value = m;
  let list = state.value.words.filter(
    (w) => (!subset || subset.includes(w.word)) && eligible(w, m),
  );
  if (daily) {
    const old = list.filter((w) => {
      const records = state.value.records.filter(record => record.word === w.word);
      return records.length > 0 && records[records.length - 1]!.score < 70;
    });
    const fresh = list
      .filter((w) => !studied.value.has(w.word))
      .slice(0, state.value.newWords);
    list = [...old, ...fresh].slice(0, planCount.value);
  }
  queue.value = list.slice(0, daily ? planCount.value : 10);
  index.value = 0;
  answer.value = "";
  checked.value = false;
  aiResult.value = null; aiError.value = '';
  session.value = true;
  started.value = Date.now();
  goSessionPage();
}
function goSessionPage() {
  if (page.value !== 'learn') void router.push({ name: 'learn' });
}
function check() {
  if (!current.value) return;
  checked.value = true;
  const a = answer.value.trim().toLowerCase();
  feedback.value =
    a &&
    (a === current.value.word.toLowerCase() ||
      a === current.value.collocation.toLowerCase())
      ? "回答正确"
      : "请对照参考答案，判断自己的回答是否合理。";
}
function rate(score: number) {
  if (!current.value) return;
  addRecord({
    word: current.value.word,
    dimension: dimension.value,
    score,
    date: dateKey(),
    seconds: Math.max(1, Math.round((Date.now() - started.value) / 1000)),
  });
  index.value++;
  aiResult.value = null; aiError.value = '';
  answer.value = "";
  checked.value = false;
  started.value = Date.now();
}
function sentence(w: Word) {
  const re = new RegExp(
    "\\b" +
      w.word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") +
      "(?:s|ed|d|ing)?\\b",
    "i",
  );
  return w.example.replace(re, "________");
}
const modal = ref(""),
  editIndex = ref(-1),
  form = ref<Word>({
    word: "",
    meaning: "",
    usage: "",
    example: "",
    translation: "",
    collocation: "",
  }),
  importText = ref(""),
  notice = ref("");
function edit(w?: Word) {
  editIndex.value = w ? state.value.words.indexOf(w) : -1;
  form.value = w
    ? { ...w }
    : {
        word: "",
        meaning: "",
        usage: "",
        example: "",
        translation: "",
        collocation: "",
      };
  modal.value = "edit";
}
function saveWord() {
  const w = {
    ...form.value,
    word: form.value.word.trim(),
    meaning: form.value.meaning.trim(),
  };
  if (!w.word || !w.meaning) return;
  if (
    state.value.words.some(
      (x, i) =>
        i !== editIndex.value && x.word.toLowerCase() === w.word.toLowerCase(),
    )
  ) {
    notice.value = "该单词已存在。";
    return;
  }
  if (editIndex.value < 0) state.value.words.push(w);
  else {
    const old = state.value.words[editIndex.value]!.word;
    state.value.words[editIndex.value] = w;
    state.value.records.forEach((r) => {
      if (r.word === old) r.word = w.word;
    });
  }
  selected.value = w;
  modal.value = "";
  notice.value = "";
}
function importWords() {
  let count = 0;
  for (const line of importText.value.split(/\r?\n/)) {
    const [word, meaning] = line.split(/[,，\t]/).map((s) => s.trim());
    if (
      word &&
      meaning &&
      !state.value.words.some(
        (w) => w.word.toLowerCase() === word.toLowerCase(),
      )
    ) {
      state.value.words.push({
        word,
        meaning,
        usage: "",
        example: "",
        translation: "",
        collocation: "",
      });
      count++;
    }
  }
  modal.value = "";
  importText.value = "";
  notice.value = `已导入 ${count} 个词汇。`;
}
function exportData() {
  const blob = new Blob([JSON.stringify(state.value, null, 2)], {
    type: "application/json",
  });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "lexilab-backup.json";
  a.click();
  URL.revokeObjectURL(a.href);
}
function restore(e: Event) {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(String(reader.result));
      if (
        !Array.isArray(data.words) ||
        !Array.isArray(data.records) ||
        typeof data.minutes !== "number" ||
        typeof data.newWords !== "number"
      )
        throw Error();
      state.value = data;
      notice.value = "备份已恢复。";
    } catch {
      notice.value = "备份文件格式不正确。";
    }
    input.value = "";
  };
  reader.readAsText(file);
}
function speak(word: string) {
  if ("speechSynthesis" in window) {
    const u = new SpeechSynthesisUtterance(word);
    u.lang = "en-US";
    speechSynthesis.speak(u);
  }
}
</script>

<template>
  <div class="app-shell">
    <aside class="sidebar">
      <router-link class="brand" :to="{ name: 'home' }" @click="go('home')"
        ><span class="brand-mark">Ll</span
        ><span><strong>LexiLab</strong><small>语境词库</small></span></router-link
      >
      <div class="side-caption">学习空间</div>
      <nav>
        <router-link
          v-for="p in pages.slice(0, 5)"
          :key="p.id"
          :to="{ name: p.id }"
          :class="{ active: page === p.id }"
          @click="go(p.id)"
          ><span class="nav-icon">{{ p.icon }}</span
          >{{ p.name }}</router-link
        >
      </nav>
      <div class="side-bottom">
        <router-link
          :to="{ name: 'settings' }"
          :class="{ active: page === 'settings' }"
          @click="go('settings')"
          ><span class="nav-icon">⚙</span>设置与数据</router-link
        ><small><i></i> 本地学习记录</small>
      </div>
    </aside>
    <div class="main">
      <header>
        <span>{{ pages.find((p) => p.id === page)?.name }}</span>
        <div>{{ today }} <b class="avatar">L</b></div>
      </header>
      <main>
        <div v-if="notice" class="notice" role="status">
          {{ notice }} <n-button @click="notice = ''">×</n-button>
        </div>
        <template v-if="page === 'home'"
          ><div class="page-heading">
            <h1>今天，学会真正使用英语</h1>
            <p>从理解到运用，一点点建立自己的表达能力。</p>
          </div>
          <section class="hero">
            <div>
              <p>今日时间预算 · {{ state.minutes }} 分钟</p>
              <h2>按自己的节奏学习</h2>
              <p>
                今天预计安排
                {{ planCount }} 个训练项。优先巩固薄弱用法，剩余词汇可留到下次。
              </p>
              <div class="actions">
                <n-button class="light" :disabled="planCount === 0" @click="start('混合练习', true)">
                  开始今日学习</n-button
                ><n-button class="text-light" @click.prevent="go('learn')">
                  自由练习
                </n-button>
              </div>
            </div>
            <div class="ring">
              <strong
                >{{
                  Math.min(
                    100,
                    Math.round((minutesUsed / state.minutes) * 100),
                  )
                }}%</strong
              ><small>{{ minutesUsed }} 分钟</small>
            </div>
          </section>
          <div class="metrics">
            <div class="card metric">
              <span>词库词汇</span
              ><strong>{{ state.words.length }}<small> 词</small></strong>
              <p>{{ studied.size }} 词已开始学习</p>
            </div>
            <div class="card metric">
              <span>今日训练</span
              ><strong>{{ todayRecords.length }}<small> 项</small></strong>
              <p>
                {{ new Set(todayRecords.map((r) => r.word)).size }} 个不同单词
              </p>
            </div>
            <div class="card metric">
              <span>待巩固</span><strong>{{ due }}<small> 词</small></strong>
              <p>可分散到后续学习</p>
            </div>
          </div>
          <div class="dashboard">
            <section class="card">
              <div class="section-title">
                <h2>今日计划</h2>
                <span class="badge">{{ planCount }} 项</span>
              </div>
              <div class="plan-row">
                <b class="tile mint">◇</b>
                <div>
                  <strong>薄弱能力优先</strong
                  ><small>按各维度的记忆状态调度</small>
                </div>
                <b>{{ Math.min(due, planCount) }} 项</b>
              </div>
              <div class="plan-row">
                <b class="tile sand">＋</b>
                <div>
                  <strong>新词探索</strong
                  ><small>今日上限 {{ state.newWords }} 词</small>
                </div>
                <b
                  >{{ Math.max(0, planCount - Math.min(due, planCount)) }} 项</b
                >
              </div>
              <div class="plan-row">
                <b class="tile blue">◷</b>
                <div>
                  <strong>剩余预算</strong><small>不会因逾期强制增加训练</small>
                </div>
                <b>{{ Math.max(0, state.minutes - minutesUsed) }} 分钟</b>
              </div>
              <n-button class="outline" @click.prevent="go('settings')">
                调整学习计划
              </n-button>
            </section>
            <section class="card">
              <div class="section-title">
                <h2>掌握维度</h2>
                <n-button class="link" @click.prevent="go('stats')">查看档案</n-button>
              </div>
              <div v-for="(d, i) in dimensions" :key="d" class="progress-row">
                <span>{{ d }}</span>
                <div class="bar">
                  <i :style="{ width: scores[i] + '%' }"></i>
                </div>
                <b>{{ scores[i] }}%</b>
              </div>
              <p class="hint">分数来自实际练习。</p>
            </section>
            <section class="card">
              <div class="section-title">
                <h2>易混词辨析</h2>
                <n-button class="link" @click.prevent="go('compare')">全部</n-button>
              </div>
              <n-button
                class="group-line"
                v-for="g in groups.slice(0, 3)"
                :key="g.title"
                @click="
                  go('compare');
                  group = g;
                "
              >
                <span class="tile mint">⇄</span
                ><span
                  ><strong>{{ g.words.join(" · ") }}</strong
                  ><small>{{ g.title }}</small></span
                ><span>{{ g.words.length }} 词　›</span>
              </n-button>
            </section>
            <section class="card">
              <div class="section-title"><h2>今日足迹</h2></div>
              <p v-if="!todayRecords.length" class="empty">
                还没有今日训练记录。开始第一项练习，学习进度就会显示在这里。
              </p>
              <div
                v-for="(r, i) in todayRecords.slice(-5).reverse()"
                :key="i"
                class="history"
              >
                {{ r.word }} <span>{{ r.dimension }} · {{ r.score }} 分</span>
              </div>
            </section>
          </div></template
        >
        <template v-else-if="page === 'learn'"
          ><template v-if="!session"
            ><div class="page-heading">
              <h1>语境训练</h1>
              <p>根据自己的需求选择训练模式，自由练习不受每日新词上限约束。</p>
            </div>
            <div class="mode-grid">
              <article v-for="m in modes" :key="m.name" class="card mode">
                <span class="tile mint">{{ m.icon }}</span
                ><small>{{ state.words.filter(w => eligible(w, m.name)).length }} 词可训练</small>
                <h3>{{ m.name }}</h3>
                <p>{{ m.description }}</p>
                <n-button class="outline" :disabled="!state.words.some(w => eligible(w, m.name))" @click="start(m.name)">
                  开始练习 <span>→</span>
                </n-button>
              </article>
            </div>
            <p class="hint note">
              缺少训练材料的词汇不会出现在相应练习中。AI 评价仅供参考，你可以自行评估。
            </p></template
          >
          <section v-else class="exercise">
            <n-button class="back" @click="session = false">← 结束练习</n-button>
            <div v-if="current" class="card exercise-card">
              <div class="section-title">
                <span class="badge">{{ dimension }}</span
                ><span>{{ index + 1 }} / {{ queue.length }}</span>
              </div>
              <div class="bar">
                <i :style="{ width: (index / queue.length) * 100 + '%' }"></i>
              </div>
              <p class="hint">{{ mode === "混合练习" ? "混合练习" : mode }}</p>
              <template v-if="dimension === '主动运用'"
                ><h2>试着用英语表达</h2>
                <p class="question">
                  {{ current.translation || current.meaning }}
                </p></template
              ><template v-else-if="dimension === '词义理解'"
                ><h2>{{ current.word }}</h2>
                <p>回忆这个单词的意思和常见用法。</p></template
              ><template v-else-if="dimension === '拼写'"
                ><h2>写出对应的单词</h2>
                <p class="question">{{ current.meaning }}</p>
                <p>{{ current.usage }}</p></template
              ><template v-else
                ><h2>
                  {{ current.example ? sentence(current) : current.meaning }}
                </h2>
                <p>{{ current.translation || current.usage }}</p>
                <p v-if="dimension === '固定搭配'">
                  提示：{{ current.meaning }}
                </p></template
              ><n-input
                v-if="dimension !== '词义理解'"
                v-model:value="answer"
                @keyup.enter="!checked && !aiBusy && check()"
                placeholder="输入你的答案"
                :disabled="checked"
                aria-label="输入答案"
              />
              <div v-if="!checked" class="actions">
                <n-button class="primary" :disabled="aiBusy" @click="check">
                  {{
                    dimension === "词义理解" ? "查看答案" : "检查答案"
                  }}</n-button
                ><n-button class="outline" :disabled="aiBusy" @click="check">暂时不会</n-button>
                <n-button v-if="dimension !== '词义理解'" :loading="aiBusy" :disabled="!aiConfigured || !answer.trim()" @click="checkWithAI">AI 判题</n-button>
              </div>
              <p v-if="!checked && dimension !== '词义理解'" class="hint">{{ aiConfigured ? '使用 AI 判题会将题目和答案发送至已配置的 AI 服务。' : serviceAvailable ? 'AI 判题尚未配置，可先使用规则匹配和自评。' : '未连接到本地服务，可先使用规则匹配和自评。' }}</p>
              <p v-if="aiError" class="error" role="alert">{{ aiError }}</p>
              <div v-if="checked" class="answer-box">
                <strong>{{ feedback }}</strong>
                <p v-if="aiResult">{{ aiResult.explanation }}</p>
                <p v-if="aiResult?.suggestion">{{ aiResult.suggestion }}</p>
                <p>
                  参考答案：{{
                    dimension === "主动运用"
                      ? current.example
                      : dimension === "词义理解"
                        ? current.meaning
                        : current.word
                  }}
                </p>
                <p v-if="current.usage">{{ current.usage }}</p>
                <p v-if="current.collocation">
                  常见搭配：{{ current.collocation }}
                </p>
                <p>你的掌握情况如何？</p>
                <div class="actions">
                  <n-button class="outline" @click="rate(30)">还需练习</n-button
                  ><n-button class="outline" @click="rate(70)">基本掌握</n-button
                  ><n-button class="primary" @click="rate(100)">已经掌握</n-button>
                </div>
              </div>
            </div>
            <div v-else class="card exercise-card">
              <h2>本次练习完成</h2>
              <p>已完成 {{ queue.length }} 项训练。</p>
              <n-button class="primary" @click="session = false">返回训练</n-button>
            </div>
            <p class="hint">训练记录仅保存在当前设备浏览器中。</p>
          </section></template
        >
        <template v-else-if="page === 'compare'"
          ><template v-if="!group"
            ><div class="page-heading">
              <h1>易混词辨析</h1>
              <p>同一个中文含义，背后可能是不同的语法、语义和使用习惯。</p>
            </div>
            <div class="mode-grid">
              <n-button
                v-for="g in groups"
                :key="g.title"
                class="card group-card"
                @click="group = g"
              >
                <span class="badge">{{ g.words.length }} 词</span>
                <h3>{{ g.words.join(" · ") }}</h3>
                <p>{{ g.description }}</p>
                <span class="link">查看辨析 →</span>
              </n-button>
            </div></template
          ><template v-else
            ><n-button class="back" @click="group = null">
              ← 返回全部易混词
            </n-button>
            <div class="page-heading">
              <h1>{{ group.title }}</h1>
              <p>{{ group.description }}</p>
              <n-button
                class="primary"
                @click="start('近义词辨析', false, group.words)"
              >
                开始辨析
              </n-button>
            </div>
            <div class="word-cards">
              <article
                v-for="w in state.words.filter((w) =>
                  group?.words.includes(w.word),
                )"
                :key="w.word"
                class="card"
              >
                <div class="section-title">
                  <div>
                    <h2>{{ w.word }}</h2>
                    <p>{{ w.meaning }}</p>
                  </div>
                  <n-button class="outline" @click="speak(w.word)">♪ 发音</n-button>
                </div>
                <p>{{ w.usage }}</p>
                <p class="collocation">{{ w.collocation }}</p>
                <blockquote>
                  {{ w.example }}<small>{{ w.translation }}</small>
                </blockquote>
              </article>
            </div></template
          ></template
        >
        <template v-else-if="page === 'library'"
          ><template v-if="!selected"
            ><div class="page-heading heading-actions">
              <div>
                <h1>我的词库</h1>
                <p>每个词都独立记录学习状态；可以新增和导入自己的学习材料。</p>
              </div>
              <div class="actions">
                <n-button class="primary" @click="edit()">＋ 新增词汇</n-button
                ><n-button class="outline" @click="modal = 'import'">
                  批量导入</n-button
                ><n-button class="outline" @click.prevent="go('settings')">
                  墨墨 API
                </n-button>
              </div>
            </div>
            <section class="card">
              <div class="filters">
                <strong>共 {{ state.words.length }} 词</strong
                ><n-input
                  v-model:value="search"
                  placeholder="搜索单词或释义"
                  aria-label="搜索单词或释义"
                /><n-select v-model:value="filter" aria-label="筛选学习状态" :options="['全部状态', '未学习', '学习中', '熟悉'].map(value => ({ label: value, value }))" />
              </div>
              <div class="table">
                <div class="table-row table-head">
                  <span>单词</span><span>释义</span><span>状态</span
                  ><span></span>
                </div>
                <div v-for="w in filtered" :key="w.word" class="table-row">
                  <strong>{{ w.word }}</strong
                  ><span>{{ w.meaning || '未填写释义' }}</span
                  ><span
                    ><span class="badge">{{ status(w) }}</span></span
                  ><n-button class="link" @click="selected = w">查看</n-button>
                </div>
                <p v-if="!filtered.length" class="empty">没有找到词汇。</p>
              </div>
            </section></template
          ><template v-else
            ><n-button class="back" @click="selected = null">← 返回词库</n-button>
            <section class="card word-detail">
              <div class="section-title">
                <div>
                  <h1>{{ selected.word }}</h1>
                  <p>{{ selected.meaning || '未填写释义' }}</p>
                </div>
                <div class="actions">
                  <n-button class="outline" @click="speak(selected.word)">
                    ♪ 发音</n-button
                  ><n-button class="outline" @click="edit(selected)">编辑</n-button>
                </div>
              </div>
              <h3>用法</h3>
              <p>{{ selected.usage || "暂无用法说明" }}</p>
              <h3>常见搭配</h3>
              <p>{{ selected.collocation || "暂无搭配" }}</p>
              <h3>例句</h3>
              <p>{{ selected.example || "暂无例句" }}</p>
              <p>{{ selected.translation }}</p>
              <h3>学习状态</h3>
              <p>{{ status(selected) }}</p>
            </section></template
          ></template
        >
        <template v-else-if="page === 'stats'"
          ><div class="page-heading">
            <h1>掌握档案</h1>
            <p>查看真实的学习记录，了解每个单词还有哪些能力需要巩固。</p>
          </div>
          <div class="metrics">
            <div class="card metric">
              <span>开始学习</span
              ><strong>{{ studied.size }}<small> 词</small></strong>
            </div>
            <div class="card metric">
              <span>综合熟悉</span
              ><strong
                >{{ state.words.filter((w) => status(w) === "熟悉").length
                }}<small> 词</small></strong
              >
            </div>
            <div class="card metric">
              <span>累计训练</span
              ><strong>{{ state.records.length }}<small> 项</small></strong>
            </div>
          </div>
          <div class="dashboard">
            <section class="card">
              <h2>最近 7 天</h2>
              <div class="chart">
                <div v-for="offset in [6, 5, 4, 3, 2, 1, 0]" :key="offset">
                  <span
                    >{{
                      Math.ceil(
                        state.records
                          .filter((r) => {
                            const d = new Date();
                            d.setDate(d.getDate() - offset);
                            return r.date === d.toLocaleDateString("en-CA");
                          })
                          .reduce((n, r) => n + r.seconds, 0) / 60,
                      )
                    }}m</span
                  ><i
                    :style="{
                      height:
                        Math.max(
                          4,
                          Math.min(
                            100,
                            state.records
                              .filter((r) => {
                                const d = new Date();
                                d.setDate(d.getDate() - offset);
                                return r.date === d.toLocaleDateString('en-CA');
                              })
                              .reduce((n, r) => n + r.seconds, 0) / 6,
                          ),
                        ) + 'px',
                    }"
                  ></i
                  ><small>{{
                    (() => {
                      const d = new Date();
                      d.setDate(d.getDate() - offset);
                      return d.getMonth() + 1 + "/" + d.getDate();
                    })()
                  }}</small>
                </div>
              </div>
            </section>
            <section class="card">
              <h2>各项能力</h2>
              <div v-for="(d, i) in dimensions" :key="d" class="progress-row">
                <span>{{ d }}</span>
                <div class="bar">
                  <i :style="{ width: scores[i] + '%' }"></i>
                </div>
                <b>{{ scores[i] }}%</b>
              </div>
            </section>
            <section class="card">
              <h2>需要巩固的词汇</h2>
              <p v-if="!due" class="empty">
                学习后会根据练习结果列出需要巩固的词汇。
              </p>
              <div
                v-for="w in state.words.filter((w) => status(w) === '学习中')"
                :key="w.word"
                class="history"
              >
                {{ w.word }} <span>{{ w.meaning }}</span>
              </div>
            </section>
            <section class="card">
              <h2>最近训练记录</h2>
              <p v-if="!state.records.length" class="empty">暂无训练记录。</p>
              <div
                v-for="(r, i) in state.records.slice(-8).reverse()"
                :key="i"
                class="history"
              >
                {{ r.word }} <span>{{ r.dimension }} · {{ r.score }} 分</span>
              </div>
            </section>
          </div></template
        >
        <template v-else-if="page === 'settings'"
          ><div class="page-heading">
            <h1>设置与数据</h1>
            <p>管理学习计划、词库和练习记录。</p>
          </div>
          <div class="settings-grid">
            <section class="card">
              <h2>每日学习计划</h2>
              <p>时间预算用于控制安排，不强制清理全部到期词。</p>
              <label
                >每日学习时间 <b>{{ state.minutes }} 分钟</b
                ><n-slider v-model:value="state.minutes" :min="5" :max="120" :step="5" /></label
              ><label
                >每日计划新词上限 <b>{{ state.newWords }} 词</b
                ><n-slider v-model:value="state.newWords" :min="0" :max="30" /></label>
              <p class="hint">修改后自动保存。</p>
            </section>
            <MaimemoPanel @import="importFromMaimemo" />
            <section class="card"><h2>AI 判题</h2><p>{{ aiConfigured ? 'AI 服务已配置。练习时可选择 AI 判题，结果需要自行确认。' : serviceAvailable ? 'AI 服务尚未配置。请在本地服务的环境变量中填写接口地址、模型和密钥。' : '未连接到本地服务。请先启动 LexiLab API。' }}</p></section>
            <section class="card">
              <h2>数据备份</h2>
              <p>
                学习数据保存在当前设备的浏览器中。换设备或清理浏览器前请导出备份。
              </p>
              <div class="actions">
                <n-button class="outline" @click="exportData">
                  导出 JSON 备份</n-button
                ><label class="button-label"
                  >恢复备份<input
                    type="file"
                    accept="application/json,.json"
                    @change="restore"
                /></label>
              </div>
            </section>
            <section class="card">
              <h2>安装与离线</h2>
              <p>
                首次加载后，可在支持的浏览器中安装应用，并离线使用基础练习。
              </p>
              <p class="hint">
                iOS Safari：分享 → 添加到主屏幕；Android Chrome 或桌面
                Chrome：浏览器菜单 → 安装应用。
              </p>
              <p class="hint">跨设备同步尚未接入。</p>
            </section>
          </div></template
        >
      </main>
    </div>
    <n-modal :show="!!modal" @update:show="value => { if (!value) modal = '' }">
      <div class="dialog card" role="dialog" aria-modal="true">
        <div class="section-title">
          <h2>
            {{
              modal === "edit"
                ? editIndex < 0
                  ? "新增词汇"
                  : "编辑词汇"
                : "批量导入"
            }}
          </h2>
          <n-button class="close" @click="modal = ''">×</n-button>
        </div>
        <template v-if="modal === 'edit'"
          ><form @submit.prevent="saveWord">
            <label>单词 <n-input v-model:value="form.word" required /></label
            ><label>释义 <n-input v-model:value="form.meaning" required /></label
            ><label>用法 <n-input v-model:value="form.usage" /></label
            ><label>常见搭配 <n-input v-model:value="form.collocation" /></label
            ><label>英文例句 <n-input v-model:value="form.example" /></label
            ><label>例句翻译 <n-input v-model:value="form.translation" /></label>
            <p v-if="notice" class="error">{{ notice }}</p>
            <div class="actions">
              <n-button attr-type="button" class="outline" @click="modal = ''">
                取消</n-button
              ><n-button attr-type="submit" class="primary">保存词汇</n-button>
            </div>
          </form></template
        ><template v-else
          ><p>每行输入一个词汇和释义，用逗号或制表符分隔。</p>
          <n-input v-model:value="importText" type="textarea" :rows="8" placeholder="example, 例子" />
          <div class="actions">
            <n-button class="outline" @click="modal = ''">取消</n-button
            ><n-button class="primary" @click="importWords">导入词汇</n-button>
          </div></template
        >
      </div>
    </n-modal>
  </div>
</template>

