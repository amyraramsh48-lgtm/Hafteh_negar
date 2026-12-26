'use strict';

/*
  Hafteh-Negar - Weekly Habit Tracker
  Week order: Saturday (index 0) through Friday (index 6).
  Best streak: longest consecutive run of true values within one habit's seven checks.
*/

const DAY_NAMES = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'];
const STORAGE_KEY = 'hafteh-negar-data-v1';

const form = document.getElementById('habit-form');
const input = document.getElementById('habit-input');
const formMessage = document.getElementById('form-message');
const habitList = document.getElementById('habit-list');
const resetButton = document.getElementById('reset-button');

let habits = [];
let currentWeekKey = '';
let todayIndex = getTodayIndex();

function getWeekStart(date = new Date()) {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  // JavaScript: Sunday=0; our week starts Saturday.
  const daysSinceSaturday = (start.getDay() + 1) % 7;
  start.setDate(start.getDate() - daysSinceSaturday);
  start.setHours(0, 0, 0, 0);
  return start;
}

function getWeekKey(date = new Date()) {
  const start = getWeekStart(date);
  return `${start.getFullYear()}-${start.getMonth() + 1}-${start.getDate()}`;
}

function getTodayIndex(date = new Date()) {
  return (date.getDay() + 1) % 7;
}

function toPersianDate(date) {
  return new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
    day: 'numeric',
    month: 'long'
  }).format(date);
}

function updateWeekHeader() {
  const start = getWeekStart();
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  document.getElementById('week-range').textContent =
    `${toPersianDate(start)} تا ${toPersianDate(end)}`;
}

function loadHabits() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && saved.weekKey === currentWeekKey && Array.isArray(saved.habits)) {
      habits = saved.habits
        .filter(item => item && typeof item.id === 'string' && typeof item.title === 'string')
        .map(item => ({
          id: item.id,
          title: item.title,
          checks: Array.isArray(item.checks)
            ? Array.from({ length: 7 }, (_, index) => item.checks[index] === true)
            : Array(7).fill(false)
        }));
    } else {
      habits = [];
      saveHabits();
    }
  } catch (error) {
    habits = [];
    saveHabits();
  }
}

function saveHabits() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      weekKey: currentWeekKey,
      habits
    }));
  } catch (error) {
    formMessage.textContent = 'ذخیره‌سازی در این مرورگر در دسترس نیست.';
  }
}

function completion(checks) {
  const done = checks.filter(Boolean).length;
  return Math.round((done / 7) * 100);
}

function countDone(checks) {
  return checks.filter(Boolean).length;
}

function longestStreak(checks) {
  let best = 0;
  let current = 0;
  checks.forEach(done => {
    current = done ? current + 1 : 0;
    best = Math.max(best, current);
  });
  return best;
}

function getStats() {
  const totalPossible = habits.length * 7;
  const totalDone = habits.reduce((sum, habit) => sum + countDone(habit.checks), 0);
  const overall = totalPossible === 0 ? 0 : Math.round((totalDone / totalPossible) * 100);
  const todayDone = habits.filter(habit => habit.checks[todayIndex]).length;
  const streak = habits.reduce((best, habit) => Math.max(best, longestStreak(habit.checks)), 0);
  return { totalPossible, totalDone, overall, todayDone, streak };
}

function updateStats() {
  const stats = getStats();
  document.getElementById('overall-percent').textContent = `${stats.overall.toLocaleString('fa-IR')}٪`;
  document.getElementById('overall-count').textContent =
    `${stats.totalDone.toLocaleString('fa-IR')} از ${stats.totalPossible.toLocaleString('fa-IR')} نشان`;
  document.getElementById('overall-bar').style.width = `${stats.overall}%`;
  const track = document.getElementById('overall-track');
  track.setAttribute('aria-valuenow', String(stats.overall));
  document.getElementById('overall-caption').textContent = stats.totalPossible
    ? 'هر تیک، یک قدم به جلوست.'
    : 'برای شروع، اولین عادتت را اضافه کن.';
  document.getElementById('best-streak').textContent = stats.streak.toLocaleString('fa-IR');
  document.getElementById('today-count').textContent =
    `${stats.todayDone.toLocaleString('fa-IR')}/${habits.length.toLocaleString('fa-IR')}`;
  document.getElementById('habit-total').textContent = `${habits.length.toLocaleString('fa-IR')} عادت`;
}

