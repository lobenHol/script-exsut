/* ============================================================
   КОНФИГ
   ============================================================ */
const ADMIN_LOGIN = 'miki';
const ADMIN_PASS  = 'artemiliked';
const ANON_PASS   = 'artemiliked';
const LICENSE_PRICE = 150;
const CARD_NUMBER = '2202 2033 2444 5555';
const CARD_BANK = 'Сбербанк';
const CARD_NAME = 'Иван Иванов';

const BACKGROUND_IMAGE = `url("graveyard.jpg")`;

/* ============================================================
   ХРАНИЛИЩЕ
   ============================================================ */
const DB = {
  get(k, d){ try{ const v = localStorage.getItem('sx_'+k); return v ? JSON.parse(v) : d; }catch(e){ return d; } },
  set(k, v){ localStorage.setItem('sx_'+k, JSON.stringify(v)); }
};
let users   = DB.get('users', {});
let chats   = DB.get('chats', {});
let scripts = DB.get('scripts', []);
let txs     = DB.get('txs', []);
let session = DB.get('session', null);
let currentUser = null;
let activeChat = null;
let callState = { active:false, type:null, stream:null, timer:null };

/* Звук */
const AudioCtx = window.AudioContext || window.webkitAudioContext;
let audioCtx = null;
function beep(freq=880, dur=0.15, type='sine'){
  try{
    if(!audioCtx) audioCtx = new AudioCtx();
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = type; o.frequency.value = freq;
    o.connect(g); g.connect(audioCtx.destination);
    g.gain.setValueAtTime(0.12, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + dur);
    o.start(); o.stop(audioCtx.currentTime + dur);
  }catch(e){}
}
function notifySound(){ beep(660,0.12); setTimeout(()=>beep(880,0.12),130); }
function ringSound(){ beep(440,0.25); setTimeout(()=>beep(550,0.25),300); }

function toast(text){
  const t = document.createElement('div');
  t.className='toast'; t.textContent=text;
  document.getElementById('toast').appendChild(t);
  setTimeout(()=>t.remove(), 3500);
}

/* ============================================================
   ЗАГРУЗКА (5 секунд)
   ============================================================ */
document.getElementById('loaderBg').style.setProperty('--bgimg', BACKGROUND_IMAGE);

(function createEyes(){
  const layer = document.getElementById('eyeLayer');
  for(let i=0;i<7;i++){
    const el = document.createElement('div');
    el.className='eye';
    el.style.top = (8 + Math.random()*45)+'vh';
    el.style.left = (-10 + Math.random()*20)+'vw';
    el.style.animationDuration = (5 + Math.random()*5)+'s';
    el.style.animationDelay = (-Math.random()*5)+'s';
    el.style.width = el.style.height = (36 + Math.random()*48)+'px';
    el.innerHTML = `<svg viewBox='0 0 100 100'>
      <ellipse cx='50' cy='50' rx='42' ry='30' fill='#f2e6e6' stroke='#1a0a0a' stroke-width='4'/>
      <circle cx='50' cy='50' r='16' fill='#c1121f'/>
      <circle cx='50' cy='50' r='7' fill='#0a0000'/>
      <circle cx='44' cy='44' r='4' fill='#fff' opacity='.7'/>
      <path d='M10 50 Q50 8 90 50' fill='none' stroke='#3a0a0a' stroke-width='5'/>
      <path d='M10 50 Q50 92 90 50' fill='none' stroke='#3a0a0a' stroke-width='5'/>
    </svg>`;
    layer.appendChild(el);
  }
})();

let loadProgress = 0;
const loadTimer = setInterval(()=>{
  loadProgress += 2 + Math.random()*3;
  if(loadProgress >= 100){
    loadProgress = 100;
    clearInterval(loadTimer);
    setTimeout(()=>{
      document.getElementById('loader').style.display='none';
      if(session && users[session]){ currentUser = users[session]; enterApp(); }
      else { document.getElementById('auth').classList.add('active'); }
    }, 400);
  }
  document.getElementById('loadBar').style.width = loadProgress+'%';
  document.getElementById('loadPct').textContent = Math.floor(loadProgress)+'%';
}, 100);

/* ============================================================
   СТРАНЫ
   ============================================================ */
const COUNTRIES = [
  {flag:'🇷🇺', code:'+7', name:'Россия'},
  {flag:'🇺🇸', code:'+1', name:'США'},
  {flag:'🇩🇪', code:'+49', name:'Германия'},
  {flag:'🇫🇷', code:'+33', name:'Франция'},
  {flag:'🇬🇧', code:'+44', name:'Великобритания'},
  {flag:'🇮🇹', code:'+39', name:'Италия'},
  {flag:'🇪🇸', code:'+34', name:'Испания'},
  {flag:'🇵🇱', code:'+48', name:'Польша'},
  {flag:'🇺🇦', code:'+380', name:'Украина'},
  {flag:'🇰🇿', code:'+7', name:'Казахстан'},
  {flag:'🇯🇵', code:'+81', name:'Япония'},
  {flag:'🇨🇳', code:'+86', name:'Китай'},
  {flag:'🇰🇷', code:'+82', name:'Корея'},
  {flag:'🇧🇷', code:'+55', name:'Бразилия'},
  {flag:'🇮🇳', code:'+91', name:'Индия'},
  {flag:'🇹🇷', code:'+90', name:'Турция'},
  {flag:'🇦🇪', code:'+971', name:'ОАЭ'},
  {flag:'🇨🇦', code:'+1', name:'Канада'},
  {flag:'🇦🇺', code:'+61', name:'Австралия'},
  {flag:'🇲🇽', code:'+52', name:'Мексика'}
];
const countrySel = document.getElementById('regCountry');
COUNTRIES.forEach((c,i)=>{
  const o = document.createElement('option');
  o.value = i; o.textContent = `${c.flag} ${c.name} (${c.code})`;
  countrySel.appendChild(o);
});
function genPhone(){
  const i = +countrySel.value;
  const c = COUNTRIES[i];
  let num = '';
  const len = c.code === '+7' ? 10 : 9;
  for(let k=0;k<len;k++) num += Math.floor(Math.random()*10);
  document.getElementById('regPhone').value = `${c.flag} ${c.code} ${num.replace(/(\d{3})(\d{3})(\d{2})(\d{2})/,'$1 $2-$3-$4')}`;
}
countrySel.addEventListener('change', genPhone);
genPhone();

