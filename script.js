'use strict';

/* ============================================================
   СТОП·ФИШИНГ - логика интерактивного тренажёра
   Чистый JavaScript, без библиотек. Данные - в data.json.
   ============================================================ */

const STORAGE_KEY = 'stop-phishing-trainer-v1';
const STATE_VERSION = 1;
const VALID_STAGES = new Set(['start', 'pretest', 'pre-result', 'learn', 'train', 'remediation', 'posttest', 'results']);
const LETTERS = ['А', 'Б', 'В', 'Г', 'Д', 'Е'];

const TEST_CONFIG = {
  pretest: {
    stateKey: 'preTest',
    questionsKey: 'entryTest',
    eyebrow: 'Входной тест',
    title: 'Проверим стартовый уровень',
    subtitle: '10 вопросов о фишинге. Отвечайте честно - это не оценка, а точка отсчёта.',
    asideIcon: 'chart',
    asideTitle: 'Зачем это нужно',
    asideText: 'Входной тест показывает, что вы уже знаете. После обучения вы пройдёте другие 10 вопросов того же уровня и сравните результаты.'
  },
  posttest: {
    stateKey: 'postTest',
    questionsKey: 'finalTest',
    eyebrow: 'Итоговый тест',
    title: 'Проверим, чему вы научились',
    subtitle: '10 других вопросов того же уровня. Не спешите и проверяйте каждый признак.',
    asideIcon: 'spark',
    asideTitle: 'Сравнение результатов',
    asideText: 'Итоговый тест покажет прирост относительно входного. После него вы увидите баллы, ошибки по темам и рекомендации.'
  }
};

const CHANNEL_META = {
  email: { label: 'Письмо', icon: 'mail', css: 'email' },
  sms: { label: 'СМС', icon: 'phone', css: 'sms' },
  messenger: { label: 'Мессенджер', icon: 'message', css: 'messenger' },
  site: { label: 'Сайт', icon: 'globe', css: 'site' },
  qr: { label: 'QR-код', icon: 'qr', css: 'qr' }
};

const DIFFICULTY_META = {
  easy: { label: 'Лёгкий', modeHint: 'подсказка сразу' },
  medium: { label: 'Средний', modeHint: 'подсказка по кнопке' },
  hard: { label: 'Сложный', modeHint: 'без подсказок' }
};

const ICONS = {
  shield: '<path d="M12 3 19.5 6v5.2c0 4.8-3 8.5-7.5 10.2C7.5 19.7 4.5 16 4.5 11.2V6L12 3Z"/><path d="m8.8 11.8 2.2 2.2 4.2-4.6"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3.2 1.9"/>',
  link: '<path d="M10.2 13.8a4 4 0 0 0 5.7 0l2.4-2.4a4 4 0 0 0-5.7-5.7l-1.2 1.2"/><path d="M13.8 10.2a4 4 0 0 0-5.7 0l-2.4 2.4a4 4 0 0 0 5.7 5.7l1.2-1.2"/>',
  key: '<circle cx="8" cy="15" r="3.5"/><path d="m10.5 12.5 8.5-8.5M15.5 7.5l2.5 2.5M13 10l2.5 2.5"/>',
  user: '<circle cx="12" cy="8" r="3.5"/><path d="M4.5 20c.6-3.6 3.2-5.5 7.5-5.5s6.9 1.9 7.5 5.5"/>',
  gift: '<rect x="4" y="9" width="16" height="11" rx="2"/><path d="M12 9v11M4 13h16"/><path d="M8.4 9C6.7 7.4 6.7 4.6 9 4.5c1.8 0 2.4 2.7 3 4.5.6-1.8 1.2-4.5 3-4.5 2.3.1 2.3 2.9.6 4.5"/>',
  alert: '<path d="M12 4 3.5 19h17L12 4Z"/><path d="M12 9v4.5M12 17h.01"/>',
  external: '<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 13v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h4"/>',
  reply: '<path d="M9 14 4 9l5-5"/><path d="M4 9h9.5c4.1 0 6.5 2.6 6.5 6.5V18"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>',
  pause: '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
  lock: '<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  flag: '<path d="M5 21V4M5 5h11l-1.8 4L16 13H5"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8h.01"/>',
  check: '<path d="m5 12 4.5 4.5L19 7"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  download: '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',
  rotate: '<path d="M20 11a8 8 0 0 0-14.5-4M4 4v5h5M4 13a8 8 0 0 0 14.5 4M20 20v-5h-5"/>',
  book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15.5H6.5A2.5 2.5 0 0 0 4 21V5.5Z"/><path d="M4 18.5A2.5 2.5 0 0 1 6.5 16H20"/>',
  lightbulb: '<path d="M9 18h6M10 21h4"/><path d="M8.8 15.2A6 6 0 1 1 15.2 15.2c-.7.6-1.1 1.2-1.1 2.3h-4.2c0-1.1-.4-1.7-1.1-2.3Z"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3ZM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.2"/><path d="M11 18.5h2"/>',
  message: '<path d="M5 5h14a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 19 16h-7l-4.5 3.5V16H5a1.5 1.5 0 0 1-1.5-1.5v-8A1.5 1.5 0 0 1 5 5Z"/>',
  globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.2 2.3 3.3 5.2 3.3 8.5S14.2 18.2 12 20.5C9.8 18.2 8.7 15.3 8.7 12S9.8 5.8 12 3.5Z"/>',
  qr: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><path d="M14 14h2v2h-2zM18 14h2v4M14 18h4v2M18 20h2"/>'
};

let appData = null;
let appState = null;
let scenarioMap = new Map();
let actionMap = new Map();
let topicMap = new Map();
let toastTimer = null;
let storageOk = true;
let storageWarningShown = false;

const dom = {};

document.addEventListener('DOMContentLoaded', init);

/* ---------- Запуск ---------- */

async function init() {
  cacheDom();

  try {
    const response = await fetch('data.json', { cache: 'no-store' });
    if (!response.ok) {
      throw new Error('Не удалось загрузить data.json (HTTP ' + response.status + ')');
    }

    const data = await response.json();
    validateData(data);
    appData = data;
    buildLookups();

    const restored = restoreState();
    appState = restored.state;

    normalizeStateForApp();
    renderStaticContent();
    bindEvents();

    dom.loader.hidden = true;
    render();

    if (!storageOk) {
      showStorageWarning();
    } else if (restored.reset) {
      showToast('Сохранённый прогресс не подошёл - начинаем заново.');
    }
  } catch (error) {
    console.error('Ошибка запуска тренажёра:', error);
    dom.loader.hidden = true;
    dom.loadError.hidden = false;
  }
}

function cacheDom() {
  dom.loader = document.getElementById('app-loader');
  dom.loadError = document.getElementById('load-error');
  dom.screens = {};

  document.querySelectorAll('[data-screen]').forEach(function (section) {
    dom.screens[section.dataset.screen] = section;
  });

  dom.testEyebrow = document.getElementById('test-eyebrow');
  dom.testTitle = document.getElementById('test-title');
  dom.testSubtitle = document.getElementById('test-subtitle');
  dom.testProgressLabel = document.getElementById('test-progress-label');
  dom.testProgress = document.getElementById('test-progress');
  dom.testProgressBar = document.getElementById('test-progress-bar');
  dom.testQuestion = document.getElementById('test-question');
  dom.testSample = document.getElementById('test-sample');
  dom.testOptions = document.getElementById('test-options');
  dom.testNext = document.getElementById('test-next');
  dom.testAsideIcon = document.getElementById('test-aside-icon');
  dom.testAsideTitle = document.getElementById('test-aside-title');
  dom.testAsideText = document.getElementById('test-aside-text');

  dom.preResultContent = document.getElementById('pre-result-content');

  dom.learnRules = document.getElementById('learn-rules');
  dom.learnSteps = document.getElementById('learn-steps');
  dom.learnExtraNotes = document.getElementById('learn-extra-notes');
  dom.officialDomainsList = document.getElementById('official-domains-list');
  dom.officialDomainsNote = document.getElementById('official-domains-note');
  dom.randomOrder = document.getElementById('random-order');

  dom.trainEyebrow = document.getElementById('train-eyebrow');
  dom.trainTitle = document.getElementById('train-title');
  dom.trainSubtitle = document.getElementById('train-subtitle');
  dom.trainProgressLabel = document.getElementById('train-progress-label');
  dom.trainCorrect = document.getElementById('train-correct');
  dom.trainProgress = document.getElementById('train-progress');
  dom.trainProgressBar = document.getElementById('train-progress-bar');
  dom.trainModeLabel = document.getElementById('train-mode-label');
  dom.trainContent = document.getElementById('train-content');
  dom.stopRemediation = document.getElementById('stop-remediation');

  dom.resultsContent = document.getElementById('results-content');
  dom.toast = document.getElementById('toast');

  dom.difficultyInputs = Array.from(document.querySelectorAll('input[name="difficulty"]'));
}

function bindEvents() {
  document.addEventListener('click', handleClick);
  document.addEventListener('change', handleChange);
}

