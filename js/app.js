/* Лендинг: данные услуг из JSON, рендер карточек и FAQ, форма заявки.
   Без зависимостей. Замечание: форма уходит на заглушку — см. sendLead(). */

const els = {
  services: document.getElementById('services'),
  priceNote: document.getElementById('price-note'),
  faq: document.getElementById('faq-list'),
  nav: document.getElementById('nav'),
  burger: document.querySelector('.burger'),
  form: document.getElementById('lead'),
  note: document.getElementById('form-note'),
};

const nf = new Intl.NumberFormat('ru-RU');
const money = (v) => (v === 0 ? 'Бесплатно' : `${nf.format(v)} ₽`);

/* ---------- данные ---------- */
async function loadData() {
  try {
    const res = await fetch('data/services.json', { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (err) {
    els.services.innerHTML =
      `<p class="muted">Прайс сейчас не загрузился (${err.message}). Позвоните — скажу цены по телефону.</p>`;
    return null;
  }
}

function renderServices(list) {
  els.services.innerHTML = list.map((s) => {
    const specs = Object.entries(s.specs || {})
      .map(([k, v]) => `<li>${k}: ${v}</li>`)
      .join('');
    return `
    <article class="card">
      ${s.badge ? `<span class="card__badge">${s.badge}</span>` : ''}
      <div class="card__top">
        <h3>${s.name}</h3>
        <span class="card__price" data-free="${s.price === 0 ? 1 : 0}">${money(s.price)}</span>
      </div>
      ${s.oldPrice ? `<span class="card__old">обычно ${money(s.oldPrice)}</span>` : ''}
      <p class="card__desc">${s.desc}</p>
      <ul class="card__meta">${specs}${s.duration ? `<li>${s.duration}</li>` : ''}</ul>
      <a class="btn btn--ghost" href="#call" data-service="${s.id}">Заказать</a>
    </article>`;
  }).join('');

  const note = document.querySelector('#price-note');
  note.hidden = false;
  note.textContent = 'Работа + деталь + гарантия — всё в цене. Срочный выезд в течение 90 минут: +500 ₽.';
}

function renderFaq(list) {
  els.faq.innerHTML = list.map((f, i) => `
    <div class="faq__item">
      <h3>
        <button class="faq__q" type="button" aria-expanded="false" aria-controls="a-${i}" id="q-${i}">${f.q}</button>
      </h3>
      <div class="faq__a" id="a-${i}" role="region" aria-labelledby="q-${i}" hidden><p>${f.a}</p></div>
    </div>`).join('');
}

/* ---------- шапка ---------- */
function initNav() {
  const mq = matchMedia('(min-width: 900px)');
  const close = () => { els.nav.hidden = true; els.burger.setAttribute('aria-expanded', 'false'); };

  els.burger.addEventListener('click', () => {
    if (mq.matches) return;                       // на десктопе меню постоянно открыто
    const open = els.burger.getAttribute('aria-expanded') === 'true';
    els.burger.setAttribute('aria-expanded', String(!open));
    els.nav.hidden = open;
    if (!open) els.nav.querySelector('a')?.focus({ preventScroll: true });
  });
  els.nav.addEventListener('click', (e) => { if (e.target.closest('a') && !mq.matches) close(); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !mq.matches && !els.nav.hidden) { close(); els.burger.focus(); }
  });

  const sync = () => { els.nav.hidden = !mq.matches; if (mq.matches) els.burger.setAttribute('aria-expanded', 'false'); };
  sync(); mq.addEventListener('change', sync);
}

/* ---------- FAQ + подстановка услуги в форму (делегирование) ---------- */
function initDelegation() {
  document.addEventListener('click', (e) => {
    const q = e.target.closest('.faq__q');
    if (q) {
      const open = q.getAttribute('aria-expanded') === 'true';
      q.setAttribute('aria-expanded', String(!open));
      document.getElementById(q.getAttribute('aria-controls')).hidden = open;
      return;
    }
    const pick = e.target.closest('[data-service]');
    if (pick) {
      const name = pick.closest('.card')?.querySelector('h3')?.textContent ?? '';
      const area = document.getElementById('f-model');
      if (area && !area.value) area.value = `Нужен ремонт: ${name}. `;
    }
  });
}

/* ---------- форма ---------- */
const rules = {
  name: (v) => (v.trim().length >= 2 ? '' : 'Напишите имя — 2 символа достаточно.'),
  phone: (v) => {
    const digits = v.replace(/\D/g, '');
    if (digits.length === 10) return '';
    if (digits.length === 11 && (digits[0] === '7' || digits[0] === '8')) return '';
    return 'Нужен телефон из 11 цифр, например +7 900 000-00-00.';
  },
  message: (v) => (v.length > 0 && v.trim().length < 3 ? 'Пара слов о симптоме ускорит разговор.' : ''),
};

function showError(name, msg) {
  const box = document.getElementById(`e-${name}`);
  const input = els.form.elements[name];
  if (box) box.textContent = msg;
  if (input) input.setAttribute('aria-invalid', msg ? 'true' : 'false');
  return !msg;
}

function sendLead(payload) {
  // ЗАГЛУШКА: у клиента свой приёмник — заменить URL и метод.
  // fetch('/api/lead', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(payload) })
  return new Promise((resolve) => setTimeout(() => resolve({ ok: true }), 400));
}

function initForm() {
  els.form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (els.form.elements.site.value) return; // бот: тихо отбрасываем
    const f = els.form.elements;
    const valid = [
      showError('name', rules.name(f.name.value)),
      showError('phone', rules.phone(f.phone.value)),
      showError('message', rules.message(f.message.value)),
    ];
    if (!f.consent.checked) { document.getElementById('e-consent').textContent = 'Без согласия не могу перезвонить.'; valid.push(false); }
    else document.getElementById('e-consent').textContent = '';
    if (!valid.every(Boolean)) { els.form.querySelector('[aria-invalid="true"]')?.focus(); return; }

    const btn = els.form.querySelector('button[type=submit]');
    btn.disabled = true; btn.textContent = 'Отправляю…';
    const res = await sendLead({ name: f.name.value.trim(), phone: f.phone.value, message: f.message.value.trim(), page: location.pathname });
    btn.disabled = false; btn.textContent = 'Отправить заявку';

    els.note.hidden = false;
    els.note.className = res.ok ? 'form__ok form__full' : 'err form__full';
    els.note.textContent = res.ok
      ? 'Заявка принята — перезвоню в течение 10 минут. Если срочно: +7 900 000-00-00.'
      : 'Не удалось отправить. Позвоните, пожалуйста: +7 900 000-00-00.';
    if (res.ok) els.form.reset();
  });

  els.form.addEventListener('input', (e) => {
    const r = rules[e.target.name];
    if (r && e.target.getAttribute('aria-invalid') === 'true') showError(e.target.name, r(e.target.value));
  });
}

/* ---------- появление блоков ---------- */
function initReveal() {
  const nodes = document.querySelectorAll('.card, .steps li, .faq__item');
  nodes.forEach((n) => n.classList.add('reveal'));
  if (!('IntersectionObserver' in window)) { nodes.forEach((n) => n.classList.add('is-in')); return; }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
  }, { rootMargin: '0px 0px -10% 0px' });
  nodes.forEach((n) => io.observe(n));
}

/* ---------- запуск ---------- */
document.getElementById('year').textContent = new Date().getFullYear();
initNav(); initDelegation(); initForm();
const data = await loadData();
if (data) { renderServices(data.services); renderFaq(data.faq); }
initReveal();