/* ============================================================
   АВТОРИЗАЦИЯ
   ============================================================ */
function toggleAuth(mode){
  document.getElementById('loginForm').classList.toggle('hidden', mode!=='login');
  document.getElementById('regForm').classList.toggle('hidden', mode!=='reg');
  document.getElementById('authTitle').textContent = mode==='login' ? 'Вход' : 'Регистрация';
}
function unlockAnon(){
  const p = document.getElementById('anonPass').value;
  if(p === ANON_PASS){
    document.getElementById('anonPanel').classList.remove('hidden');
    toast('Доступ к анонимному номеру открыт');
  } else toast('Неверный пароль');
}
function applyAnon(){
  const val = document.getElementById('anonStyle').value;
  document.getElementById('regPhone').value = '🕶️ ' + val;
  toast('Анонимный номер выбран');
}
function doRegister(){
  const login = document.getElementById('regLogin').value.trim().toLowerCase();
  const p1 = document.getElementById('regPass').value;
  const p2 = document.getElementById('regPass2').value;
  const phone = document.getElementById('regPhone').value;
  if(!login || !p1){ toast('Заполните логин и пароль'); return; }
  if(p1 !== p2){ toast('Пароли не совпадают'); return; }
  if(users[login]){ toast('Логин занят'); return; }
  if(!/^[a-z0-9_]{3,20}$/.test(login)){ toast('Логин: 3-20 символов, a-z 0-9 _'); return; }

  users[login] = {
    login, password:p1, nickname:login, phone,
    avatar:'', bg:'', bio:'', stories:[], friends:[],
    verified:false, licensed:false, blocked:false,
    canCall:true, canWrite:true, admin:false,
    numbers:[], inbox:[],
    createdAt: Date.now()
  };
  DB.set('users', users);
  toast('Аккаунт создан! Войдите.');
  toggleAuth('login');
  document.getElementById('loginLogin').value = login;
}
function doLogin(){
  const login = document.getElementById('loginLogin').value.trim().toLowerCase();
  const pass = document.getElementById('loginPass').value;
  const u = users[login];
  if(!u){ toast('Аккаунт не найден'); return; }
  if(u.password !== pass){ toast('Неверный пароль'); return; }
  if(u.blocked){ toast('Аккаунт заблокирован'); return; }
  session = login; DB.set('session', session);
  currentUser = u;
  document.getElementById('auth').classList.remove('active');
  enterApp();
}

/* ============================================================
   ВХОД В ПРИЛОЖЕНИЕ
   ============================================================ */
function enterApp(){
  document.getElementById('app').classList.add('active');
  renderNav();
  openChat('support');
  renderChatList();
}
function renderNav(){
  const nav = document.getElementById('nav');
  const items = [
    ['chats','💬 Чаты'],
    ['profile','👤 Профиль'],
    ['scripts','📜 MM2 Скрипты'],
    ['license','💳 Купить лицензию'],
    ['settings','⚙️ Настройки']
  ];
  if(currentUser.admin) items.push(['admin','🛡 Админ-панель']);
  nav.innerHTML = items.map(([id,label])=>
    `<button data-view="${id}" onclick="switchView('${id}')">${label}</button>`
  ).join('');
}
function switchView(view){
  document.querySelectorAll('#nav button').forEach(b=>
    b.classList.toggle('active', b.dataset.view===view));
  const area = document.getElementById('mainArea');
  document.getElementById('topbar').style.display='none';
  if(view==='chats'){ renderChatList(); openChat(activeChat||'support'); }
  else if(view==='profile') renderProfile();
  else if(view==='scripts') renderScripts();
  else if(view==='license') renderLicense();
  else if(view==='settings') renderSettings();
  else if(view==='admin') renderAdmin();
}

/* ============================================================
   ЧАТЫ
   ============================================================ */
function chatKey(other){
  const a = currentUser.login, b = other;
  return [a,b].sort().join('__');
}
function getMsgs(other){
  if(other==='support') return chats['support_'+currentUser.login] || [];
  return chats[chatKey(other)] || [];
}
function saveMsgs(other, arr){
  if(other==='support') chats['support_'+currentUser.login] = arr;
  else chats[chatKey(other)] = arr;
  DB.set('chats', chats);
}