function handleClick(event) {
  const trigger = event.target.closest('[data-action]');
  if (!trigger) {
    return;
  }

  switch (trigger.dataset.action) {
    case 'start-session':
      startSession();
      break;
    case 'go-learn':
      goToLearning();
      break;
    case 'start-training':
      startTraining();
      break;
    case 'select-test-option':
      selectTestOption(Number(trigger.dataset.index));
      break;
    case 'test-next':
      goToNextTestQuestion();
      break;
    case 'select-training-action':
      selectTrainingAction(trigger.dataset.actionId);
      break;
    case 'training-next':
      goToNextTrainingScenario();
      break;
    case 'show-hint':
      showHint();
      break;
    case 'review-errors':
      startRemediation();
      break;
    case 'stop-remediation':
      stopRemediation();
      break;
    case 'download-result':
      downloadResults();
      break;
    case 'restart':
      restartSession();
      break;
    default:
      break;
  }
}

function handleChange(event) {
  const input = event.target;
  if (!(input instanceof HTMLInputElement) || !input.dataset.setting) {
    return;
  }

  if (input.name === 'difficulty' && Object.prototype.hasOwnProperty.call(DIFFICULTY_META, input.value)) {
    appState.settings.difficulty = input.value;
    saveState();
  } else if (input.name === 'randomOrder') {
    appState.settings.randomOrder = input.checked;
    saveState();
  }
}

/* ---------- Проверка данных ---------- */

function validateData(data) {
  if (!data || typeof data !== 'object') {
    throw new Error('data.json пуст или имеет неверный формат.');
  }

  if (!Array.isArray(data.topics) || data.topics.length !== 7) {
    throw new Error('В data.json должно быть 7 тем.');
  }
  if (!Array.isArray(data.actions) || data.actions.length !== 4) {
    throw new Error('В data.json должно быть 4 действия.');
  }
  if (!Array.isArray(data.scenarios) || data.scenarios.length !== 25) {
    throw new Error('В data.json должно быть 25 ситуаций.');
  }
  if (!Array.isArray(data.entryTest) || data.entryTest.length !== 10) {
    throw new Error('Входной тест должен содержать 10 вопросов.');
  }
  if (!Array.isArray(data.finalTest) || data.finalTest.length !== 10) {
    throw new Error('Итоговый тест должен содержать 10 вопросов.');
  }
  if (!data.learning || !Array.isArray(data.learning.rules) || !Array.isArray(data.learning.steps)) {
    throw new Error('Не заполнен обучающий блок.');
  }

  const topicIds = new Set(data.topics.map(function (topic) { return topic.id; }));
  const actionIds = new Set(data.actions.map(function (action) { return action.id; }));

  data.scenarios.forEach(function (scenario) {
    assert(isPlainObject(scenario), 'Ситуация должна быть объектом.');
    assert(typeof scenario.id === 'string' && scenario.id, 'У ситуации нет id.');
    assert(topicIds.has(scenario.topic), 'Неизвестная тема у ситуации ' + scenario.id + '.');
    assert(actionIds.has(scenario.correctAction), 'Неизвестное правильное действие у ситуации ' + scenario.id + '.');
    assert(Object.prototype.hasOwnProperty.call(CHANNEL_META, scenario.channel), 'Неизвестный канал у ситуации ' + scenario.id + '.');
    assert(Object.prototype.hasOwnProperty.call(DIFFICULTY_META, scenario.difficulty), 'Неизвестная сложность у ситуации ' + scenario.id + '.');
    assert(typeof scenario.isPhishing === 'boolean', 'Не указано, фишинг ли это: ' + scenario.id + '.');
    assert(typeof scenario.hint === 'string' && scenario.hint, 'Нет подсказки у ситуации ' + scenario.id + '.');
    assert(typeof scenario.explanation === 'string' && scenario.explanation, 'Нет объяснения у ситуации ' + scenario.id + '.');
    assert(Array.isArray(scenario.redFlags) && Array.isArray(scenario.greenFlags), 'Нет списка признаков у ситуации ' + scenario.id + '.');

    if (scenario.channel === 'email' || scenario.channel === 'sms' || scenario.channel === 'messenger') {
      assert(typeof scenario.senderName === 'string' && scenario.senderName, 'Нет отправителя у ситуации ' + scenario.id + '.');
    }

    if (scenario.channel === 'email') {
      assert(scenario.senderAddress && scenario.subject && scenario.body, 'Неполное письмо: ' + scenario.id + '.');
      assertExampleUrl(scenario.senderAddress, 'адрес отправителя ' + scenario.id);
    }

    if (scenario.channel === 'sms') {
      assert(scenario.body, 'Нет текста СМС: ' + scenario.id + '.');
    }

    if (scenario.channel === 'messenger') {
      assert(typeof scenario.platform === 'string' && scenario.platform, 'Не указан мессенджер: ' + scenario.id + '.');
      assert(Array.isArray(scenario.messages) && scenario.messages.length > 0, 'Нет сообщений: ' + scenario.id + '.');
    }

    if (scenario.channel === 'site') {
      assert(isPlainObject(scenario.site) && scenario.site.url && scenario.site.brand, 'Неполная страница: ' + scenario.id + '.');
      assertExampleUrl(scenario.site.url, 'адрес страницы ' + scenario.id);
      assert(Array.isArray(scenario.site.fields), 'Нет полей страницы: ' + scenario.id + '.');
    }

    if (scenario.channel === 'qr') {
      assert(isPlainObject(scenario.qr) && scenario.qr.title && scenario.qr.text, 'Неполное QR-объявление: ' + scenario.id + '.');
    }

    if (scenario.link) {
      assert(isPlainObject(scenario.link) && scenario.link.url, 'Неполная ссылка: ' + scenario.id + '.');
      assertExampleUrl(scenario.link.url, 'ссылка ' + scenario.id);
    }
  });

  const scenarioIds = new Set(data.scenarios.map(function (scenario) { return scenario.id; }));
  assert(scenarioIds.size === data.scenarios.length, 'ID ситуаций должны быть уникальными.');

  validateQuestions(data.entryTest, 'Входной тест', topicIds);
  validateQuestions(data.finalTest, 'Итоговый тест', topicIds);

  const allIds = data.scenarios.map(function (s) { return s.id; })
    .concat(data.entryTest.map(function (q) { return q.id; }))
    .concat(data.finalTest.map(function (q) { return q.id; }));
  assert(new Set(allIds).size === allIds.length, 'ID вопросов и ситуаций должны быть уникальными.');

  data.learning.officialDomains.forEach(function (item) {
    assert(item.brand && item.domain, 'Неполная запись официального домена.');
    assertExampleUrl('https://' + item.domain, 'домен ' + item.brand);
  });
}

function validateQuestions(questions, label, topicIds) {
  questions.forEach(function (question, index) {
    assert(isPlainObject(question), label + ': вопрос должен быть объектом.');
    assert(question.id && question.topic && question.question, label + ': неполный вопрос №' + (index + 1) + '.');
    assert(topicIds.has(question.topic), label + ': неизвестная тема в вопросе ' + question.id + '.');
    assert(Array.isArray(question.options) && question.options.length >= 2, label + ': мало вариантов ответа в вопросе ' + question.id + '.');
    assert(Number.isInteger(question.correct) && question.correct >= 0 && question.correct < question.options.length, label + ': неверный correct в вопросе ' + question.id + '.');
    assert(typeof question.explanation === 'string' && question.explanation, label + ': нет объяснения в вопросе ' + question.id + '.');

    if (question.sample) {
      assert(isPlainObject(question.sample) && question.sample.text, label + ': неполный пример в вопросе ' + question.id + '.');
      assert(Object.prototype.hasOwnProperty.call(CHANNEL_META, question.sample.channel), label + ': неизвестный канал в вопросе ' + question.id + '.');
    }

    if (question.sample && question.sample.link) {
      assertExampleUrl(question.sample.link.url, 'ссылка вопроса ' + question.id);
    }
  });
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message || 'Проверка данных не пройдена.');
  }
}

function assertExampleUrl(value, label) {
  assert(typeof value === 'string', 'Не указан адрес: ' + label + '.');
  const candidate = value.indexOf('://') === -1 ? 'https://' + value : value;
  let hostname;
  try {
    hostname = new URL(candidate).hostname;
  } catch (error) {
    throw new Error('Некорректный адрес (' + label + '): ' + value);
  }
  assert(hostname.endsWith('.example'), 'Адрес должен быть в учебной зоне .example (' + label + '): ' + value);
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function buildLookups() {
  scenarioMap = new Map(appData.scenarios.map(function (scenario) { return [scenario.id, scenario]; }));
  actionMap = new Map(appData.actions.map(function (action) { return [action.id, action]; }));
  topicMap = new Map(appData.topics.map(function (topic) { return [topic.id, topic]; }));
}

/* ---------- Состояние и localStorage ---------- */

function createTestState() {
  return { index: 0, answers: [], selected: null };
}

function createTrainingState() {
  return { order: [], index: 0, answers: [], selected: null, revealed: false, hintVisible: false };
}

function createFreshState() {
  return {
    version: STATE_VERSION,
    stage: 'start',
    settings: { difficulty: 'medium', randomOrder: false },
    preTest: createTestState(),
    training: createTrainingState(),
    remediation: createTrainingState(),
    postTest: createTestState(),
    startedAt: Date.now(),
    completedAt: null
  };
}

function saveState() {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
  } catch (error) {
    storageOk = false;
    showStorageWarning();
  }
}