function createDayCell(habit, dayIndex) {
  const cell = document.createElement('div');
  cell.className = `day-cell${dayIndex === todayIndex ? ' is-today' : ''}`;

  const label = document.createElement('span');
  label.className = 'day-label';
  label.textContent = DAY_NAMES[dayIndex];

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'day-stamp';
  button.setAttribute('aria-label', `${habit.title}، روز ${dayIndex + 1} هفته`);
  button.setAttribute('aria-pressed', String(habit.checks[dayIndex]));
  button.title = `${DAY_NAMES[dayIndex]}: ${habit.checks[dayIndex] ? 'انجام شده' : 'انجام نشده'}`;
  button.addEventListener('click', () => {
    habit.checks[dayIndex] = !habit.checks[dayIndex];
    saveHabits();
    render();
  });

  cell.append(label, button);
  return cell;
}

function createHabitRow(habit) {
  const row = document.createElement('article');
  row.className = 'habit-row';

  const top = document.createElement('div');
  top.className = 'habit-topline';

  const titleWrap = document.createElement('div');
  titleWrap.className = 'habit-title-wrap';

  const title = document.createElement('h3');
  title.className = 'habit-title';
  title.textContent = habit.title;

  const meta = document.createElement('p');
  meta.className = 'habit-meta';
  meta.textContent = `${countDone(habit.checks).toLocaleString('fa-IR')} روز از ۷ روز این هفته`;

  titleWrap.append(title, meta);

  const side = document.createElement('div');
  side.className = 'habit-side';

  const percent = document.createElement('span');
  percent.className = 'habit-percent';
  percent.textContent = `${completion(habit.checks).toLocaleString('fa-IR')}٪`;

  const remove = document.createElement('button');
  remove.type = 'button';
  remove.className = 'delete-button';
  remove.textContent = '⌫';
  remove.setAttribute('aria-label', `حذف عادت ${habit.title}`);
  remove.title = 'حذف عادت';
  remove.addEventListener('click', () => {
    habits = habits.filter(item => item.id !== habit.id);
    saveHabits();
    render();
  });

  side.append(percent, remove);
  top.append(titleWrap, side);

  const days = document.createElement('div');
  days.className = 'days-grid';
  for (let index = 0; index < 7; index += 1) {
    days.appendChild(createDayCell(habit, index));
  }

  row.append(top, days);
  return row;
}

function render() {
  updateStats();
  habitList.replaceChildren();

  if (habits.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    const icon = document.createElement('div');
    icon.className = 'empty-icon';
    icon.textContent = '✦';
    const heading = document.createElement('h3');
    heading.textContent = 'هنوز عادتی اضافه نکرده‌ای';
    const message = document.createElement('p');
    message.textContent = 'اولین عادتت را بنویس و از همین امروز شروع کن.';
    empty.append(icon, heading, message);
    habitList.appendChild(empty);
  } else {
    habits.forEach(habit => habitList.appendChild(createHabitRow(habit)));
  }
}

form.addEventListener('submit', event => {
  event.preventDefault();
  const title = input.value.trim();

  if (!title) {
    formMessage.textContent = 'لطفاً نام عادت را وارد کن.';
    input.focus();
    return;
  }

  habits.push({
    id: (window.crypto && crypto.randomUUID)
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    title,
    checks: Array(7).fill(false)
  });

  input.value = '';
  formMessage.textContent = '';
  saveHabits();
  render();
  input.focus();
});

input.addEventListener('input', () => {
  if (input.value.trim()) formMessage.textContent = '';
});

resetButton.addEventListener('click', () => {
  if (habits.length === 0) return;
  const confirmed = window.confirm('وضعیت تمام روزهای این هفته پاک شود؟ نام عادت‌ها باقی می‌ماند.');
  if (!confirmed) return;

  habits = habits.map(habit => ({ ...habit, checks: Array(7).fill(false) }));
  saveHabits();
  render();
});

function initialize() {
  currentWeekKey = getWeekKey();
  todayIndex = getTodayIndex();
  updateWeekHeader();
  loadHabits();
  render();
}

initialize();