let searchResults = [];
function renderSearch(){
  const q = document.getElementById('globalSearch').value.trim().toLowerCase();
  searchResults = q ? Object.keys(users).filter(l=>l.includes(q) && l!==currentUser.login) : [];
  renderChatList();
}
function escapeHtml(s){
  return String(s).replace(/[&<>"']/g, m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
}
function renderChatList(){
  const list = document.getElementById('chatList');
  let html = '';
  html += `<div class="chat-item ${activeChat==='support'?'active':''}" onclick="openChat('support')">
    <div class="avatar">🛡</div>
    <div class="chat-meta">
      <div class="chat-name">Поддержка <span class="verified">✔</span></div>
      <div class="chat-prev">Официальный чат администратора</div>
    </div>
  </div>`;

  if(searchResults.length){
    html += `<div style="padding:8px 14px;font-size:11px;color:#d98b8b;letter-spacing:1px">НАЙДЕНЫ ИГРОКИ</div>`;
    searchResults.forEach(l=>{
      const u = users[l];
      html += `<div class="chat-item" onclick="openChat('${l}')">
        <div class="avatar">${u.avatar?`<img src="${u.avatar}">`:(u.nickname||l)[0].toUpperCase()}</div>
        <div class="chat-meta">
          <div class="chat-name">${escapeHtml(u.nickname||l)} ${u.verified?'<span class="verified">✔</span>':''}</div>
          <div class="chat-prev">@${l}</div>
        </div>
        <button class="btn small" onclick="event.stopPropagation();addFriend('${l}')">+</button>
      </div>`;
    });
  }

  const otherChats = Object.keys(chats).filter(k=>{
    if(k.startsWith('support_')) return false;
    return k.includes(currentUser.login);
  });
  const seen = new Set();
  otherChats.forEach(k=>{
    const other = k.split('__').find(x=>x!==currentUser.login);
    if(!other || seen.has(other)) return;
    seen.add(other);
    const u = users[other]; if(!u) return;
    const msgs = chats[k]||[];
    const last = msgs[msgs.length-1];
    html += `<div class="chat-item ${activeChat===other?'active':''}" onclick="openChat('${other}')">
      <div class="avatar">${u.avatar?`<img src="${u.avatar}">`:(u.nickname||other)[0].toUpperCase()}</div>
      <div class="chat-meta">
        <div class="chat-name">${escapeHtml(u.nickname||other)} ${u.verified?'<span class="verified">✔</span>':''}</div>
        <div class="chat-prev">${last?escapeHtml(last.text||'[медиа]'):'Нет сообщений'}</div>
      </div>
    </div>`;
  });
  list.innerHTML = html;
}
function addFriend(login){
  if(!currentUser.friends.includes(login)){
    currentUser.friends.push(login);
    users[currentUser.login] = currentUser;
    DB.set('users', users);
    toast('Добавлено в друзья');
  }
  openChat(login);
}
function openChat(other){
  activeChat = other;
  renderChatList();
  const area = document.getElementById('mainArea');
  document.getElementById('topbar').style.display='flex';

  let title, sub;
  if(other==='support'){ title = 'Поддержка'; sub = 'Администрация Script|Exsut'; }
  else {
    const u = users[other];
    if(!u){ toast('Игрок не найден'); return; }
    title = (u.nickname||other) + (u.verified?' ✔':'');
    sub = '@'+other;
  }
  document.getElementById('topWho').innerHTML = `${escapeHtml(title)} <span style="color:#8a7d80;font-size:12px">${escapeHtml(sub)}</span>`;

  area.innerHTML = `
    <div class="messages" id="messages"></div>
    <div class="typing" id="typing"></div>
    <div class="composer">
      <button class="icon-btn" title="Фото" onclick="attachPhoto()">🖼</button>
      <button class="icon-btn" title="Голосовое" id="voiceBtn" onclick="toggleVoice()">🎤</button>
      <input type="text" id="msgInput" placeholder="Напишите сообщение…" onkeydown="if(event.key==='Enter')sendMsg()">
      <button class="icon-btn" title="Отправить" onclick="sendMsg()">➤</button>
    </div>`;
  renderMessages(other);

  if(other==='support' && !currentUser.admin){
    const arr = getMsgs('support');
    if(arr.length===0){
      arr.push({text:'Здравствуйте! Опишите ваш вопрос. Заявки на скрипты и лицензии обрабатываются в порядке очереди.', mine:false, time:nowTime()});
      saveMsgs('support', arr);
      renderMessages('support');
    }
  }
}
function nowTime(){
  const d = new Date();
  return d.getHours().toString().padStart(2,'0')+':'+d.getMinutes().toString().padStart(2,'0');
}
function renderMessages(other){
  const box = document.getElementById('messages');
  if(!box) return;
  const msgs = getMsgs(other);
  box.innerHTML = msgs.map((m,i)=>renderMsg(m,i)).join('');
  box.scrollTop = box.scrollHeight;
}
function renderMsg(m, i){
  let media = '';
  if(m.type==='image') media = `<img class="att" src="${m.media}" onclick="showImg('${m.media}')">`;
  if(m.type==='audio') media = `<audio controls src="${m.media}"></audio>`;
  const tools = m.mine ? `<div class="tools">
      <button onclick="editMsg(${i})">✎</button>
      <button onclick="delMsg(${i})">🗑</button>
    </div>` : '';
  return `<div class="msg ${m.mine?'mine':'other'}">
    ${tools}
    ${media}
    <div>${escapeHtml(m.text||'')}</div>
    <div class="meta">${m.time||''} ${m.edited?'· изменено':''}</div>
  </div>`;
}
function sendMsg(){
  if(activeChat!=='support'){
    const u = users[activeChat];
    if(u && !u.canWrite){ toast('Пользователь запретил сообщения'); return; }
  }
  if(!currentUser.canWrite && !currentUser.admin){ toast('Вы запретили себе писать'); return; }
  const inp = document.getElementById('msgInput');
  const text = inp.value.trim();
  if(!text) return;

  const msgs = getMsgs(activeChat);
  msgs.push({text, mine:true, time:nowTime()});
  saveMsgs(activeChat, msgs);
  inp.value='';
  renderMessages(activeChat);
  renderChatList();

  if(activeChat==='support' && !currentUser.admin){
    requestAnimationFrame(()=>{
      const arr = getMsgs('support');
      arr.push({text:'Ваша заявка принята в очередь. Ожидайте ответа администратора.', mine:false, time:nowTime()});
      saveMsgs('support', arr);
      if(activeChat==='support') renderMessages('support');
      notifySound();
    });
  }
}
function editMsg(i){
  const msgs = getMsgs(activeChat);
  const nw = prompt('Изменить сообщение:', msgs[i].text);
  if(nw===null) return;
  msgs[i].text = nw; msgs[i].edited = true;
  saveMsgs(activeChat, msgs);
  renderMessages(activeChat);
}
function delMsg(i){
  const msgs = getMsgs(activeChat);
  msgs.splice(i,1);
  saveMsgs(activeChat, msgs);
  renderMessages(activeChat);
  renderChatList();
}
function attachPhoto(){
  const inp = document.createElement('input');
  inp.type='file'; inp.accept='image/*';
  inp.onchange = ()=>{
    const f = inp.files[0]; if(!f) return;
    const r = new FileReader();
    r.onload = ()=>{
      const msgs = getMsgs(activeChat);
      msgs.push({text:'', type:'image', media:r.result, mine:true, time:nowTime()});
      saveMsgs(activeChat, msgs);
      renderMessages(activeChat);
      renderChatList();
    };
    r.readAsDataURL(f);
  };
  inp.click();
}
function showImg(src){
  document.getElementById('imgModalSrc').src = src;
  document.getElementById('imgModal').classList.add('active');
}
function closeModal(id){ document.getElementById(id).classList.remove('active'); }

/* Голосовые */
let recorder = null, recChunks = [], recTimer = null;
function toggleVoice(){
  if(recorder && recorder.state==='recording'){ recorder.stop(); return; }
  if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia){
    toast('Микрофон недоступен'); return;
  }
  navigator.mediaDevices.getUserMedia({audio:true}).then(stream=>{
    recorder = new MediaRecorder(stream);
    recChunks = [];
    recorder.ondataavailable = e=>recChunks.push(e.data);
    recorder.onstop = ()=>{
      const blob = new Blob(recChunks, {type:'audio/webm'});
      const r = new FileReader();
      r.onload = ()=>{
        const msgs = getMsgs(activeChat);
        msgs.push({text:'', type:'audio', media:r.result, mine:true, time:nowTime()});
        saveMsgs(activeChat, msgs);
        renderMessages(activeChat);
        renderChatList();
      };
      r.readAsDataURL(blob);
      stream.getTracks().forEach(t=>t.stop());
      document.getElementById('voiceBtn').textContent='🎤';
    };
    recorder.start();
    document.getElementById('voiceBtn').textContent='⏹';
    toast('Запись… нажмите ещё раз для отправки');
    recTimer = setTimeout(()=>{ if(recorder.state==='recording') recorder.stop(); }, 30000);
  }).catch(()=>toast('Нет доступа к микрофону'));
}

/* ============================================================
   ЗВОНКИ
   ============================================================ */
function startCall(type){
  if(activeChat==='support' && !currentUser.admin){ toast('В поддержку звонки недоступны'); return; }
  if(activeChat!=='support'){
    const u = users[activeChat];
    if(u && !u.canCall){ toast('Пользователь запретил звонки'); return; }
  }
  if(!currentUser.canCall && !currentUser.admin){ toast('Вы запретили звонки'); return; }
  callState.active = true; callState.type = type;
  document.getElementById('callTitle').textContent = (type==='video'?'Видеозвонок':'Звонок') + ' → ' + (activeChat==='support'?'Поддержка':activeChat);
  document.getElementById('callVideo').style.display = type==='video' ? 'block' : 'none';
  document.getElementById('callModal').classList.add('active');
  ringSound();
  if(navigator.mediaDevices && navigator.mediaDevices.getUserMedia){
    navigator.mediaDevices.getUserMedia({video:type==='video', audio:true}).then(stream=>{
      callState.stream = stream;
      document.getElementById('callVideo').srcObject = stream;
    }).catch(()=>{});
  }
}
function toggleMute(){
  if(callState.stream){
    callState.stream.getAudioTracks().forEach(t=>t.enabled = !t.enabled);
    toast('Микрофон переключён');
  }
}
function endCall(){
  if(callState.stream) callState.stream.getTracks().forEach(t=>t.stop());
  callState = {active:false,type:null,stream:null,timer:null};
  document.getElementById('callModal').classList.remove('active');
}

/* ============================================================
   ПРОФИЛЬ
   ============================================================ */
function renderProfile(){
  const u = currentUser;
  const area = document.getElementById('mainArea');
  const numbers = u.numbers && u.numbers.length
    ? u.numbers.map(n=>`<div style="color:#e8c65a">${escapeHtml(n)}</div>`).join('')
    : `<div style="color:#8a7d80">${escapeHtml(u.phone)}</div>`;

  area.innerHTML = `<div class="panel">
    <div class="card">
      <div class="profile-head">
        <div class="avatar">${u.avatar?`<img src="${u.avatar}">`:(u.nickname||u.login)[0].toUpperCase()}</div>
        <div class="pinfo">
          <h2>${escapeHtml(u.nickname||u.login)} ${u.verified?'<span class="verified">✔</span>':''}</h2>
          <p>@${u.login} · логин изменить нельзя</p>
          <p>${u.admin?'<span class="tag gold">АДМИНИСТРАТОР</span>':''} ${u.licensed?'<span class="tag ok">ЛИЦЕНЗИЯ</span>':''}</p>
        </div>
      </div>
      <div class="section-title">Номера телефонов</div>
      ${numbers}
    </div>

    <div class="card">
      <h3>Редактировать профиль</h3>
      <div class="grid2">
        <div class="field"><label>Никнейм</label><input id="pNick" value="${escapeHtml(u.nickname||'')}"></div>
        <div class="field"><label>Описание о себе</label><textarea id="pBio" rows="3">${escapeHtml(u.bio||'')}</textarea></div>
        <div class="field">
          <label>Аватарка (файл)</label>
          <input type="file" accept="image/*" onchange="uploadAvatar(this)">
          ${u.avatar?`<button class="btn small ghost" style="margin-top:6px" onclick="removeAvatar()">🗑 Удалить аватарку</button>`:''}
        </div>
        <div class="field">
          <label>Фон профиля (файл)</label>
          <input type="file" accept="image/*" onchange="uploadBg(this)">
          ${u.bg?`<button class="btn small ghost" style="margin-top:6px" onclick="removeBg()">🗑 Удалить фон</button>`:''}
        </div>
      </div>
      <button class="btn" onclick="saveProfile()">Сохранить</button>
    </div>

    <div class="card">
      <h3>Сторисы (до 3)</h3>
      <div class="stories" id="storiesBox"></div>
    </div>
  </div>`;
  renderStories();
}
function uploadAvatar(inp){
  const f = inp.files[0]; if(!f) return;
  const r = new FileReader();
  r.onload = ()=>{ currentUser.avatar = r.result; users[currentUser.login]=currentUser; DB.set('users',users); renderProfile(); toast('Аватарка обновлена'); };
  r.readAsDataURL(f);
}
function uploadBg(inp){
  const f = inp.files[0]; if(!f) return;
  const r = new FileReader();
  r.onload = ()=>{ currentUser.bg = r.result; users[currentUser.login]=currentUser; DB.set('users',users); toast('Фон обновлён'); };
  r.readAsDataURL(f);
}
function removeAvatar(){
  if(!currentUser.avatar) return;
  if(!confirm('Удалить аватарку?')) return;
  currentUser.avatar = '';
  users[currentUser.login] = currentUser;
  DB.set('users', users);
  renderProfile();
  renderChatList();
  toast('Аватарка удалена');
}
function removeBg(){
  if(!currentUser.bg) return;
  if(!confirm('Удалить фон профиля?')) return;
  currentUser.bg = '';
  users[currentUser.login] = currentUser;
  DB.set('users', users);
  renderProfile();
  toast('Фон удалён');
}
function saveProfile(){
  const nick = document.getElementById('pNick').value.trim();
  if(nick) currentUser.nickname = nick;
  currentUser.bio = document.getElementById('pBio').value;
  users[currentUser.login] = currentUser;
  DB.set('users', users);
  toast('Профиль сохранён');
  renderChatList();
}
function renderStories(){
  const box = document.getElementById('storiesBox');
  if(!box) return;
  let html = '';
  for(let i=0;i<3;i++){
    const s = currentUser.stories[i];
    html += `<div class="story ${s?'filled':''}" style="position:relative">
      ${s
        ? `<img src="${s}" onclick="showImg('${s}')">
           <button onclick="event.stopPropagation();removeStory(${i})"
             style="position:absolute;top:2px;right:2px;background:#c1121f;color:#fff;border:none;border-radius:50%;width:20px;height:20px;cursor:pointer;font-size:12px;line-height:1;z-index:2">✕</button>`
        : `<span onclick="addStory(${i})">+ сторис</span>`}
    </div>`;
  }
  box.innerHTML = html;
}
function addStory(i){
  const inp = document.createElement('input');
  inp.type='file'; inp.accept='image/*';
  inp.onchange = ()=>{
    const f = inp.files[0]; if(!f) return;
    const r = new FileReader();
    r.onload = ()=>{
      if(!currentUser.stories) currentUser.stories = [];
      currentUser.stories[i] = r.result;
      users[currentUser.login]=currentUser;
      DB.set('users',users);
      renderStories();
    };
    r.readAsDataURL(f);
  };
  inp.click();
}
function removeStory(i){
  if(!currentUser.stories || !currentUser.stories[i]) return;
  if(!confirm('Удалить сторис?')) return;
  currentUser.stories[i] = '';
  currentUser.stories = currentUser.stories.filter(Boolean);
  users[currentUser.login] = currentUser;
  DB.set('users', users);
  renderStories();
  toast('Сторис удалён');
}

/* ============================================================
   MM2 СКРИПТЫ
   ============================================================ */
function renderScripts(){
  const area = document.getElementById('mainArea');
  const canPublish = currentUser.licensed || currentUser.admin;
  area.innerHTML = `<div class="panel">
    <div class="card">
      <h3>📜 MM2 Скрипты</h3>
      <p style="font-size:13px;color:#b9a3a6;margin-bottom:10px">
        Публикация доступна только игрокам с лицензией (${LICENSE_PRICE} ₽). Скрипт проходит модерацию администратором.
      </p>
      ${canPublish ? `
      <div class="grid2">
        <div class="field"><label>Что в скрипте (описание)</label><textarea id="scDesc" rows="2"></textarea></div>
        <div class="field"><label>Сам скрипт (код)</label><textarea id="scCode" rows="4" placeholder="-- вставьте код"></textarea></div>
        <div class="field"><label>Фото скрипта</label><input type="file" accept="image/*" id="scPhoto"></div>
        <div class="field"><label>Источник (ссылка, необязательно)</label><input id="scSrc" placeholder="https://..."></div>
      </div>
      <button class="btn" onclick="publishScript()">Опубликовать скрипт</button>
      ` : `<div style="color:#ff8a8a;font-size:13px">У вас нет лицензии. Купите лицензию во вкладке «Купить лицензию».</div>`}
    </div>
    <div class="card">
      <h3>Опубликованные скрипты</h3>
      <div id="scriptList"></div>
    </div>
  </div>`;
  renderScriptList();
}
function renderScriptList(){
  const box = document.getElementById('scriptList');
  if(!box) return;
  const approved = scripts.filter(s=>s.approved);
  if(!approved.length){ box.innerHTML = `<div style="color:#8a7d80;font-size:13px">Пока нет одобренных скриптов.</div>`; return; }
  box.innerHTML = approved.map(s=>`
    <div class="script-card">
      <h4>${escapeHtml(s.title)}</h4>
      <div class="desc">${escapeHtml(s.desc)}</div>
      <div class="code">${escapeHtml(s.code)}</div>
      ${s.photo?`<img src="${s.photo}" style="max-width:180px;border-radius:8px;margin-bottom:8px;cursor:pointer" onclick="showImg('${s.photo}')">`:''}
      ${s.src?`<div style="font-size:11px;color:#8a7d80;margin-bottom:8px">Источник: ${escapeHtml(s.src)}</div>`:''}
      <div class="stats">
        <span>📋 Скопировали: ${s.copies||0}</span>
        <span>👥 Пользуются: ${s.uses||0}</span>
        <span>Автор: @${escapeHtml(s.author)}</span>
      </div>
      <button class="btn small" onclick="copyScript(${s.id})">Скопировать</button>
      <button class="btn small ghost" onclick="useScript(${s.id})">Я использую</button>
      ${s.author===currentUser.login ? `<button class="btn small ghost" onclick="deleteOwnScript(${s.id})">🗑 Удалить</button>` : ''}
    </div>
  `).join('');
}
function publishScript(){
  const desc = document.getElementById('scDesc').value.trim();
  const code = document.getElementById('scCode').value.trim();
  const src  = document.getElementById('scSrc').value.trim();
  const ph   = document.getElementById('scPhoto').files[0];
  if(!desc || !code){ toast('Заполните описание и код'); return; }
  const finish = photo=>{
    const id = Date.now();
    scripts.push({id, title: currentUser.nickname||currentUser.login, desc, code, src, photo, author:currentUser.login, approved:false, copies:0, uses:0});
    DB.set('scripts', scripts);
    const arr = getMsgs('support');
    arr.push({text:`Заявка на публикацию скрипта.\nОписание: ${desc}\nКод:\n${code}`, mine:true, time:nowTime()});
    saveMsgs('support', arr);
    requestAnimationFrame(()=>{
      const a2 = getMsgs('support');
      a2.push({text:'Ваша заявка принята в очередь. Ожидайте одобрения администратора.', mine:false, time:nowTime()});
      saveMsgs('support', a2);
      if(activeChat==='support') renderMessages('support');
      notifySound();
    });
    openChat('support');
    toast('Заявка отправлена на модерацию');
  };
  if(ph){
    const r = new FileReader();
    r.onload = ()=>finish(r.result);
    r.readAsDataURL(ph);
  } else finish('');
}
function copyScript(id){
  const s = scripts.find(x=>x.id===id); if(!s) return;
  navigator.clipboard.writeText(s.code).then(()=>{
    s.copies = (s.copies||0)+1; DB.set('scripts', scripts);
    renderScriptList();
    toast('Скрипт скопирован');
  }).catch(()=>toast('Не удалось скопировать'));
}
function useScript(id){
  const s = scripts.find(x=>x.id===id); if(!s) return;
  s.uses = (s.uses||0)+1; DB.set('scripts', scripts);
  renderScriptList();
  toast('Отмечено: вы используете скрипт');
}
function deleteOwnScript(id){
  const s = scripts.find(x=>x.id===id);
  if(!s || s.author!==currentUser.login) return;
  if(!confirm('Удалить ваш скрипт «'+s.title+'»?')) return;
  scripts = scripts.filter(x=>x.id!==id);
  DB.set('scripts', scripts);
  renderScriptList();
  toast('Скрипт удалён');
}

/* ============================================================
   ЛИЦЕНЗИЯ
   ============================================================ */
function renderLicense(){
  const area = document.getElementById('mainArea');
  area.innerHTML = `<div class="panel">
    <div class="card" style="text-align:center">
      <h3>💳 Лицензия Script|Exsut</h3>
      <div class="license-wrap">
        <div class="card3d">
          <div class="inner">
            <div class="face">
              <div class="chip"></div>
              <div class="gold">ЛИЦЕНЗИЯ ВЫДАЁТСЯ<br>ТОЛЬКО ЧЕРЕЗ АДМИН-ПАНЕЛЬ</div>
              <div class="green">Script|Exsut</div>
            </div>
            <div class="face back">
              <div class="gold">ДОСТУП К ПУБЛИКАЦИИ<br>MM2 СКРИПТОВ</div>
              <div class="green">${LICENSE_PRICE} ₽ / навсегда</div>
            </div>
          </div>
        </div>
        <button class="btn gold" style="width:auto;padding:14px 40px" onclick="renderBuyPanel()">Купить лицензию</button>
      </div>
    </div>
    <div id="buyPanel"></div>
  </div>`;
}
function renderBuyPanel(){
  const box = document.getElementById('buyPanel');
  box.innerHTML = `<div class="card">
    <h3>Оплата лицензии</h3>
    <p style="font-size:14px;margin-bottom:8px">Номер карты: <b style="color:#e8c65a;font-size:16px">${CARD_NUMBER}</b></p>
    <p style="font-size:14px;margin-bottom:4px">Банк: ${CARD_BANK}</p>
    <p style="font-size:14px;margin-bottom:12px">Получатель: ${CARD_NAME}</p>
    <div style="background:#120c13;border:1px solid #2a1a22;border-radius:10px;padding:12px;font-size:13px;color:#b9a3a6;margin-bottom:12px">
      Инструкция: переведите ${LICENSE_PRICE} ₽ на карту, затем прикрепите фото перевода, укажите номер транзакции и нажмите «Подтвердить перевод».
    </div>
    <div class="field"><label>Номер транзакции</label><input id="txNumber" placeholder="например: 123456789"></div>
    <div class="field"><label>Фото перевода</label><input type="file" accept="image/*" id="txPhoto"></div>
    <button class="btn" onclick="submitTx()">Подтвердить перевод</button>
    <div id="txStatus" style="margin-top:12px"></div>
  </div>`;
}
function submitTx(){
  const num = document.getElementById('txNumber').value.trim();
  const ph  = document.getElementById('txPhoto').files[0];
  if(!num){ toast('Введите номер транзакции'); return; }
  if(!ph){ toast('Прикрепите фото перевода'); return; }
  const r = new FileReader();
  r.onload = ()=>{
    txs.push({id:Date.now(), login:currentUser.login, amount:LICENSE_PRICE, txNumber:num, photo:r.result, status:'pending', time:Date.now()});
    DB.set('txs', txs);
    document.getElementById('txStatus').innerHTML = `<div style="color:#e8c65a;font-size:13px">Обновляем данные, ждём ответа администратора о одобрении лицензии…</div>`;
    toast('Транзакция отправлена');
  };
  r.readAsDataURL(ph);
}

/* ============================================================
   НАСТРОЙКИ
   ============================================================ */
function renderSettings(){
  const u = currentUser;
  const area = document.getElementById('mainArea');
  area.innerHTML = `<div class="panel">
    <div class="card">
      <h3>⚙️ Настройки аккаунта</h3>
      <div class="field">
        <label><input type="checkbox" id="setCall" ${u.canCall?'checked':''}> Разрешить звонки</label>
      </div>
      <div class="field">
        <label><input type="checkbox" id="setWrite" ${u.canWrite?'checked':''}> Разрешить писать сообщения</label>
      </div>
      <button class="btn" onclick="saveSettings()">Сохранить настройки</button>
    </div>
    <div class="card">
      <h3>Выход</h3>
      <button class="btn ghost" onclick="logout()">Выйти из аккаунта</button>
    </div>
  </div>`;
}
function saveSettings(){
  currentUser.canCall = document.getElementById('setCall').checked;
  currentUser.canWrite = document.getElementById('setWrite').checked;
  users[currentUser.login] = currentUser;
  DB.set('users', users);
  toast('Настройки сохранены');
}
function logout(){
  session = null; DB.set('session', null);
  currentUser = null;
  document.getElementById('app').classList.remove('active');
  document.getElementById('auth').classList.add('active');
  toggleAuth('login');
}

/* ============================================================
   АДМИН-ПАНЕЛЬ
   ============================================================ */
function renderAdmin(){
  if(!currentUser.admin){ toast('Доступ только для администратора'); return; }
  const area = document.getElementById('mainArea');
  const pendingScripts = scripts.filter(s=>!s.approved);
  const approvedScripts = scripts.filter(s=>s.approved);
  const pendingTx = txs.filter(t=>t.status==='pending');
  const allUsers = Object.values(users);

  area.innerHTML = `<div class="panel">
    <div class="card">
      <h3>🛡 История игроков</h3>
      <table>
        <tr><th>Логин</th><th>Пароль</th><th>Никнейм</th><th>Телефон</th><th>Статус</th><th>Действия</th></tr>
        ${allUsers.map(u=>`<tr>
          <td>@${escapeHtml(u.login)}</td>
          <td style="color:#ff8a8a">${escapeHtml(u.password)}</td>
          <td>${escapeHtml(u.nickname||'')}</td>
          <td>${escapeHtml(u.phone||'')}</td>
          <td>
            ${u.blocked?'<span class="tag bad">БЛОК</span>':'<span class="tag ok">АКТИВЕН</span>'}
            ${u.licensed?'<span class="tag ok">ЛИЦЕНЗИЯ</span>':''}
            ${u.verified?'<span class="tag gold">✔</span>':''}
            ${u.admin?'<span class="tag gold">АДМИН</span>':''}
          </td>
          <td>
            <button class="btn small" onclick="adminLicense('${u.login}')">Выдать лицензию</button>
            <button class="btn small ghost" onclick="adminUnlicense('${u.login}')">Снять лицензию</button>
            <button class="btn small ghost" onclick="adminVerify('${u.login}')">Верифицировать</button>
            <button class="btn small ghost" onclick="adminBlock('${u.login}')">${u.blocked?'Разблокировать':'Заблокировать'}</button>
            <button class="btn small ghost" onclick="adminResetPass('${u.login}')">Сбросить пароль</button>
            <button class="btn small ghost" onclick="adminDelete('${u.login}')">Удалить</button>
          </td>
        </tr>`).join('')}
      </table>
    </div>

    <div class="card">
      <h3>📜 Заявки на скрипты (${pendingScripts.length})</h3>
      ${pendingScripts.length? pendingScripts.map(s=>`
        <div class="script-card">
          <h4>@${escapeHtml(s.author)}</h4>
          <div class="desc">${escapeHtml(s.desc)}</div>
          <div class="code">${escapeHtml(s.code)}</div>
          ${s.photo?`<img src="${s.photo}" style="max-width:160px;border-radius:8px;margin-bottom:8px">`:''}
          <button class="btn small gold" onclick="approveScript(${s.id})">Одобрить</button>
          <button class="btn small ghost" onclick="rejectScript(${s.id})">Отклонить</button>
        </div>
      `).join('') : '<div style="color:#8a7d80;font-size:13px">Нет заявок</div>'}
    </div>

    <div class="card">
      <h3>💳 Транзакции игроков (${pendingTx.length})</h3>
      ${pendingTx.length? pendingTx.map(t=>`
        <div class="script-card">
          <h4>@${escapeHtml(t.login)} — ${t.amount} ₽</h4>
          <div class="desc">Транзакция №${escapeHtml(t.txNumber)}</div>
          <img src="${t.photo}" style="max-width:200px;border-radius:8px;margin-bottom:8px;cursor:pointer" onclick="showImg('${t.photo}')">
          <button class="btn small gold" onclick="approveTx(${t.id})">Подтвердить (деньги пришли)</button>
          <button class="btn small ghost" onclick="rejectTx(${t.id})">Перевод не пришёл</button>
        </div>
      `).join('') : '<div style="color:#8a7d80;font-size:13px">Нет транзакций</div>'}
    </div>

    <div class="card">
      <h3>📜 Опубликованные скрипты (${approvedScripts.length})</h3>
      ${approvedScripts.length ? approvedScripts.map(s=>`
        <div class="script-card">
          <h4>${escapeHtml(s.title)} <span style="color:#8a7d80;font-size:12px">(@${escapeHtml(s.author)})</span></h4>
          <div class="desc">${escapeHtml(s.desc)}</div>
          <div class="code">${escapeHtml(s.code)}</div>
          ${s.photo?`<img src="${s.photo}" style="max-width:160px;border-radius:8px;margin-bottom:8px">`:''}
          <div class="stats">
            <span>📋 Скопировали: ${s.copies||0}</span>
            <span>👥 Пользуются: ${s.uses||0}</span>
          </div>
          <button class="btn small ghost" onclick="adminDeleteScript(${s.id})">🗑 Удалить скрипт</button>
        </div>
      `).join('') : '<div style="color:#8a7d80;font-size:13px">Нет опубликованных скриптов</div>'}
    </div>

    <div class="card">
      <h3>📊 Статистика</h3>
      <div class="stats" style="display:flex;gap:20px;flex-wrap:wrap">
        <div>👥 Игроков: <b>${allUsers.length}</b></div>
        <div>🚫 Заблокировано: <b>${allUsers.filter(u=>u.blocked).length}</b></div>
        <div>💳 С лицензией: <b>${allUsers.filter(u=>u.licensed).length}</b></div>
        <div>📜 Скриптов: <b>${scripts.length}</b></div>
        <div>⏳ Заявок: <b>${pendingScripts.length}</b></div>
        <div>🧾 Транзакций: <b>${txs.length}</b></div>
      </div>
    </div>

    <div class="card">
      <h3>📢 Рассылка всем</h3>
      <div class="field"><label>Текст уведомления</label><input id="broadcastText" placeholder="Введите сообщение…"></div>
      <button class="btn" onclick="adminBroadcast()">Отправить всем</button>
    </div>

    <div class="card">
      <h3>🔎 Поиск игрока</h3>
      <div class="field"><input id="adminFindLogin" placeholder="Логин игрока…"></div>
      <button class="btn ghost small" onclick="adminFind()">Найти</button>
      <div id="adminFindResult" style="margin-top:10px"></div>
    </div>

    <div class="card">
      <h3>📦 Экспорт данных</h3>
      <button class="btn ghost small" onclick="adminExport()">Скачать JSON (все данные)</button>
    </div>
  </div>`;
}

function adminLicense(login){
  if(!users[login]) return;
  users[login].licensed = true;
  DB.set('users', users);
  toast('Лицензия выдана @'+login);
  renderAdmin();
}
function adminUnlicense(login){
  if(!users[login]) return;
  users[login].licensed = false;
  DB.set('users', users);
  toast('Лицензия снята с @'+login);
  renderAdmin();
}
function adminVerify(login){
  if(!users[login]) return;
  users[login].verified = !users[login].verified;
  DB.set('users', users);
  renderAdmin();
}
function adminBlock(login){
  if(!users[login] || users[login].admin) return;
  users[login].blocked = !users[login].blocked;
  DB.set('users', users);
  renderAdmin();
}
function adminResetPass(login){
  if(!users[login]) return;
  const nw = prompt('Новый пароль для @'+login+':');
  if(!nw) return;
  users[login].password = nw;
  DB.set('users', users);
  toast('Пароль изменён');
  renderAdmin();
}
function adminDelete(login){
  if(!users[login] || users[login].admin) return;
  if(!confirm('Удалить аккаунт @'+login+'?')) return;
  delete users[login];
  DB.set('users', users);
  renderAdmin();
}
function approveScript(id){
  const s = scripts.find(x=>x.id===id); if(!s) return;
  s.approved = true; DB.set('scripts', scripts);
  toast('Скрипт одобрен');
  renderAdmin();
}
function rejectScript(id){
  scripts = scripts.filter(x=>x.id!==id);
  DB.set('scripts', scripts);
  renderAdmin();
}
function adminDeleteScript(id){
  const s = scripts.find(x=>x.id===id);
  if(!s) return;
  if(!confirm('Удалить скрипт «' + (s.title||s.author) + '»? Это действие нельзя отменить.')) return;
  scripts = scripts.filter(x=>x.id!==id);
  DB.set('scripts', scripts);
  toast('Скрипт удалён');
  renderAdmin();
}
function approveTx(id){
  const t = txs.find(x=>x.id===id); if(!t) return;
  t.status = 'approved';
  if(users[t.login]) users[t.login].licensed = true;
  DB.set('txs', txs); DB.set('users', users);
  toast('Лицензия выдана @'+t.login);
  renderAdmin();
}
function rejectTx(id){
  const t = txs.find(x=>x.id===id); if(!t) return;
  t.status = 'rejected';
  DB.set('txs', txs);
  if(activeChat==='support') renderMessages('support');
  toast('Транзакция отклонена');
  renderAdmin();
}
function adminBroadcast(){
  const text = document.getElementById('broadcastText').value.trim();
  if(!text) return;
  Object.values(users).forEach(u=>{
    u.inbox = u.inbox || [];
    u.inbox.push({text, time:Date.now(), read:false});
  });
  DB.set('users', users);
  toast('Уведомление отправлено всем');
}
function adminFind(){
  const q = document.getElementById('adminFindLogin').value.trim().toLowerCase();
  const u = users[q];
  const box = document.getElementById('adminFindResult');
  if(!u){ box.innerHTML = '<div style="color:#ff8a8a">Игрок не найден</div>'; return; }
  box.innerHTML = `<div style="font-size:13px;line-height:1.6">
    <div>Логин: <b>@${escapeHtml(u.login)}</b></div>
    <div>Пароль: <b style="color:#ff8a8a">${escapeHtml(u.password)}</b></div>
    <div>Никнейм: ${escapeHtml(u.nickname||'')}</div>
    <div>Телефон: ${escapeHtml(u.phone||'')}</div>
    <div>Статус: ${u.blocked?'ЗАБЛОКИРОВАН':'АКТИВЕН'} · ${u.licensed?'ЛИЦЕНЗИЯ ЕСТЬ':'БЕЗ ЛИЦЕНЗИИ'}</div>
    <div style="margin-top:8px">
      <button class="btn small" onclick="adminLicense('${u.login}')">Выдать лицензию</button>
      <button class="btn small ghost" onclick="adminBlock('${u.login}')">${u.blocked?'Разблокировать':'Заблокировать'}</button>
    </div>
  </div>`;
}
function adminExport(){
  const data = { users, chats, scripts, txs, exportedAt: Date.now() };
  const blob = new Blob([JSON.stringify(data, null, 2)], {type:'application/json'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'script-exsut-backup.json';
  a.click();
  toast('Экспорт готов');
}

/* ============================================================
   АДМИН ПО УМОЛЧАНИЮ
   ============================================================ */
(function ensureAdmin(){
  if(!users[ADMIN_LOGIN]){
    users[ADMIN_LOGIN] = {
      login: ADMIN_LOGIN, password: ADMIN_PASS, nickname: 'miki',
      phone: '+1 000 111', numbers: ['+1 000 111', '+888 0800 1488'],
      avatar:'', bg:'', bio:'Корпорация Exsut', stories:[], friends:[],
      verified:true, licensed:true, blocked:false,
      canCall:true, canWrite:true, admin:true,
      inbox:[],
      createdAt: Date.now()
    };
    DB.set('users', users);
  }
})();

/* Закрытие модалок по фону */
document.querySelectorAll('.modal').forEach(m=>{
  m.addEventListener('click', e=>{ if(e.target===m) m.classList.remove('active'); });
});