function restoreState() {
  let raw = null;

  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch (error) {
    storageOk = false;
    return { state: createFreshState(), reset: false };
  }

  if (!raw) {
    return { state: createFreshState(), reset: false };
  }

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    return { state: createFreshState(), reset: true };
  }

  const restored = validateSavedState(parsed);
  if (!restored) {
    return { state: createFreshState(), reset: true };
  }

  return { state: restored, reset: false };
}

function validateSavedState(raw) {
  if (!isPlainObject(raw) || raw.version !== STATE_VERSION || !VALID_STAGES.has(raw.stage)) {
    return null;
  }

  const difficulty = raw.settings && Object.prototype.hasOwnProperty.call(DIFFICULTY_META, raw.settings.difficulty)
    ? raw.settings.difficulty
    : null;
  if (!difficulty) {
    return null;
  }

  const preTest = normalizeTestState(raw.preTest, appData.entryTest);
  const postTest = normalizeTestState(raw.postTest, appData.finalTest);
  const training = normalizeTrainingState(raw.training);
  const remediation = raw.remediation === null || raw.remediation === undefined
    ? createTrainingState()
    : normalizeTrainingState(raw.remediation, { allowPartial: true });

  if (!preTest || !postTest || !training || !remediation) {
    return null;
  }

  const stage = raw.stage;

  if (['pre-result', 'learn', 'train', 'remediation', 'posttest', 'results'].indexOf(stage) !== -1 && preTest.answers.length !== appData.entryTest.length) {
    return null;
  }
  if (['remediation', 'posttest', 'results'].indexOf(stage) !== -1 && training.order.length !== appData.scenarios.length) {
    return null;
  }
  if (stage === 'posttest' && (training.index !== appData.scenarios.length || training.answers.length !== appData.scenarios.length)) {
    return null;
  }
  if (stage === 'remediation') {
    const officialWrongIds = training.answers
      .filter(function (answer) { return !answer.correct; })
      .map(function (answer) { return answer.scenarioId; });
    if (training.index !== appData.scenarios.length || training.answers.length !== appData.scenarios.length) {
      return null;
    }
    if (postTest.answers.length !== appData.finalTest.length) {
      return null;
    }
    if (remediation.order.length === 0 || remediation.index >= remediation.order.length) {
      return null;
    }
    if (!remediation.order.every(function (id) { return officialWrongIds.indexOf(id) !== -1; })) {
      return null;
    }
  }
  if (stage === 'results' && (postTest.answers.length !== appData.finalTest.length || training.index !== appData.scenarios.length)) {
    return null;
  }
  if (stage === 'results' && training.answers.length !== appData.scenarios.length) {
    return null;
  }
  if (stage === 'posttest' && postTest.answers.length >= appData.finalTest.length) {
    return null;
  }

  return {
    version: STATE_VERSION,
    stage: stage,
    settings: {
      difficulty: difficulty,
      randomOrder: Boolean(raw.settings.randomOrder)
    },
    preTest: preTest,
    training: training,
    remediation: remediation,
    postTest: postTest,
    startedAt: Number.isFinite(raw.startedAt) ? raw.startedAt : Date.now(),
    completedAt: Number.isFinite(raw.completedAt) ? raw.completedAt : null
  };
}

function normalizeTestState(raw, questions) {
  if (!isPlainObject(raw)) {
    return null;
  }

  const index = raw.index;
  if (!Number.isInteger(index) || index < 0 || index > questions.length) {
    return null;
  }

  if (!Array.isArray(raw.answers) || raw.answers.length !== index) {
    return null;
  }

  const answers = raw.answers.slice();
  for (let i = 0; i < answers.length; i += 1) {
    if (!Number.isInteger(answers[i]) || answers[i] < 0 || answers[i] >= questions[i].options.length) {
      return null;
    }
  }

  let selected = raw.selected;
  if (index >= questions.length) {
    selected = null;
  } else if (selected === null || selected === undefined) {
    selected = null;
  } else if (!Number.isInteger(selected) || selected < 0 || selected >= questions[index].options.length) {
    return null;
  }

  return { index: index, answers: answers, selected: selected === undefined ? null : selected };
}

function normalizeTrainingState(raw, options) {
  const allowPartial = Boolean(options && options.allowPartial);

  if (!isPlainObject(raw)) {
    return createTrainingState();
  }

  const order = Array.isArray(raw.order) ? raw.order.slice() : [];
  const answers = Array.isArray(raw.answers) ? raw.answers : null;
  if (!answers) {
    return null;
  }

  if (order.length === 0) {
    if (answers.length !== 0) {
      return null;
    }
    return {
      order: [],
      index: 0,
      answers: [],
      selected: null,
      revealed: false,
      hintVisible: Boolean(raw.hintVisible)
    };
  }

  if (!allowPartial && order.length !== appData.scenarios.length) {
    return null;
  }
  if (allowPartial && order.length > appData.scenarios.length) {
    return null;
  }
  if (new Set(order).size !== order.length || !order.every(function (id) { return scenarioMap.has(id); })) {
    return null;
  }

  const index = raw.index;
  if (!Number.isInteger(index) || index < 0 || index > order.length) {
    return null;
  }

  if (!Number.isInteger(raw.selected) && raw.selected !== null && raw.selected !== undefined) {
    return null;
  }

  const revealed = Boolean(raw.revealed);
  if (revealed) {
    if (index >= order.length || answers.length !== index + 1) {
      return null;
    }
  } else if (answers.length !== index) {
    return null;
  }

  const normalizedAnswers = [];
  for (let i = 0; i < answers.length; i += 1) {
    const answer = answers[i];
    const scenario = scenarioMap.get(order[i]);
    if (!isPlainObject(answer) || !scenario) {
      return null;
    }
    if (answer.scenarioId !== scenario.id) {
      return null;
    }
    if (typeof answer.selected !== 'string' || !actionMap.has(answer.selected)) {
      return null;
    }
    if (answer.correct !== (answer.selected === scenario.correctAction)) {
      return null;
    }
    normalizedAnswers.push({
      scenarioId: answer.scenarioId,
      selected: answer.selected,
      correct: answer.correct
    });
  }

  let selected = raw.selected === undefined ? null : raw.selected;
  if (revealed) {
    const last = normalizedAnswers[normalizedAnswers.length - 1];
    if (!last || selected !== last.selected) {
      return null;
    }
  } else if (selected !== null) {
    return null;
  }

  return {
    order: order,
    index: index,
    answers: normalizedAnswers,
    selected: selected,
    revealed: revealed,
    hintVisible: Boolean(raw.hintVisible)
  };
}

function normalizeStateForApp() {
  if (!appState || !appData) {
    return;
  }

  if (appState.stage === 'pretest' && appState.preTest.index >= appData.entryTest.length) {
    appState.stage = 'pre-result';
    appState.preTest.selected = null;
  }

  if (appState.stage === 'posttest' && appState.postTest.index >= appData.finalTest.length) {
    appState.stage = 'results';
    appState.postTest.selected = null;
    appState.completedAt = appState.completedAt || Date.now();
  }
}

/* ---------- Общие помощники ---------- */

function iconSvg(name) {
  const path = ICONS[name] || ICONS.info;
  return '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + path + '</svg>';
}

