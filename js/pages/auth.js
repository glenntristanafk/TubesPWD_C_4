'use strict';
/* Halaman Masuk (login.xhtml) & Daftar (pendaftaran.xhtml) */
function bindEyes() {
  $$('.eye').forEach(b => b.onclick = () => {
    const i = $('#' + b.value), show = i.type === 'password';
    i.type = show ? 'text' : 'password';
    b.classList.toggle('on', show);
    b.title = show ? 'Sembunyikan password' : 'Tampilkan password';
  });
}

function setBusy(form, busy) {
  const b = form.querySelector('button[type="submit"]'); if (!b) return;
  if (busy) { b.dataset.t = b.textContent; b.textContent = 'Memproses…'; }
  else if (b.dataset.t) b.textContent = b.dataset.t;
  b.disabled = busy;
  form.classList.toggle('busy', busy);
}

function shake(el) {
  el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake');
}

function leaveTo(url, delay) {
  document.body.classList.add('leaving');
  setTimeout(() => { location.href = url; }, delay || 350);
}

function showMsg(text, good) {
  const m = $('#msg');
  m.className = 'form-msg' + (good ? ' good' : '');
  m.textContent = text;
  void m.offsetWidth; m.classList.add('pop');
}

function setState(input, state, hint) {
  const wrap = input.closest('.input-wrap'); if (!wrap) return;
  wrap.classList.remove('ok', 'bad');
  if (state) wrap.classList.add(state);
  let h = wrap.nextElementSibling;
  if (!h || !h.classList.contains('hint')) {
    h = document.createElement('div'); h.className = 'hint';
    wrap.parentNode.insertBefore(h, wrap.nextSibling);
  }
  h.textContent = hint || '';
  h.className = 'hint' + (state ? ' ' + state : '');
}

function bindCaps(form) {
  form.querySelectorAll('input[type="password"]').forEach(inp => {
    const note = document.createElement('div'); note.className = 'caps'; note.textContent = '⚠ Caps Lock aktif';
    inp.closest('.input-wrap').parentNode.insertBefore(note, inp.closest('.input-wrap').nextSibling);
    const check = e => { if (e.getModifierState) note.classList.toggle('show', e.getModifierState('CapsLock')); };
    inp.addEventListener('keyup', check); inp.addEventListener('keydown', check);
    inp.addEventListener('blur', () => note.classList.remove('show'));
  });
}

const PW_RULES = [
  { t: '10+ karakter', f: v => v.length >= 10 },
  { t: 'Huruf besar & kecil', f: v => /[A-Z]/.test(v) && /[a-z]/.test(v) },
  { t: 'Angka & simbol (!@#…)', f: v => /\d/.test(v) && /[^A-Za-z0-9]/.test(v) }
];

function bindStrength(pw) {
  const wrap = pw.closest('.input-wrap');
  const meter = document.createElement('div'); meter.className = 'strength';
  meter.innerHTML = '<div class="track"><i></i></div><span></span>';
  const tips = document.createElement('div'); tips.className = 'tips';
  tips.innerHTML = '<p></p><ul>' + PW_RULES.map(r => '<li><span>' + r.t + '</span><b></b></li>').join('') + '</ul>';
  wrap.parentNode.insertBefore(meter, wrap.nextSibling);
  meter.parentNode.insertBefore(tips, meter.nextSibling);
  const items = tips.querySelectorAll('li'), head = tips.querySelector('p');
  const label = ['', 'Lemah', 'Cukup', 'Bagus', 'Kuat'];
  pw.addEventListener('input', () => {
    const v = pw.value, ok = PW_RULES.map(r => r.f(v)), n = ok.filter(Boolean).length;
    const lv = !v ? 0 : v.length < 6 ? 1 : n + 1;
    meter.dataset.level = lv;
    meter.querySelector('i').style.width = (lv * 25) + '%';
    meter.querySelector('span').textContent = v && v.length < 6 ? 'Terlalu pendek' : label[lv];
    items.forEach((li, i) => { li.classList.toggle('done', ok[i]); li.lastChild.textContent = ok[i] ? '✓' : ''; });
    head.textContent = !v ? '' : v.length < 6 ? 'Minimal 6 karakter, lalu penuhi:' : n === PW_RULES.length ? 'Password sudah kuat 👍' : 'Agar lebih kuat, penuhi:';
    tips.classList.toggle('show', !!v);
    tips.classList.toggle('full', n === PW_RULES.length && v.length >= 6);
  });
}

async function initLogin() {
  bindEyes();
  bindCaps($('#loginForm'));

  $('#loginForm').onsubmit = async e => {
    e.preventDefault();
    const f = e.target;
    setBusy(f, true);
    const r = await api('login.php', new FormData(f));
    if (r.ok) { showMsg('Berhasil masuk. Mengalihkan…', true); leaveTo('index.xhtml'); }
    else { setBusy(f, false); showMsg(r.error); shake($('.auth-card')); }
  };
  $('#loginForm').addEventListener('input', () => { $('#msg').textContent = ''; });
  $('#username').focus();
  const s = await api('login.php'); if (s.user) location.href = 'index.xhtml';
}

async function initPendaftaran() {
  const f = $('#regForm'), em = $('#email'), pw = $('#password'), kf = $('#konfirmasi');
  bindCaps(f);
  bindStrength(pw);

  const checkEmail = () => {
    if (!em.value) return setState(em, '');
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em.value) ? setState(em, 'ok', '') : setState(em, 'bad', 'Format email belum benar');
  };
  const checkPw = () => {
    if (!pw.value) return setState(pw, '');
    pw.value.length >= 6 ? setState(pw, 'ok', '') : setState(pw, 'bad', 'Minimal 6 karakter');
  };
  const checkKf = () => {
    if (!kf.value) return setState(kf, '');
    kf.value === pw.value ? setState(kf, 'ok', 'Password cocok ✓') : setState(kf, 'bad', 'Password belum sama');
  };
  em.addEventListener('input', checkEmail);
  pw.addEventListener('input', () => { checkPw(); checkKf(); });
  kf.addEventListener('input', checkKf);

  f.onsubmit = async e => {
    e.preventDefault();
    setBusy(f, true);
    const r = await api('pendaftaran.php', new FormData(f));
    if (r.ok) { showMsg(r.message, true); setTimeout(() => leaveTo('login.xhtml', 300), 1000); }
    else { setBusy(f, false); showMsg(r.error); shake($('.auth-card')); }
  };
  f.addEventListener('input', () => { $('#msg').textContent = ''; });
  $('#username').focus();
}

document.addEventListener('DOMContentLoaded', () => {
  const p = bodyPage();
  if (p === 'login') initLogin(); else if (p === 'pendaftaran') initPendaftaran();
});