function escapeHtml(value) {
  return String(value === null || value === undefined ? '' : value).replace(/[&<>"']/g, function (character) {
    return {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[character];
  });
}

function getInitials(name) {
  const letters = String(name || '').trim().match(/[A-Za-zА-Яа-яЁё0-9]/);
  return letters ? letters[0].toUpperCase() : '?';
}

function brandTone(name) {
  const text = String(name || '').toLowerCase();
  if (text.indexOf('сбер') !== -1) {
    return '';
  }
  if (text.indexOf('т-банк') !== -1 || text.indexOf('т банк') !== -1) {
    return 'avatar--amber';
  }
  if (text.indexOf('втб') !== -1) {
    return 'avatar--blue';
  }
  if (text.indexOf('госуслуг') !== -1) {
    return 'avatar--blue';
  }
  if (text.indexOf('почта') !== -1) {
    return 'avatar--blue';
  }
  if (text.indexOf('cdek') !== -1 || text.indexOf('сдэк') !== -1) {
    return 'avatar--teal';
  }
  if (text.indexOf('wildberries') !== -1 || text.indexOf('wb') !== -1) {
    return 'avatar--purple';
  }
  if (text.indexOf('ozon') !== -1) {
    return 'avatar--blue';
  }
  return ['', 'avatar--blue', 'avatar--purple', 'avatar--amber', 'avatar--teal'][hashString(String(name || '')) % 5];
}

function hashString(value) {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function pluralize(count, one, few, many) {
  const lastTwo = count % 100;
  const lastOne = count % 10;
  if (lastTwo >= 11 && lastTwo <= 14) {
    return many;
  }
  if (lastOne === 1) {
    return one;
  }
  if (lastOne >= 2 && lastOne <= 4) {
    return few;
  }
  return many;
}

function formatSigned(value) {
  if (value > 0) {
    return '+' + value;
  }
  if (value < 0) {
    return '-' + Math.abs(value);
  }
  return '0';
}

function prefersReducedMotion() {
  return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function scrollToTop() {
  window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
}

function showToast(message) {
  if (!dom.toast) {
    return;
  }
  dom.toast.textContent = message;
  dom.toast.hidden = false;
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(function () {
    dom.toast.hidden = true;
  }, 3800);
}

function showStorageWarning() {
  if (storageWarningShown) {
    return;
  }
  storageWarningShown = true;
  showToast('Браузер запретил localStorage: прогресс не сохранится после перезагрузки страницы.');
}

/* ---------- Переходы и действия ---------- */

function startSession() {
  appState = createFreshState();
  appState.stage = 'pretest';
  saveState();
  render();
  scrollToTop();
}

function goToLearning() {
  if (appState.stage !== 'pre-result') {
    return;
  }
  appState.stage = 'learn';
  saveState();
  render();
  scrollToTop();
}

function goToNextTestQuestion() {
  const config = getActiveTestConfig();
  if (!config) {
    return;
  }

  const test = appState[config.stateKey];
  const questions = appData[config.questionsKey];
  if (!Number.isInteger(test.selected)) {
    return;
  }

  test.answers.push(test.selected);
  test.selected = null;
  test.index += 1;

  if (test.index >= questions.length) {
    if (appState.stage === 'pretest') {
      appState.stage = 'pre-result';
    } else {
      appState.stage = 'results';
      appState.completedAt = Date.now();
    }
  }

  saveState();
  render();
  scrollToTop();
}

function selectTestOption(index) {
  const config = getActiveTestConfig();
  if (!config) {
    return;
  }

  const test = appState[config.stateKey];
  const questions = appData[config.questionsKey];

  if (!Number.isInteger(index) || index < 0 || index >= questions[test.index].options.length) {
    return;
  }

  test.selected = index;
  saveState();
  syncTestOptionButtons();
}

function startTraining() {
  if (appState.stage !== 'learn') {
    return;
  }

  appState.training = {
    order: buildTrainingOrder(),
    index: 0,
    answers: [],
    selected: null,
    revealed: false,
    hintVisible: false
  };
  appState.stage = 'train';
  saveState();
  render();
  scrollToTop();
}

function buildTrainingOrder() {
  let list = appData.scenarios.slice();

  if (appState.settings.difficulty === 'easy' && !appState.settings.randomOrder) {
    const rank = { easy: 0, medium: 1, hard: 2 };
    list.sort(function (a, b) {
      return rank[a.difficulty] - rank[b.difficulty];
    });
  }

  if (appState.settings.randomOrder) {
    for (let i = list.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const temporary = list[i];
      list[i] = list[j];
      list[j] = temporary;
    }
  }

  return list.map(function (scenario) { return scenario.id; });
}

function showHint() {
  if (!isTrainingStage() || getActiveTrainingState().revealed || appState.settings.difficulty !== 'medium') {
    return;
  }
  getActiveTrainingState().hintVisible = true;
  saveState();
  render();
}

function selectTrainingAction(actionId) {
  if (!isTrainingStage() || getActiveTrainingState().revealed) {
    return;
  }

  const scenario = getCurrentTrainingScenario();
  if (!scenario || !actionMap.has(actionId)) {
    return;
  }

  const activeTraining = getActiveTrainingState();
  activeTraining.selected = actionId;
  activeTraining.revealed = true;
  activeTraining.answers.push({
    scenarioId: scenario.id,
    selected: actionId,
    correct: actionId === scenario.correctAction
  });

  saveState();
  render();

  window.requestAnimationFrame(function () {
    const feedback = document.getElementById('training-feedback');
    if (!feedback) {
      return;
    }
    feedback.focus({ preventScroll: true });
    feedback.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'center' });
  });
}

function goToNextTrainingScenario() {
  if (!isTrainingStage() || !getActiveTrainingState().revealed) {
    return;
  }

  const activeTraining = getActiveTrainingState();
  const isRemediation = appState.stage === 'remediation';

  activeTraining.index += 1;
  activeTraining.selected = null;
  activeTraining.revealed = false;
  activeTraining.hintVisible = false;

  if (isRemediation && activeTraining.index >= activeTraining.order.length) {
    appState.stage = 'results';
    saveState();
    render();
    scrollToTop();
    showToast('Работа над ошибками завершена. Итоговые баллы не изменились.');
    return;
  }

  if (!isRemediation && activeTraining.index >= activeTraining.order.length) {
    appState.stage = 'posttest';
    appState.postTest = createTestState();
  }

  saveState();
  render();
  scrollToTop();
}

function startRemediation() {
  if (appState.stage !== 'results') {
    return;
  }

  const wrongIds = appState.training.answers
    .filter(function (answer) { return !answer.correct; })
    .map(function (answer) { return answer.scenarioId; });

  if (wrongIds.length === 0) {
    showToast('В тренажёре нет ошибок, которые нужно повторить.');
    return;
  }

  appState.remediation = {
    order: wrongIds,
    index: 0,
    answers: [],
    selected: null,
    revealed: false,
    hintVisible: false
  };
  appState.stage = 'remediation';
  saveState();
  render();
  scrollToTop();
}

function stopRemediation() {
  if (appState.stage !== 'remediation') {
    return;
  }
  appState.stage = 'results';
  saveState();
  render();
  scrollToTop();
}

function downloadResults() {
  if (appState.stage !== 'results') {
    return;
  }

  const pre = scoreTest('preTest', appData.entryTest);
  const post = scoreTest('postTest', appData.finalTest);
  const diff = post.percent - pre.percent;
  const relative = pre.percent > 0 ? Math.round((diff / pre.percent) * 100) : null;
  const trainingAnswers = appState.training.answers;
  const trainingCorrect = trainingAnswers.reduce(function (total, answer) {
    return total + (answer.correct ? 1 : 0);
  }, 0);
  const trainingWrong = trainingAnswers.filter(function (answer) { return !answer.correct; }).length;

  const topicCounts = appData.topics.map(function (topic) {
    let count = 0;
    trainingAnswers.forEach(function (answer) {
      if (answer.correct) {
        return;
      }
      const scenario = scenarioMap.get(answer.scenarioId);
      if (scenario && scenario.topic === topic.id) {
        count += 1;
      }
    });
    appData.finalTest.forEach(function (question, index) {
      if (question.topic === topic.id && appState.postTest.answers[index] !== question.correct) {
        count += 1;
      }
    });
    return { topic: topic, count: count };
  });

  const rankedTopics = topicCounts
    .filter(function (item) { return item.count > 0; })
    .sort(function (a, b) { return b.count - a.count; });

  const finalWrong = [];
  appData.finalTest.forEach(function (question, index) {
    const selected = appState.postTest.answers[index];
    if (selected !== question.correct) {
      finalWrong.push({ question: question, selected: selected });
    }
  });

  const lines = [];
  lines.push('СТОП·ФИШИНГ - результат прохождения');
  lines.push('Дата: ' + new Date(appState.completedAt || Date.now()).toLocaleString('ru-RU'));
  lines.push('');
  lines.push('Участник: ______________________________');
  lines.push('');
  lines.push('Входной тест: ' + pre.correct + ' из ' + pre.total + ' (' + pre.percent + '%)');
  lines.push('Итоговый тест: ' + post.correct + ' из ' + post.total + ' (' + post.percent + '%)');
  lines.push('Прирост: ' + formatSigned(diff) + ' п.п.');
  if (relative !== null) {
    if (diff > 0) {
      lines.push('Относительный прирост: ' + formatSigned(relative) + '%');
    } else if (diff < 0) {
      lines.push('Относительное снижение: ' + formatSigned(relative) + '%');
    } else {
      lines.push('Относительный прирост: 0%');
    }
  } else {
    lines.push('Относительный показатель не определяется: на входе 0%.');
  }
  lines.push('Тренажёр: ' + trainingCorrect + ' из ' + trainingAnswers.length + ' верно');
  lines.push('Ошибок в тренажёре: ' + trainingWrong);
  lines.push('');
  lines.push('Ошибки по темам (тренажёр + итоговый тест):');
  if (rankedTopics.length === 0) {
    lines.push('  ошибок нет');
  } else {
    rankedTopics.forEach(function (item) {
      lines.push('  - ' + item.topic.title + ': ' + item.count);
    });
  }
  lines.push('');
  lines.push('Что повторить:');
  if (rankedTopics.length === 0) {
    lines.push('  ошибок нет; повторяйте правила время от времени');
  } else {
    rankedTopics.slice(0, 3).forEach(function (item) {
      lines.push('  - ' + item.topic.title + ': ' + item.topic.recommendation);
    });
  }
  lines.push('');
  lines.push('Ошибки итогового теста:');
  if (finalWrong.length === 0) {
    lines.push('  ошибок нет');
  } else {
    finalWrong.forEach(function (item, index) {
      const selectedText = Number.isInteger(item.selected) && item.question.options[item.selected] !== undefined
        ? item.question.options[item.selected]
        : 'нет ответа';
      lines.push('  ' + (index + 1) + '. ' + item.question.question);
      lines.push('     Ваш ответ: ' + selectedText);
      lines.push('     Правильно: ' + item.question.options[item.question.correct]);
      lines.push('     ' + item.question.explanation);
    });
  }
  lines.push('');
  lines.push('Файл сформирован локально в браузере. Данные никуда не отправлялись.');

  const now = new Date();
  const datePart = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0')
  ].join('-');
  const blob = new Blob(['\uFEFF' + lines.join('\r\n') + '\r\n'], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'stop-phishing-result-' + datePart + '.txt';
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(function () {
    URL.revokeObjectURL(url);
  }, 1000);
  showToast('Результат скачан в текстовый файл.');
}

function restartSession() {
  const confirmed = window.confirm('Начать заново? Текущие результаты будут заменены.');
  if (!confirmed) {
    return;
  }

  appState = createFreshState();
  saveState();
  render();
  scrollToTop();
}

/* ---------- Рендер статичных блоков ---------- */

function renderStaticContent() {
  dom.learnRules.innerHTML = appData.learning.rules.map(function (rule, index) {
    return '<article class="rule-card">' +
      '<div class="rule-card__top">' +
        '<span class="rule-card__icon">' + iconSvg(rule.icon) + '</span>' +
        '<span class="rule-card__num">' + String(index + 1).padStart(2, '0') + '</span>' +
      '</div>' +
      '<h3>' + escapeHtml(rule.title) + '</h3>' +
      '<p>' + escapeHtml(rule.text) + '</p>' +
    '</article>';
  }).join('');

  dom.learnSteps.innerHTML = appData.learning.steps.map(function (step, index) {
    return '<article class="step-card">' +
      '<div class="step-card__top">' +
        '<span class="step-card__icon">' + iconSvg(step.icon) + '</span>' +
        '<span class="step-card__num">' + String(index + 1).padStart(2, '0') + '</span>' +
      '</div>' +
      '<h3>' + escapeHtml(step.title) + '</h3>' +
      '<p>' + escapeHtml(step.text) + '</p>' +
    '</article>';
  }).join('');

  dom.officialDomainsList.innerHTML = appData.learning.officialDomains.map(function (item) {
    return '<div class="domain-item">' +
      '<strong>' + escapeHtml(item.brand) + '</strong>' +
      '<code>' + escapeHtml(item.domain) + '</code>' +
    '</div>';
  }).join('');

  dom.officialDomainsNote.textContent = appData.learning.officialDomainsNote;

  const noteIcons = ['qr', 'lock', 'pause'];
  dom.learnExtraNotes.innerHTML = appData.learning.extraNotes.map(function (note, index) {
    return '<article class="extra-note">' +
      '<span class="extra-note__icon">' + iconSvg(noteIcons[index] || 'info') + '</span>' +
      '<p>' + escapeHtml(note) + '</p>' +
    '</article>';
  }).join('');
}

/* ---------- Рендер экранов ---------- */

function render() {
  if (!appState || !appData) {
    return;
  }

  const screenKey = getScreenKey(appState.stage);
  Object.keys(dom.screens).forEach(function (key) {
    dom.screens[key].hidden = key !== screenKey;
  });

  if (appState.stage === 'pretest' || appState.stage === 'posttest') {
    renderTest();
  } else if (appState.stage === 'pre-result') {
    renderPreResult();
  } else if (appState.stage === 'learn') {
    syncLearningSettings();
  } else if (appState.stage === 'train' || appState.stage === 'remediation') {
    renderTraining();
  } else if (appState.stage === 'results') {
    renderResults();
  }
}

function getScreenKey(stage) {
  if (stage === 'pretest' || stage === 'posttest') {
    return 'test';
  }
  if (stage === 'remediation') {
    return 'train';
  }
  return stage;
}

function getActiveTestConfig() {
  if (appState.stage === 'pretest') {
    return TEST_CONFIG.pretest;
  }
  if (appState.stage === 'posttest') {
    return TEST_CONFIG.posttest;
  }
  return null;
}

function syncLearningSettings() {
  dom.difficultyInputs.forEach(function (input) {
    input.checked = input.value === appState.settings.difficulty;
  });
  dom.randomOrder.checked = Boolean(appState.settings.randomOrder);
}

/* ---------- Тесты ---------- */

function renderTest() {
  const config = getActiveTestConfig();
  if (!config) {
    return;
  }

  const questions = appData[config.questionsKey];
  const test = appState[config.stateKey];

  if (test.index >= questions.length) {
    return;
  }

  const question = questions[test.index];

  dom.testEyebrow.textContent = config.eyebrow;
  dom.testTitle.textContent = config.title;
  dom.testSubtitle.textContent = config.subtitle;
  dom.testProgressLabel.textContent = 'Вопрос ' + (test.index + 1) + ' из ' + questions.length;

  const progress = Math.round(((test.index + 1) / questions.length) * 100);
  dom.testProgressBar.style.width = progress + '%';
  dom.testProgress.setAttribute('aria-valuenow', String(progress));

  dom.testQuestion.textContent = question.question;
  dom.testSample.innerHTML = renderTestSample(question.sample);
  dom.testOptions.innerHTML = question.options.map(function (option, index) {
    const selected = test.selected === index;
    return '<button type="button" class="test-option' + (selected ? ' is-selected' : '') + '" data-action="select-test-option" data-index="' + index + '" aria-pressed="' + (selected ? 'true' : 'false') + '">' +
      '<span class="test-option__marker" aria-hidden="true">' + (LETTERS[index] || String(index + 1)) + '</span>' +
      '<span class="test-option__text">' + escapeHtml(option) + '</span>' +
    '</button>';
  }).join('');

  dom.testNext.textContent = test.index === questions.length - 1 ? 'Завершить тест' : 'Далее';
  dom.testNext.disabled = test.selected === null;

  dom.testAsideIcon.innerHTML = iconSvg(config.asideIcon);
  dom.testAsideTitle.textContent = config.asideTitle;
  dom.testAsideText.textContent = config.asideText;
}

function renderTestSample(sample) {
  if (!sample) {
    return '';
  }

  const meta = CHANNEL_META[sample.channel] || CHANNEL_META.email;
  const subject = sample.subject
    ? '<div class="test-sample__subject">' + escapeHtml(sample.subject) + '</div>'
    : '';
  const from = sample.from
    ? '<span class="test-sample__from">' + escapeHtml(sample.from) + '</span>'
    : '';
  const text = sample.text
    ? '<p class="test-sample__text">' + escapeHtml(sample.text) + '</p>'
    : '';

  return '<div class="test-sample test-sample--' + meta.css + '">' +
    '<div class="test-sample__head">' +
      '<span class="channel-chip channel-chip--' + meta.css + '">' + iconSvg(meta.icon) + ' ' + meta.label + '</span>' +
      from +
    '</div>' +
    subject +
    text +
    (sample.link ? renderFakeLink(sample.link) : '') +
  '</div>';
}

function syncTestOptionButtons() {
  const config = getActiveTestConfig();
  if (!config) {
    return;
  }

  const selected = appState[config.stateKey].selected;
  dom.testOptions.querySelectorAll('.test-option').forEach(function (button) {
    const isSelected = Number(button.dataset.index) === selected;
    button.classList.toggle('is-selected', isSelected);
    button.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
  });

  dom.testNext.disabled = selected === null;
}

function scoreTest(testKey, questions) {
  const answers = appState[testKey].answers;
  const correct = questions.reduce(function (total, question, index) {
    return total + (answers[index] === question.correct ? 1 : 0);
  }, 0);
  return {
    correct: correct,
    total: questions.length,
    percent: Math.round((correct / questions.length) * 100)
  };
}

/* ---------- Экран после входного теста ---------- */

function renderPreResult() {
  const result = scoreTest('preTest', appData.entryTest);

  dom.preResultContent.innerHTML = '<div class="result-screen">' +
    '<div class="result-screen__ring">' +
      '<div class="score-ring" style="--value:' + result.percent + '" role="img" aria-label="Результат входного теста: ' + result.percent + ' процентов">' +
        '<span class="score-ring__value">' + result.percent + '%</span>' +
      '</div>' +
    '</div>' +
    '<span class="eyebrow">Входной тест пройден</span>' +
    '<h1>Ваша стартовая точка - ' + result.percent + '%</h1>' +
    '<p class="result-screen__lead">Вы ответили верно на ' + result.correct + ' из ' + result.total + '. Это не оценка, а точка отсчёта: сейчас вы изучите признаки фишинга, потренируетесь на 25 ситуациях и пройдёте итоговый тест.</p>' +
    '<div class="result-screen__stats">' +
      '<div class="mini-stat"><strong>' + result.correct + ' из ' + result.total + '</strong><span>верных ответов</span></div>' +
      '<div class="mini-stat"><strong>25</strong><span>учебных ситуаций впереди</span></div>' +
    '</div>' +
    '<div class="result-screen__next">' +
      '<button class="btn btn--primary btn--lg" type="button" data-action="go-learn">Перейти к обучению ' + iconSvg('arrow') + '</button>' +
      '<small>Результат уже сохранён в этом браузере</small>' +
    '</div>' +
  '</div>';
}

/* ---------- Тренажёр ---------- */

function isTrainingStage() {
  return appState.stage === 'train' || appState.stage === 'remediation';
}

function getActiveTrainingState() {
  return appState.stage === 'remediation' ? appState.remediation : appState.training;
}

function getCurrentTrainingScenario() {
  const activeTraining = getActiveTrainingState();
  const id = activeTraining.order[activeTraining.index];
  return scenarioMap.get(id) || null;
}

function renderTraining() {
  const activeTraining = getActiveTrainingState();
  const isRemediation = appState.stage === 'remediation';
  const order = activeTraining.order;
  const total = order.length;
  const scenario = getCurrentTrainingScenario();

  if (!scenario || total === 0) {
    appState.stage = isRemediation ? 'results' : 'learn';
    saveState();
    render();
    return;
  }

  const index = activeTraining.index;
  const correctCount = activeTraining.answers.reduce(function (totalCorrect, answer) {
    return totalCorrect + (answer.correct ? 1 : 0);
  }, 0);
  const difficulty = DIFFICULTY_META[appState.settings.difficulty] || DIFFICULTY_META.medium;
  const channel = getChannelMeta(scenario);
  const isLast = index === total - 1;
  const hintMarkup = renderHintControl(scenario);
  const actionMarkup = renderActionButtons(scenario);
  const feedbackMarkup = activeTraining.revealed
    ? renderFeedback(scenario, activeTraining.answers[activeTraining.answers.length - 1], isLast, isRemediation)
    : '';
  const progress = Math.round(((index + 1) / total) * 100);

  dom.trainEyebrow.textContent = isRemediation ? 'Повторение' : 'Практика';
  dom.trainTitle.textContent = isRemediation ? 'Работа над ошибками' : 'Найдите мошенника';
  dom.trainSubtitle.textContent = isRemediation
    ? 'Только ситуации, где вы ошиблись. Это дополнительная практика, итоговые баллы не меняются.'
    : 'Внимательно прочитайте сообщение и выберите действие. После выбора появится разбор.';
  dom.stopRemediation.hidden = !isRemediation;

  dom.trainProgressLabel.textContent = (index + 1) + ' из ' + total;
  dom.trainCorrect.textContent = String(correctCount);
  dom.trainProgressBar.style.width = progress + '%';
  dom.trainProgress.setAttribute('aria-valuenow', String(progress));
  dom.trainModeLabel.textContent = isRemediation
    ? 'Повторение · ' + difficulty.label + ' · ' + difficulty.modeHint
    : 'Режим: ' + difficulty.label + ' · ' + difficulty.modeHint;

  dom.trainContent.innerHTML = '<article class="scenario-card">' +
    '<div class="scenario-card__top">' +
      '<span class="channel-chip channel-chip--' + channel.css + '">' + iconSvg(channel.icon) + ' ' + escapeHtml(channel.label) + '</span>' +
      '<span class="demo-chip">' + difficulty.label + ' · учебный пример</span>' +
      (isRemediation ? '<span class="demo-chip">Повторение</span>' : '') +
    '</div>' +
    '<div class="scenario-visual">' + renderScenarioVisual(scenario) + '</div>' +
    '<h2 class="scenario-question">Что вы сделаете?</h2>' +
    hintMarkup +
    '<div class="action-grid" role="group" aria-label="Варианты действий">' +
      actionMarkup +
    '</div>' +
    feedbackMarkup +
  '</article>';
}

function getChannelMeta(scenario) {
  const meta = CHANNEL_META[scenario.channel] || CHANNEL_META.email;
  if (scenario.channel === 'messenger' && scenario.platform) {
    return { label: scenario.platform, icon: meta.icon, css: meta.css };
  }
  return meta;
}

function renderHintControl(scenario) {
  const activeTraining = getActiveTrainingState();

  if (activeTraining.revealed) {
    return '';
  }

  const difficulty = appState.settings.difficulty;

  if (difficulty === 'easy') {
    return renderHintPanel(scenario.hint);
  }

  if (difficulty === 'medium') {
    if (activeTraining.hintVisible) {
      return renderHintPanel(scenario.hint);
    }
    return '<div class="hint-row"><button class="btn btn--ghost" type="button" data-action="show-hint">' + iconSvg('lightbulb') + ' Показать подсказку</button></div>';
  }

  return '<div class="hint-row"><div class="hint-locked">В сложном режиме подсказки отключены.</div></div>';
}

function renderHintPanel(text) {
  return '<div class="hint-row"><div class="hint-panel">' +
    iconSvg('lightbulb') +
    '<div><strong>Подсказка</strong><p>' + escapeHtml(text) + '</p></div>' +
  '</div></div>';
}

function renderActionButtons(scenario) {
  const activeTraining = getActiveTrainingState();
  const revealed = activeTraining.revealed;
  const selected = activeTraining.selected;
  const correctId = scenario.correctAction;

  return appData.actions.map(function (action) {
    let stateClass = '';
    if (revealed) {
      if (action.id === correctId) {
        stateClass = ' is-correct';
      } else if (action.id === selected) {
        stateClass = ' is-wrong';
      } else {
        stateClass = ' is-muted';
      }
    }

    const disabled = revealed ? ' disabled' : '';

    return '<button type="button" class="action-card' + stateClass + '" data-action="select-training-action" data-action-id="' + escapeHtml(action.id) + '"' + disabled + '>' +
      '<span class="action-card__icon">' + iconSvg(action.icon) + '</span>' +
      '<span class="action-card__copy">' +
        '<strong>' + escapeHtml(action.label) + '</strong>' +
        '<small>' + escapeHtml(action.description) + '</small>' +
      '</span>' +
    '</button>';
  }).join('');
}

function renderFeedback(scenario, answer, isLast, isRemediation) {
  const correct = Boolean(answer && answer.correct);
  const selectedAction = answer ? actionMap.get(answer.selected) : null;
  const correctAction = actionMap.get(scenario.correctAction);
  const topic = topicMap.get(scenario.topic) || { title: '', icon: 'info' };
  const flags = scenario.isPhishing ? scenario.redFlags : scenario.greenFlags;
  const flagsTitle = scenario.isPhishing ? 'Красные флаги' : 'Почему это безопасно';
  const title = scenario.isPhishing
    ? (correct ? 'Вы распознали фишинг.' : 'Это фишинг.')
    : (correct ? 'Это безопасное сообщение.' : 'Это было безопасное сообщение.');

  const selectedLine = !correct && selectedAction
    ? '<p class="feedback__answer"><strong>Вы выбрали:</strong> ' + escapeHtml(selectedAction.label) + '. <strong>Правильно:</strong> ' + escapeHtml(correctAction.label) + '.</p>'
    : '<p class="feedback__answer"><strong>Правильное действие:</strong> ' + escapeHtml(correctAction.label) + '.</p>';

  return '<div class="feedback feedback--' + (correct ? 'correct' : 'wrong') + '" id="training-feedback" tabindex="-1" aria-live="polite">' +
    '<div class="feedback__head">' +
      '<span class="feedback__icon">' + iconSvg(correct ? 'check' : 'x') + '</span>' +
      '<div>' +
        '<span class="feedback__eyebrow">' + (correct ? 'Верно' : 'Ошибка') + '</span>' +
        '<h3>' + escapeHtml(title) + '</h3>' +
      '</div>' +
    '</div>' +
    '<div class="feedback__meta">' +
      '<span class="topic-chip">' + iconSvg(topic.icon) + ' Тема: ' + escapeHtml(topic.title) + '</span>' +
      '<span class="topic-chip">' + (scenario.isPhishing ? 'Фишинг' : 'Безопасное сообщение') + '</span>' +
    '</div>' +
    selectedLine +
    '<p class="feedback__explanation">' + escapeHtml(scenario.explanation) + '</p>' +
    '<div class="feedback__flags">' +
      '<h4>' + flagsTitle + '</h4>' +
      '<ul class="flag-list' + (scenario.isPhishing ? '' : ' flag-list--safe') + '">' +
        flags.map(function (flag) {
          return '<li>' + escapeHtml(flag) + '</li>';
        }).join('') +
      '</ul>' +
    '</div>' +
    '<div class="feedback__actions">' +
      '<button class="btn btn--primary" type="button" data-action="training-next">' +
        (isLast ? (isRemediation ? 'К итогам' : 'К итоговому тесту') : 'Следующая ситуация') + ' ' + iconSvg('arrow') +
      '</button>' +
    '</div>' +
  '</div>';
}

/* ---------- Визуализация ситуаций ---------- */

function renderFakeLink(link) {
  if (!link) {
    return '';
  }

  return '<span class="fake-link">' +
    '<span class="fake-link__label">' + iconSvg('external') + ' ' + escapeHtml(link.label || 'Открыть ссылку') + '</span>' +
    '<span class="fake-link__url">' + escapeHtml(link.url) + '</span>' +
  '</span>';
}

function renderScenarioVisual(scenario) {
  switch (scenario.channel) {
    case 'email':
      return renderEmailScenario(scenario);
    case 'sms':
      return renderSmsScenario(scenario);
    case 'messenger':
      return renderMessengerScenario(scenario);
    case 'site':
      return renderSiteScenario(scenario);
    case 'qr':
      return renderQrScenario(scenario);
    default:
      return '';
  }
}

function renderEmailScenario(scenario) {
  const tone = brandTone(scenario.senderName);

  return '<div class="msg-surface msg-surface--email">' +
    '<div class="msg-head">' +
      '<span class="avatar ' + tone + '">' + escapeHtml(getInitials(scenario.senderName)) + '</span>' +
      '<div class="msg-who">' +
        '<strong>' + escapeHtml(scenario.senderName) + '</strong>' +
        '<span>' + escapeHtml(scenario.senderAddress || '') + '</span>' +
      '</div>' +
      '<span class="msg-date">' + escapeHtml(scenario.date || '') + '</span>' +
    '</div>' +
    '<div class="email-subject">' + escapeHtml(scenario.subject || '') + '</div>' +
    '<p class="email-body">' + escapeHtml(scenario.body || '') + '</p>' +
    renderFakeLink(scenario.link) +
  '</div>';
}

function renderSmsScenario(scenario) {
  const tone = brandTone(scenario.senderName);

  return '<div class="msg-surface msg-surface--sms">' +
    '<div class="msg-head">' +
      '<span class="avatar ' + tone + '">' + escapeHtml(getInitials(scenario.senderName)) + '</span>' +
      '<div class="msg-who">' +
        '<strong>' + escapeHtml(scenario.senderName) + '</strong>' +
      '</div>' +
      '<span class="msg-date">' + escapeHtml(scenario.date || '') + '</span>' +
    '</div>' +
    '<div class="sms-bubble">' +
      '<p class="sms-body">' + escapeHtml(scenario.body || '') + '</p>' +
      renderFakeLink(scenario.link) +
    '</div>' +
  '</div>';
}

function renderMessengerScenario(scenario) {
  const platform = scenario.platform || 'Мессенджер';
  const platformTone = platform === 'MAX' ? 'avatar--teal' : 'avatar--blue';

  return '<div class="msg-surface msg-surface--messenger">' +
    '<div class="chat-head">' +
      '<span class="avatar ' + platformTone + '">' + escapeHtml(getInitials(scenario.senderName)) + '</span>' +
      '<div class="msg-who">' +
        '<strong>' + escapeHtml(scenario.senderName) + '</strong>' +
        '<span>' + escapeHtml(scenario.handle || '') + '</span>' +
      '</div>' +
      (scenario.newContact ? '<span class="chat-new">Новый контакт</span>' : '') +
    '</div>' +
    '<div class="chat-day">' + escapeHtml(platform) + ' · сегодня</div>' +
    '<div class="chat-thread">' +
      scenario.messages.map(function (message) {
        return '<div class="chat-bubble">' + escapeHtml(message) + '</div>';
      }).join('') +
      (scenario.link ? '<div class="chat-bubble chat-bubble--link">' + renderFakeLink(scenario.link) + '</div>' : '') +
    '</div>' +
  '</div>';
}

function renderSiteScenario(scenario) {
  const site = scenario.site;
  const fields = (site.fields || []).map(function (field) {
    return '<div class="site-field">' +
      '<span class="site-field__label">' + escapeHtml(field.label) + '</span>' +
      '<span class="site-field__placeholder">' + escapeHtml(field.placeholder || '') + '</span>' +
    '</div>';
  }).join('');

  return '<div class="site-window" aria-label="Учебная веб-страница">' +
    '<div class="browser-bar">' +
      '<span class="window-dots" aria-hidden="true"><i></i><i></i><i></i></span>' +
      '<span class="url-bar">' + iconSvg('lock') + ' <span>' + escapeHtml(site.url) + '</span></span>' +
    '</div>' +
    '<div class="site-page">' +
      '<div class="site-brand">' + escapeHtml(site.brand) + '</div>' +
      '<h3 class="site-headline">' + escapeHtml(site.headline) + '</h3>' +
      '<p class="site-lead">' + escapeHtml(site.lead) + '</p>' +
      '<div class="site-fields">' + fields + '</div>' +
      '<span class="site-button">' + escapeHtml(site.button) + '</span>' +
      '<p class="site-note">' + escapeHtml(site.note) + '</p>' +
    '</div>' +
  '</div>';
}

function renderQrScenario(scenario) {
  const qr = scenario.qr;

  return '<div class="qr-notice">' +
    '<div class="qr-paper">' +
      '<div class="qr-paper__kicker">Учебное объявление</div>' +
      '<h3>' + escapeHtml(qr.title) + '</h3>' +
      '<p>' + escapeHtml(qr.text) + '</p>' +
      renderFakeQr(scenario.id) +
      '<p class="qr-paper__footer">' + escapeHtml(qr.footer || '') + '</p>' +
    '</div>' +
  '</div>';
}

function renderFakeQr(seed) {
  const size = 21;
  const random = seededRandom(String(seed));
  const modules = [];
  const inFinder = function (x, y) {
    return (x < 7 && y < 7) || (x >= size - 7 && y < 7) || (x < 7 && y >= size - 7);
  };

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      if (inFinder(x, y)) {
        continue;
      }
      if (random() > 0.55) {
        modules.push('<rect x="' + x + '" y="' + y + '" width="1" height="1"/>');
      }
    }
  }

  const finders = [[0, 0], [size - 7, 0], [0, size - 7]].map(function (position) {
    const x = position[0];
    const y = position[1];
    return '<rect x="' + x + '" y="' + y + '" width="7" height="7"/>' +
      '<rect x="' + (x + 1) + '" y="' + (y + 1) + '" width="5" height="5" fill="#fff"/>' +
      '<rect x="' + (x + 2) + '" y="' + (y + 2) + '" width="3" height="3"/>';
  }).join('');

  return '<div class="fake-qr" role="img" aria-label="Учебная имитация QR-кода. Не сканируйте.">' +
    '<svg viewBox="0 0 21 21" aria-hidden="true" focusable="false" shape-rendering="crispEdges">' +
      '<rect width="21" height="21" fill="#fff"/>' +
      '<g fill="#13231e">' + modules.join('') + '</g>' +
      finders +
    '</svg>' +
    '<span class="fake-qr__stamp">УЧЕБНЫЙ</span>' +
  '</div>';
}

function seededRandom(seed) {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  let state = (hash >>> 0) || 1;
  return function () {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  };
}

/* ---------- Итоги ---------- */

function renderResults() {
  const pre = scoreTest('preTest', appData.entryTest);
  const post = scoreTest('postTest', appData.finalTest);
  const diff = post.percent - pre.percent;
  const relative = pre.percent > 0 ? Math.round((diff / pre.percent) * 100) : null;

  const trainingAnswers = appState.training.answers;
  const trainingTotal = appState.training.order.length || appData.scenarios.length;
  const trainingCorrect = trainingAnswers.reduce(function (total, answer) {
    return total + (answer.correct ? 1 : 0);
  }, 0);
  const trainingWrongCount = trainingAnswers.filter(function (answer) {
    return !answer.correct;
  }).length;

  const mistakeCounts = new Map();
  appData.topics.forEach(function (topic) {
    mistakeCounts.set(topic.id, 0);
  });

  let totalMistakes = 0;

  trainingAnswers.forEach(function (answer) {
    if (answer.correct) {
      return;
    }
    const scenario = scenarioMap.get(answer.scenarioId);
    if (scenario && mistakeCounts.has(scenario.topic)) {
      mistakeCounts.set(scenario.topic, mistakeCounts.get(scenario.topic) + 1);
      totalMistakes += 1;
    }
  });

  const finalWrong = [];
  appData.finalTest.forEach(function (question, index) {
    const selected = appState.postTest.answers[index];
    if (selected !== question.correct) {
      finalWrong.push({ question: question, selected: selected });
      if (mistakeCounts.has(question.topic)) {
        mistakeCounts.set(question.topic, mistakeCounts.get(question.topic) + 1);
        totalMistakes += 1;
      }
    }
  });

  const wrongWord = pluralize(finalWrong.length, 'ошибка', 'ошибки', 'ошибок');
  const gainClass = diff > 0 ? 'is-up' : (diff < 0 ? 'is-down' : 'is-flat');
  let heroTitle = 'Итоги обучения';
  let heroText = '';

  if (diff > 0) {
    heroTitle = 'Результат вырос!';
    heroText = 'Итоговый тест выше входного на ' + diff + ' п.п. Вы прошли 25 ситуаций и закрепили признаки фишинга.';
  } else if (diff === 0) {
    heroTitle = 'Результат не изменился';
    heroText = 'Итоговый тест совпал с входным. Посмотрите ошибки по темам - там подсказка, что повторить.';
  } else {
    heroTitle = 'Есть над чем поработать';
    heroText = 'Итоговый тест ниже входного на ' + Math.abs(diff) + ' п.п. Разбор ниже показывает, какие темы стоит повторить, и после этого можно попробовать снова.';
  }

  let relativeText;
  if (relative !== null) {
    if (diff > 0) {
      relativeText = 'Относительный прирост: <strong>' + formatSigned(relative) + '%</strong> к входному результату.';
    } else if (diff < 0) {
      relativeText = 'Относительное снижение: <strong>' + formatSigned(relative) + '%</strong> к входному результату.';
    } else {
      relativeText = 'Относительный прирост: <strong>0%</strong> - результат не изменился.';
    }
  } else {
    relativeText = 'На входе был 0%, поэтому относительный процент не определяется. Смотрите на разницу в пунктах.';
  }

  let chartContent = '';
  if (totalMistakes === 0) {
    chartContent = '<p class="chart-empty">Ошибок в тренажёре и итоговом тесте нет - все темы закрыты.</p>';
  } else {
    const maxCount = Math.max.apply(null, Array.from(mistakeCounts.values()));
    chartContent = '<div class="topic-bars">' + appData.topics.map(function (topic) {
      const count = mistakeCounts.get(topic.id) || 0;
      const width = maxCount > 0 ? Math.round((count / maxCount) * 100) : 0;
      return '<div class="topic-bar' + (topic.id === 'safe' ? ' topic-bar--safe' : '') + '">' +
        '<div class="topic-bar__head">' +
          '<span class="topic-bar__title">' + iconSvg(topic.icon) + ' ' + escapeHtml(topic.title) + '</span>' +
          '<span class="topic-bar__count">' + count + '</span>' +
        '</div>' +
        '<div class="topic-bar__track" role="img" aria-label="' + escapeHtml(topic.title) + ': ошибок ' + count + '">' +
          '<div class="topic-bar__fill" style="width:' + width + '%"></div>' +
        '</div>' +
      '</div>';
    }).join('') + '</div>';
  }

  let recommendationsContent = '';
  if (totalMistakes === 0) {
    recommendationsContent = '<div class="recommendations">' +
      '<div class="recommendation recommendation--success">' +
        '<span class="recommendation__icon">' + iconSvg('shield') + '</span>' +
        '<div><h3>Ошибок нет - отличный результат!</h3><p>Повторяйте правила примерно раз в месяц и применяйте их к настоящим сообщениям. Навык сохраняется, если его иногда тренировать.</p></div>' +
      '</div>' +
    '</div>';
  } else {
    const rankedTopics = appData.topics
      .filter(function (topic) { return (mistakeCounts.get(topic.id) || 0) > 0; })
      .sort(function (a, b) { return (mistakeCounts.get(b.id) || 0) - (mistakeCounts.get(a.id) || 0); })
      .slice(0, 3);

    recommendationsContent = '<div class="recommendations">' + rankedTopics.map(function (topic) {
      return '<div class="recommendation">' +
        '<span class="recommendation__icon">' + iconSvg(topic.icon) + '</span>' +
        '<div><h3>' + escapeHtml(topic.title) + '</h3><p>' + escapeHtml(topic.recommendation) + '</p></div>' +
      '</div>';
    }).join('') + '</div>';
  }

  let reviewContent = '';
  if (finalWrong.length === 0) {
    reviewContent = '<p class="review-empty">В итоговом тесте нет ошибок. Отличная работа!</p>';
  } else {
    reviewContent = '<div class="review-list">' + finalWrong.map(function (item) {
      const selectedText = Number.isInteger(item.selected) && item.question.options[item.selected] !== undefined
        ? item.question.options[item.selected]
        : 'нет ответа';
      return '<div class="review-item">' +
        '<h4>' + escapeHtml(item.question.question) + '</h4>' +
        '<p class="review-item__answer">Ваш ответ: ' + escapeHtml(selectedText) + '</p>' +
        '<p class="review-item__correct">Правильный ответ: ' + escapeHtml(item.question.options[item.question.correct]) + '</p>' +
        '<p class="review-item__explanation">' + escapeHtml(item.question.explanation) + '</p>' +
      '</div>';
    }).join('') + '</div>';
  }

  const errorsWord = pluralize(trainingWrongCount, 'ошибку', 'ошибки', 'ошибок');
  const retryButton = trainingWrongCount > 0
    ? '<button class="btn btn--ghost btn--lg" type="button" data-action="review-errors">' + iconSvg('lightbulb') + ' Повторить ' + trainingWrongCount + ' ' + errorsWord + ' тренажёра</button>'
    : '';

  dom.resultsContent.innerHTML = '<div class="results-hero">' +
      '<span class="eyebrow">' + iconSvg('spark') + ' Итоги</span>' +
      '<h1>' + escapeHtml(heroTitle) + '</h1>' +
      '<p>' + escapeHtml(heroText) + '</p>' +
    '</div>' +
    '<div class="results-top">' +
      '<div class="score-tile">' +
        '<div class="score-ring score-ring--sm score-ring--pre" style="--value:' + pre.percent + '" role="img" aria-label="Входной тест: ' + pre.percent + ' процентов">' +
          '<span class="score-ring__value">' + pre.percent + '%</span>' +
        '</div>' +
        '<div class="score-tile__copy">' +
          '<span class="score-tile__label">Входной тест</span>' +
          '<strong>' + pre.correct + ' из ' + pre.total + '</strong>' +
          '<span>' + pre.percent + '% верных ответов</span>' +
        '</div>' +
      '</div>' +
      '<div class="score-tile">' +
        '<div class="score-ring score-ring--sm score-ring--post" style="--value:' + post.percent + '" role="img" aria-label="Итоговый тест: ' + post.percent + ' процентов">' +
          '<span class="score-ring__value">' + post.percent + '%</span>' +
        '</div>' +
        '<div class="score-tile__copy">' +
          '<span class="score-tile__label">Итоговый тест</span>' +
          '<strong>' + post.correct + ' из ' + post.total + '</strong>' +
          '<span>' + post.percent + '% верных ответов</span>' +
        '</div>' +
      '</div>' +
      '<div class="gain-card ' + gainClass + '">' +
        '<div>' +
          '<span class="gain-card__label">Прирост результата</span>' +
          '<strong class="gain-card__value">' + formatSigned(diff) + '<small> п.п.</small></strong>' +
        '</div>' +
        '<p class="gain-card__meta">' + relativeText + '</p>' +
      '</div>' +
    '</div>' +
    '<section class="panel" aria-labelledby="mistakes-title">' +
      '<div class="panel__head">' +
        '<div>' +
          '<h2 id="mistakes-title">Ошибки по темам</h2>' +
          '<p>Учитываются тренажёр и итоговый тест. Чем длиннее полоса, тем чаще ошибка.</p>' +
        '</div>' +
        '<span class="panel__badge">В тренажёре верно: ' + trainingCorrect + ' из ' + trainingTotal + '</span>' +
      '</div>' +
      chartContent +
    '</section>' +
    '<section class="panel" aria-labelledby="recommendations-title">' +
      '<div class="panel__head">' +
        '<div>' +
          '<h2 id="recommendations-title">Что повторить</h2>' +
          '<p>Рекомендации собраны по темам, в которых были ошибки.</p>' +
        '</div>' +
      '</div>' +
      recommendationsContent +
    '</section>' +
    '<details class="review-card">' +
      '<summary>' +
        '<span>' + iconSvg('book') + ' Разбор итогового теста</span>' +
        '<small>' + (finalWrong.length === 0 ? 'ошибок нет' : finalWrong.length + ' ' + wrongWord) + '</small>' +
      '</summary>' +
      reviewContent +
    '</details>' +
    '<div class="results-actions">' +
      '<div class="results-actions__buttons">' +
        '<button class="btn btn--primary btn--lg" type="button" data-action="restart">' + iconSvg('rotate') + ' Пройти заново</button>' +
        retryButton +
        '<button class="btn btn--ghost btn--lg" type="button" data-action="download-result">' + iconSvg('download') + ' Скачать результат</button>' +
      '</div>' +
      '<small>Полный перезапуск начнётся с входного теста. Повторение ошибок и скачивание файла не меняют итоговые баллы.</small>' +
    '</div>';
}
