/* ============================================================
   КОНФИГ FIREBASE
   ============================================================ */
const firebaseConfig = {
  apiKey: "AIzaSyCcjleYfaiRKLm2p8Oc7M7SmwWEZOpc0fQ",
  authDomain: "script-exsut.firebaseapp.com",
  projectId: "script-exsut",
  storageBucket: "script-exsut.firebasestorage.app",
  messagingSenderId: "541833856320",
  appId: "1:541833856320:web:826d640f024a368a0e26a5",
  measurementId: "G-MMSCCG5LTM"
};

const ADMIN_LOGIN = 'miki';
const ADMIN_PASS  = 'artemiliked';
const ANON_PASS   = 'artemiliked';
const LICENSE_PRICE = 320;
const TX_START_NUMBER = 1200;
const PAY_TIMEOUT_MIN = 15;
const CARD_NUMBER = '2202 2033 2444 5555';
const CARD_BANK = 'Сбербанк';
const CARD_NAME = 'Иван Иванов';
const BACKGROUND_IMAGE = `url("graveyard.jpg")`;

/* FIREBASE */
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js';
import {
  getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword,
  onAuthStateChanged, signOut
} from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js';
import {
  getFirestore, doc, setDoc, getDoc, updateDoc, deleteDoc,
  collection, addDoc, onSnapshot, query, orderBy
} from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js';

const fbApp = initializeApp(firebaseConfig);
const auth = getAuth(fbApp);
const db = getFirestore(fbApp);

/* СОСТОЯНИЕ */
let currentUser = null;
let usersCache = {};
let activeChat = null;
let unsubMessages = null;
let unsubUsers = null;
let unsubScripts = null;
let unsubTxs = null;
let unsubReports = null;
let unsubAccountReports = null;
let unsubModLogs = null;
let unsubCalls = null;
let callState = { active:false, type:null, stream:null, recorder:null, chunks:[] };
let callsCache = [];
let reportsCache = [];
let accountReportsCache = [];
let modLogsCache = [];
let searchResults = [];
let scriptsCache = [];
let txsCache = [];
let payTimer = null;
let currentTx = null;

/* ЗВУК */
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
function escapeHtml(s){
  return String(s).replace(/[&<>"']/g, m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
}
function nowTime(){
  const d = new Date();
  return d.getHours().toString().padStart(2,'0')+':'+d.getMinutes().toString().padStart(2,'0');
}
function fmtDate(ts){
  if(!ts) return '—';
  const d = new Date(ts);
  return d.toLocaleDateString('ru-RU') + ' ' + d.toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'});
}

/* ЗАГРУЗКА */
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
    setTimeout(()=>{ document.getElementById('loader').style.display='none'; }, 400);
  }
  document.getElementById('loadBar').style.width = loadProgress+'%';
  document.getElementById('loadPct').textContent = Math.floor(loadProgress)+'%';
}, 100);

/* СТРАНЫ */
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

/* АВТОРИЗАЦИЯ */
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

/* ВХОД АДМИНА НАПРЯМУЮ */
async function adminDirectLogin(){
  const adminRef = doc(db,'users',ADMIN_LOGIN);
  let data;
  try{
    const snap = await getDoc(adminRef);
    if(snap.exists()) data = snap.data();
    else {
      await setDoc(adminRef, {
        login: ADMIN_LOGIN, nickname:'miki',
        phone:'+1 000 111', numbers:['+1 000 111','+888 0800 1488'],
        avatar:'', bg:'', bio:'Корпорация Exsut', stories:[], friends:[],
        verified:true, licensed:true, blocked:false,
        canCall:true, canWrite:true, admin:true,
        inbox:[], showPhone:true, avatarHistory:[],
        accountReports:0, blockReason:'', blockUntil:0, blockedBy:'', appealText:'',
        createdAt: Date.now()
      });
      data = (await getDoc(adminRef)).data();
    }
  }catch(err){
    data = {
      login: ADMIN_LOGIN, nickname:'miki',
      phone:'+1 000 111', numbers:['+1 000 111','+888 0800 1488'],
      avatar:'', bg:'', bio:'Корпорация Exsut', stories:[], friends:[],
      verified:true, licensed:true, blocked:false,
      canCall:true, canWrite:true, admin:true,
      inbox:[], showPhone:true, avatarHistory:[],
      accountReports:0, blockReason:'', blockUntil:0, blockedBy:'', appealText:'',
      createdAt: Date.now()
    };
  }
  currentUser = {login: ADMIN_LOGIN, ...data};
  document.getElementById('auth').classList.remove('active');
  enterApp();
  subscribeUsers();
  subscribeScripts();
  subscribeTxs();
  subscribeReports();
  subscribeAccountReports();
  subscribeModLogs();
  subscribeCalls();
  toast('Вход выполнен как администратор');
}

async function doRegister(){
  const login = document.getElementById('regLogin').value.trim().toLowerCase();
  const p1 = document.getElementById('regPass').value;
  const p2 = document.getElementById('regPass2').value;
  const phone = document.getElementById('regPhone').value;
  if(!login || !p1){ toast('Заполните логин и пароль'); return; }
  if(p1 !== p2){ toast('Пароли не совпадают'); return; }
  if(p1.length < 6){ toast('Пароль минимум 6 символов'); return; }
  if(!/^[a-z0-9_]{3,20}$/.test(login)){ toast('Логин: 3-20 символов, a-z 0-9 _'); return; }
  if(login === ADMIN_LOGIN){ toast('Этот логин зарезервирован'); return; }
  try{
    const email = login + '@exsut.local';
    await createUserWithEmailAndPassword(auth, email, p1);
    await setDoc(doc(db,'users',login), {
      login, nickname:login, phone,
      avatar:'', bg:'', bio:'', stories:[], friends:[],
      verified:false, licensed:false, blocked:false,
      canCall:true, canWrite:true, admin:false,
      numbers:[], inbox:[], showPhone:true, avatarHistory:[],
      accountReports:0, blockReason:'', blockUntil:0, blockedBy:'', appealText:'',
      createdAt: Date.now()
    });
    await signOut(auth);
    toast('Аккаунт создан! Войдите.');
    toggleAuth('login');
    document.getElementById('loginLogin').value = login;
  }catch(e){
    toast('Ошибка: ' + (e.code === 'auth/email-already-in-use' ? 'логин занят' : e.message));
  }
}

async function doLogin(){
  const login = document.getElementById('loginLogin').value.trim().toLowerCase();
  const pass = document.getElementById('loginPass').value;
  if(!login || !pass){ toast('Введите логин и пароль'); return; }

  if(login === ADMIN_LOGIN && pass === ADMIN_PASS){
    await adminDirectLogin();
    return;
  }

  try{
    await signInWithEmailAndPassword(auth, login + '@exsut.local', pass);
  }catch(e){
    toast('Неверный логин или пароль');
  }
}
function logout(){
  try{ signOut(auth); }catch(e){}
  currentUser = null;
  if(unsubUsers) unsubUsers();
  if(unsubScripts) unsubScripts();
  if(unsubTxs) unsubTxs();
  if(unsubReports) unsubReports();
  if(unsubAccountReports) unsubAccountReports();
  if(unsubModLogs) unsubModLogs();
  if(unsubCalls) unsubCalls();
  if(unsubMessages){ unsubMessages(); unsubMessages = null; }
  if(payTimer){ clearInterval(payTimer); payTimer = null; }
  document.getElementById('app').classList.remove('active');
  document.getElementById('auth').classList.add('active');
  toggleAuth('login');
}

/* СОСТОЯНИЕ АВТОРИЗАЦИИ */
onAuthStateChanged(auth, async (fbUser)=>{
  if(fbUser){
    const login = fbUser.email.split('@')[0];
    if(login === ADMIN_LOGIN){ await adminDirectLogin(); return; }
    try{
      const snap = await getDoc(doc(db,'users',login));
      if(!snap.exists()){ toast('Профиль не найден'); signOut(auth); return; }
      const data = snap.data();
      if(data.blocked || (data.blockUntil && data.blockUntil > Date.now())){
        const until = data.blockUntil ? fmtDate(data.blockUntil) : 'навсегда';
        toast(`Аккаунт заблокирован до ${until}. Причина: ${data.blockReason||'не указана'}. Обжалование: напишите в поддержку.`);
        signOut(auth);
        return;
      }
      currentUser = {login, ...data};
      document.getElementById('auth').classList.remove('active');
      enterApp();
      subscribeUsers();
      subscribeScripts();
      subscribeTxs();
      subscribeReports();
      subscribeAccountReports();
      subscribeModLogs();
      subscribeCalls();
    }catch(err){
      toast('Ошибка доступа: ' + err.message);
    }
  } else if(!currentUser){
    document.getElementById('app').classList.remove('active');
    document.getElementById('auth').classList.add('active');
  }
});

/* ПОДПИСКИ */
function subscribeUsers(){
  if(unsubUsers) unsubUsers();
  unsubUsers = onSnapshot(collection(db,'users'), snap=>{
    usersCache = {};
    snap.forEach(d=>{ usersCache[d.id] = d.data(); });
    renderChatList();
    if(document.getElementById('mainArea').innerHTML.includes('История игроков')) renderAdmin();
  }, err=>{ console.warn('users:', err.message); });
}
function subscribeScripts(){
  if(unsubScripts) unsubScripts();
  unsubScripts = onSnapshot(collection(db,'scripts'), snap=>{
    scriptsCache = [];
    snap.forEach(d=>scriptsCache.push({id:d.id, ...d.data()}));
    if(document.getElementById('scriptList')) renderScriptList();
    if(document.getElementById('mainArea').innerHTML.includes('Заявки на скрипты')) renderAdmin();
  }, err=>{ console.warn('scripts:', err.message); });
}
function subscribeTxs(){
  if(unsubTxs) unsubTxs();
  unsubTxs = onSnapshot(collection(db,'txs'), snap=>{
    txsCache = [];
    snap.forEach(d=>txsCache.push({id:d.id, ...d.data()}));
    if(document.getElementById('mainArea').innerHTML.includes('Транзакции игроков')) renderAdmin();
    if(document.getElementById('mainArea').innerHTML.includes('Списания')) renderProfile();
  }, err=>{ console.warn('txs:', err.message); });
}
function subscribeReports(){
  if(unsubReports) unsubReports();
  unsubReports = onSnapshot(collection(db,'reports'), snap=>{
    reportsCache = [];
    snap.forEach(d=>reportsCache.push({id:d.id, ...d.data()}));
    if(document.getElementById('mainArea').innerHTML.includes('Жалобы на сообщения')) renderAdmin();
  }, err=>{ console.warn('reports:', err.message); });
}
function subscribeAccountReports(){
  if(unsubAccountReports) unsubAccountReports();
  unsubAccountReports = onSnapshot(collection(db,'accountReports'), snap=>{
    accountReportsCache = [];
    snap.forEach(d=>accountReportsCache.push({id:d.id, ...d.data()}));
    if(document.getElementById('mainArea').innerHTML.includes('Жалобы на аккаунты')) renderAdmin();
  }, err=>{ console.warn('accountReports:', err.message); });
}
function subscribeModLogs(){
  if(unsubModLogs) unsubModLogs();
  unsubModLogs = onSnapshot(collection(db,'modLogs'), snap=>{
    modLogsCache = [];
    snap.forEach(d=>modLogsCache.push({id:d.id, ...d.data()}));
  }, err=>{ console.warn('modLogs:', err.message); });
}
function subscribeCalls(){
  if(unsubCalls) unsubCalls();
  unsubCalls = onSnapshot(collection(db,'calls'), snap=>{
    callsCache = [];
    snap.forEach(d=>callsCache.push({id:d.id, ...d.data()}));
    if(document.getElementById('mainArea').innerHTML.includes('Звонки (')) renderAdmin();
  }, err=>{ console.warn('calls:', err.message); });
}

/* ВХОД В ПРИЛОЖЕНИЕ */
function enterApp(){
  document.getElementById('app').classList.add('active');
  renderNav();
  openChat('support');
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
  document.getElementById('topbar').style.display='none';
  if(view==='chats'){ renderChatList(); openChat(activeChat||'support'); }
  else if(view==='profile') renderProfile();
  else if(view==='scripts') renderScripts();
  else if(view==='license') renderLicense();
  else if(view==='settings') renderSettings();
  else if(view==='admin') renderAdmin();
}

/* ЧАТЫ */
function chatKey(other){ return [currentUser.login, other].sort().join('__'); }
function renderSearch(){
  const q = document.getElementById('globalSearch').value.trim().toLowerCase();
  searchResults = q ? Object.keys(usersCache).filter(l=>l.includes(q) && l!==currentUser.login) : [];
  renderChatList();
}
function avatarHtml(u){
  if(u && u.blocked){
    return `<div class="avatar blocked" onclick="event.stopPropagation();openProfileCard('${u.login}')">
      <img src="data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' fill='#1a0a0a'/><path d='M8 48 Q32 38 56 48 L56 60 L8 60 Z' fill='#2a1a10'/><rect x='22' y='18' width='20' height='26' rx='4' fill='#6b6b6b'/><rect x='26' y='22' width='12' height='4' fill='#3a3a3a'/><path d='M30 18 L30 10 L34 10 L34 18' fill='#4a4a4a'/><path d='M16 52 Q32 46 48 52' stroke='#8b0000' stroke-width='2' fill='none'/></svg>`)}">
    </div>`;
  }
  if(u && u.avatar) return `<div class="avatar" onclick="event.stopPropagation();openProfileCard('${u.login}')"><img src="${u.avatar}"></div>`;
  const ch = (u && (u.nickname||u.login) || '?')[0].toUpperCase();
  return `<div class="avatar" onclick="event.stopPropagation();openProfileCard('${u?u.login:''}')">${ch}</div>`;
}
function renderChatList(){
  const list = document.getElementById('chatList');
  if(!list) return;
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
      const u = usersCache[l];
      html += `<div class="chat-item" onclick="openChat('${l}')">
        ${avatarHtml(u)}
        <div class="chat-meta">
          <div class="chat-name" onclick="event.stopPropagation();openProfileCard('${l}')">${escapeHtml(u.nickname||l)} ${u.verified?'<span class="verified">✔</span>':''}</div>
          <div class="chat-prev">@${l}</div>
        </div>
        <button class="btn small" onclick="event.stopPropagation();addFriend('${l}')">+</button>
      </div>`;
    });
  }

  (currentUser.friends||[]).forEach(other=>{
    const u = usersCache[other]; if(!u) return;
    html += `<div class="chat-item ${activeChat===other?'active':''}" onclick="openChat('${other}')">
      ${avatarHtml(u)}
      <div class="chat-meta">
        <div class="chat-name" onclick="event.stopPropagation();openProfileCard('${other}')">${escapeHtml(u.nickname||other)} ${u.verified?'<span class="verified">✔</span>':''}</div>
        <div class="chat-prev">@${other}</div>
      </div>
    </div>`;
  });
  list.innerHTML = html;
}
async function addFriend(login){
  if(!currentUser.friends.includes(login)){
    currentUser.friends.push(login);
    try{ await updateDoc(doc(db,'users',currentUser.login), {friends: currentUser.friends}); }catch(e){}
    toast('Добавлено в друзья');
  }
  openChat(login);
}
function openChat(other){
  activeChat = other;
  if(unsubMessages){ unsubMessages(); unsubMessages = null; }
  renderChatList();
  document.getElementById('topbar').style.display='flex';

  let title, sub, uid=null;
  if(other==='support'){ title = 'Поддержка'; sub = 'Администрация Script|Exsut'; }
  else {
    const u = usersCache[other];
    if(!u){ toast('Игрок не найден'); return; }
    title = (u.nickname||other) + (u.verified?' ✔':'');
    sub = '@'+other;
    uid = other;
  }
  document.getElementById('topWho').innerHTML =
    `<span style="cursor:pointer" onclick="${uid?`openProfileCard('${uid}')`:''}">${escapeHtml(title)}</span>
     <span style="color:#8a7d80;font-size:12px">${escapeHtml(sub)}</span>`;

  const area = document.getElementById('mainArea');
  area.innerHTML = `
    <div class="messages" id="messages"></div>
    <div class="typing" id="typing"></div>
    <div class="composer">
      <button class="icon-btn" title="Фото" onclick="attachPhoto()">🖼</button>
      <button class="icon-btn" title="Голосовое" id="voiceBtn" onclick="toggleVoice()">🎤</button>
      <input type="text" id="msgInput" placeholder="Напишите сообщение…" onkeydown="if(event.key==='Enter')sendMsg()">
      <button class="icon-btn" title="Отправить" onclick="sendMsg()">➤</button>
    </div>`;

  const key = other==='support' ? 'support__'+currentUser.login : chatKey(other);
  const msgsRef = collection(db,'chats',key,'messages');
  const q = query(msgsRef, orderBy('time'));
  unsubMessages = onSnapshot(q, snap=>{
    const box = document.getElementById('messages');
    if(!box) return;
    const msgs = [];
    snap.forEach(d=>msgs.push({id:d.id, ...d.data()}));
    box.innerHTML = msgs.map(m=>renderMsg(m)).join('');
    box.scrollTop = box.scrollHeight;
  }, err=>{ console.warn('messages:', err.message); });
}
function renderMsg(m){
  let media = '';
  if(m.type==='image') media = `<img class="att" src="${m.media}" onclick="showImg('${m.media}')">`;
  if(m.type==='audio') media = `<audio controls src="${m.media}"></audio>`;
  const mine = m.from === currentUser.login;
  const tools = mine ? `<div class="tools">
      <button onclick="editMsg('${m.id}')">✎</button>
      <button onclick="delMsg('${m.id}')">🗑</button>
    </div>` : `<div class="tools">
      <button onclick="reportMsg('${m.id}','${escapeHtml(m.from)}','${escapeHtml(m.text||'')}')">⚠️</button>
    </div>`;
  return `<div class="msg ${mine?'mine':'other'}">
    ${tools}
    ${media}
    <div>${escapeHtml(m.text||'')}</div>
    <div class="meta">${m.timeStr||''} ${m.edited?'· изменено':''}</div>
  </div>`;
}
async function sendMsg(){
  if(activeChat!=='support'){
    const u = usersCache[activeChat];
    if(u && !u.canWrite){ toast('Пользователь запретил сообщения'); return; }
  }
  if(!currentUser.canWrite && !currentUser.admin){ toast('Вы запретили себе писать'); return; }
  const inp = document.getElementById('msgInput');
  const text = inp.value.trim();
  if(!text) return;
  const key = activeChat==='support' ? 'support__'+currentUser.login : chatKey(activeChat);
  const msgsRef = collection(db,'chats',key,'messages');
  try{
    await addDoc(msgsRef, { from: currentUser.login, text, time: Date.now(), timeStr: nowTime() });
  }catch(e){ toast('Ошибка отправки: '+e.message); return; }
  inp.value='';
  if(activeChat==='support' && !currentUser.admin){
    setTimeout(async ()=>{
      try{
        await addDoc(msgsRef, { from:'support', text:'Ваша заявка принята в очередь. Ожидайте ответа администратора.', time: Date.now(), timeStr: nowTime() });
        notifySound();
      }catch(e){}
    }, 800);
  }
}
async function editMsg(msgId){
  const key = activeChat==='support' ? 'support__'+currentUser.login : chatKey(activeChat);
  const msgsRef = collection(db,'chats',key,'messages');
  const nw = prompt('Изменить сообщение:');
  if(!nw) return;
  try{ await updateDoc(doc(msgsRef,msgId), {text:nw, edited:true}); }catch(e){}
}
async function delMsg(msgId){
  const key = activeChat==='support' ? 'support__'+currentUser.login : chatKey(activeChat);
  const msgsRef = collection(db,'chats',key,'messages');
  try{ await deleteDoc(doc(msgsRef,msgId)); }catch(e){}
}
async function reportMsg(msgId, from, text){
  const reason = prompt('Причина жалобы:\n1 — спам\n2 — оскорбление\n3 — мошенничество\n4 — другое');
  if(!reason) return;
  const reasonMap = {'1':'спам','2':'оскорбление','3':'мошенничество','4':'другое'};
  const reasonText = reasonMap[reason.trim()] || 'другое';
  try{
    await addDoc(collection(db,'reports'), {
      msgId, from, text,
      reason: reasonText,
      reporter: currentUser.login,
      chatKey: activeChat==='support' ? 'support__'+currentUser.login : chatKey(activeChat),
      time: Date.now(),
      status: 'pending'
    });
    toast('Жалоба отправлена');
  }catch(e){ toast('Ошибка: '+e.message); }
}
async function reportAccount(login){
  if(!login || login === currentUser.login) return;
  const reasonText = prompt('Причина жалобы на аккаунт @'+login+':\n1 — спам\n2 — оскорбления\n3 — мошенничество\n4 — другое');
  if(!reasonText) return;
  const map = {'1':'спам','2':'оскорбления','3':'мошенничество','4':'другое'};
  const reason = map[reasonText.trim()] || 'другое';
  try{
    await addDoc(collection(db,'accountReports'), {
      target: login,
      reporter: currentUser.login,
      reason,
      time: Date.now(),
      status: 'pending',
      moderator: ''
    });
    // инкремент счётчика в профиле
    if(usersCache[login]){
      const cnt = (usersCache[login].accountReports||0) + 1;
      await updateDoc(doc(db,'users',login), {accountReports: cnt}).catch(()=>{});
    }
    toast('Жалоба на аккаунт отправлена');
  }catch(e){ toast('Ошибка: '+e.message); }
}
function attachPhoto(){
  const inp = document.createElement('input');
  inp.type='file'; inp.accept='image/*';
  inp.onchange = ()=>{
    const f = inp.files[0]; if(!f) return;
    const r = new FileReader();
    r.onload = async ()=>{
      const key = activeChat==='support' ? 'support__'+currentUser.login : chatKey(activeChat);
      try{
        await addDoc(collection(db,'chats',key,'messages'), {
          from: currentUser.login, text:'', type:'image', media:r.result,
          time: Date.now(), timeStr: nowTime()
        });
      }catch(e){ toast('Ошибка: '+e.message); }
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

/* ГОЛОСОВЫЕ */
let recorder = null, recChunks = [];
function toggleVoice(){
  if(recorder && recorder.state==='recording'){ recorder.stop(); return; }
  if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia){ toast('Микрофон недоступен'); return; }
  navigator.mediaDevices.getUserMedia({audio:true}).then(stream=>{
    recorder = new MediaRecorder(stream);
    recChunks = [];
    recorder.ondataavailable = e=>recChunks.push(e.data);
    recorder.onstop = async ()=>{
      const blob = new Blob(recChunks, {type:'audio/webm'});
      const r = new FileReader();
      r.onload = async ()=>{
        const key = activeChat==='support' ? 'support__'+currentUser.login : chatKey(activeChat);
        try{
          await addDoc(collection(db,'chats',key,'messages'), {
            from: currentUser.login, text:'', type:'audio', media:r.result,
            time: Date.now(), timeStr: nowTime()
          });
        }catch(e){ toast('Ошибка: '+e.message); }
      };
      r.readAsDataURL(blob);
      stream.getTracks().forEach(t=>t.stop());
      const vb = document.getElementById('voiceBtn');
      if(vb) vb.textContent='🎤';
    };
    recorder.start();
    document.getElementById('voiceBtn').textContent='⏹';
    toast('Запись… нажмите ещё раз для отправки');
    setTimeout(()=>{ if(recorder.state==='recording') recorder.stop(); }, 30000);
  }).catch(()=>toast('Нет доступа к микрофону'));
}

/* ЗВОНКИ С ЗАПИСЬЮ */
function startCall(type){
  if(activeChat==='support' && !currentUser.admin){ toast('В поддержку звонки недоступны'); return; }
  if(activeChat!=='support'){
    const u = usersCache[activeChat];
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

      callState.chunks = [];
      callState.recorder = new MediaRecorder(stream, {mimeType:'video/webm'});
      callState.recorder.ondataavailable = e=>{ if(e.data.size>0) callState.chunks.push(e.data); };
      callState.recorder.onstop = async ()=>{
        const blob = new Blob(callState.chunks, {type:'video/webm'});
        const reader = new FileReader();
        reader.onload = async ()=>{
          try{
            await addDoc(collection(db,'calls'), {
              from: currentUser.login,
              to: activeChat,
              type: type,
              time: Date.now(),
              recording: reader.result,
              status:'finished'
            });
            toast('Запись звонка сохранена');
          }catch(e){ toast('Ошибка сохранения записи: '+e.message); }
        };
        reader.readAsDataURL(blob);
      };
      callState.recorder.start();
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
  if(callState.recorder && callState.recorder.state==='recording'){
    callState.recorder.stop();
  }
  if(callState.stream) callState.stream.getTracks().forEach(t=>t.stop());
  callState = {active:false,type:null,stream:null,recorder:null,chunks:[]};
  document.getElementById('callModal').classList.remove('active');
}
function downloadRecording(callId){
  const c = callsCache.find(x=>x.id===callId);
  if(!c || !c.recording) return;
  const a = document.createElement('a');
  a.href = c.recording;
  a.download = `call_${c.from}_${c.to}_${c.time}.webm`;
  a.click();
  toast('Запись скачивается');
}

/* КАРТОЧКА ПРОФИЛЯ */
function openProfileCard(login){
  if(!login) return;
  const u = usersCache[login];
  if(!u) return;
  const isOwner = currentUser.login === login;
  const isAdmin = currentUser.admin;
  const canSeePhone = isOwner || isAdmin;
  const hist = (u.avatarHistory||[]).slice(-5).reverse();

  const box = document.getElementById('profileCardBox');
  box.innerHTML = `
    <div class="pc-avatar">${u.blocked ? `<img src="data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' fill='#1a0a0a'/><path d='M8 48 Q32 38 56 48 L56 60 L8 60 Z' fill='#2a1a10'/><rect x='22' y='18' width='20' height='26' rx='4' fill='#6b6b6b'/><rect x='26' y='22' width='12' height='4' fill='#3a3a3a'/><path d='M16 52 Q32 46 48 52' stroke='#8b0000' stroke-width='2' fill='none'/></svg>`)}">` : (u.avatar ? `<img src="${u.avatar}">` : (u.nickname||login)[0].toUpperCase())}</div>
    <h3>${escapeHtml(u.nickname||login)} ${u.verified?'<span class="verified">✔</span>':''}</h3>
    <div class="pc-login">@${escapeHtml(login)}</div>
    <div class="pc-row"><span class="k">Статус</span><span>${u.blocked?'<span class="tag bad">ЗАБЛОКИРОВАН</span>':'<span class="tag ok">АКТИВЕН</span>'}</span></div>
    <div class="pc-row"><span class="k">Верификация</span><span>${u.verified?'<span class="tag gold">✔ Подтверждён</span>':'<span class="tag">Нет</span>'}</span></div>
    <div class="pc-row"><span class="k">Лицензия</span><span>${u.licensed?'<span class="tag ok">Есть</span>':'<span class="tag">Нет</span>'}</span></div>
    ${canSeePhone ? `<div class="pc-row"><span class="k">Телефон</span><span>${escapeHtml(u.phone||'—')}</span></div>` : `<div class="pc-row"><span class="k">Телефон</span><span style="color:#8a7d80">Скрыт</span></div>`}
    ${u.bio ? `<div class="pc-row"><span class="k">О себе</span><span>${escapeHtml(u.bio)}</span></div>` : ''}
    ${u.blocked ? `<div class="pc-row"><span class="k">Блокировка до</span><span>${u.blockUntil?fmtDate(u.blockUntil):'навсегда'}</span></div>
      <div class="pc-row"><span class="k">Причина</span><span>${escapeHtml(u.blockReason||'—')}</span></div>
      <div class="pc-row"><span class="k">Обжалование</span><span>Напишите в поддержку</span></div>` : ''}
    ${hist.length ? `<div class="pc-history"><div class="section-title">История аватарок</div>${hist.map(a=>`<div class="h-item"><img src="${a.url||a}"><span style="font-size:11px;color:#8a7d80">${a.time?fmtDate(a.time):''}</span></div>`).join('')}</div>` : ''}
    ${!isOwner ? `<div style="margin-top:10px">
      <button class="btn small ghost" onclick="reportAccount('${login}')">⚠️ Пожаловаться на аккаунт</button>
    </div>` : ''}
    <div style="margin-top:14px"><button class="btn ghost small" onclick="closeModal('profileModal')">Закрыть</button></div>
  `;
  document.getElementById('profileModal').classList.add('active');
}

/* ПРОФИЛЬ */
function renderProfile(){
  const u = currentUser;
  const area = document.getElementById('mainArea');
  const numbers = u.numbers && u.numbers.length
    ? u.numbers.map(n=>`<div style="color:#e8c65a">${escapeHtml(n)}</div>`).join('')
    : `<div style="color:#8a7d80">${escapeHtml(u.phone||'')}</div>`;

  const myTx = txsCache.filter(t=>t.login === currentUser.login);
  const txHtml = myTx.length ? myTx.map(t=>`
    <div class="script-card">
      <h4>${escapeHtml(t.txNumber)} — ${t.amount} ₽</h4>
      <div class="desc">${fmtDate(t.time)} · Статус: <b>${t.status==='approved'?'Оплачено':t.status==='rejected'?'Отклонено':t.status==='expired'?'Просрочено':'Ожидает'}</b></div>
    </div>
  `).join('') : '<div style="color:#8a7d80;font-size:13px">Транзакций пока нет</div>';

  area.innerHTML = `<div class="panel">
    <div class="card">
      <div class="profile-head">
        ${avatarHtml(u)}
        <div class="pinfo">
          <h2 onclick="openProfileCard('${u.login}')" style="cursor:pointer">${escapeHtml(u.nickname||u.login)} ${u.verified?'<span class="verified">✔</span>':''}</h2>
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
      <div class="field"><label><input type="checkbox" id="pShowPhone" ${u.showPhone!==false?'checked':''}> Показывать номер телефона в карточке профиля</label></div>
      <button class="btn" onclick="saveProfile()">Сохранить</button>
    </div>

    <div class="card">
      <h3>Сторисы (до 3)</h3>
      <div class="stories" id="storiesBox"></div>
    </div>

    <div class="card">
      <h3>💳 Транзакции</h3>
      ${txHtml}
    </div>

    <div class="card">
      <h3>📉 Списания</h3>
      ${myTx.filter(t=>t.amount>0).length ? myTx.map(t=>`
        <div class="script-card">
          <h4>−${t.amount} ₽ · ${escapeHtml(t.txNumber)}</h4>
          <div class="desc">${fmtDate(t.time)} · ${t.status==='approved'?'Оплачено':t.status==='rejected'?'Отклонено':'Ожидает'}</div>
        </div>
      `).join('') : '<div style="color:#8a7d80;font-size:13px">Списаний нет</div>'}
    </div>
  </div>`;
  renderStories();
}
function uploadAvatar(inp){
  const f = inp.files[0]; if(!f) return;
  const r = new FileReader();
  r.onload = async ()=>{
    const hist = (currentUser.avatarHistory||[]).slice();
    if(currentUser.avatar) hist.push({url:currentUser.avatar, time:Date.now()});
    currentUser.avatar = r.result;
    currentUser.avatarHistory = hist;
    try{ await updateDoc(doc(db,'users',currentUser.login), {avatar:r.result, avatarHistory:hist}); }catch(e){}
    renderProfile(); toast('Аватарка обновлена');
  };
  r.readAsDataURL(f);
}
function uploadBg(inp){
  const f = inp.files[0]; if(!f) return;
  const r = new FileReader();
  r.onload = async ()=>{
    currentUser.bg = r.result;
    try{ await updateDoc(doc(db,'users',currentUser.login), {bg:r.result}); }catch(e){}
    toast('Фон обновлён');
  };
  r.readAsDataURL(f);
}
async function removeAvatar(){
  if(!currentUser.avatar) return;
  if(!confirm('Удалить аватарку?')) return;
  currentUser.avatar = '';
  try{ await updateDoc(doc(db,'users',currentUser.login), {avatar:''}); }catch(e){}
  renderProfile(); renderChatList(); toast('Аватарка удалена');
}
async function removeBg(){
  if(!currentUser.bg) return;
  if(!confirm('Удалить фон профиля?')) return;
  currentUser.bg = '';
  try{ await updateDoc(doc(db,'users',currentUser.login), {bg:''}); }catch(e){}
  renderProfile(); toast('Фон удалён');
}
async function saveProfile(){
  const nick = document.getElementById('pNick').value.trim();
  const bio = document.getElementById('pBio').value;
  const showPhone = document.getElementById('pShowPhone').checked;
  if(nick) currentUser.nickname = nick;
  currentUser.bio = bio;
  currentUser.showPhone = showPhone;
  try{ await updateDoc(doc(db,'users',currentUser.login), {nickname:currentUser.nickname, bio, showPhone}); }catch(e){}
  toast('Профиль сохранён');
  renderChatList();
}
function renderStories(){
  const box = document.getElementById('storiesBox');
  if(!box) return;
  let html = '';
  for(let i=0;i<3;i++){
    const s = (currentUser.stories||[])[i];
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
    r.onload = async ()=>{
      if(!currentUser.stories) currentUser.stories = [];
      currentUser.stories[i] = r.result;
      try{ await updateDoc(doc(db,'users',currentUser.login), {stories: currentUser.stories}); }catch(e){}
      renderStories();
    };
    r.readAsDataURL(f);
  };
  inp.click();
}
async function removeStory(i){
  if(!currentUser.stories || !currentUser.stories[i]) return;
  if(!confirm('Удалить сторис?')) return;
  currentUser.stories[i] = '';
  currentUser.stories = currentUser.stories.filter(Boolean);
  try{ await updateDoc(doc(db,'users',currentUser.login), {stories: currentUser.stories}); }catch(e){}
  renderStories();
  toast('Сторис удалён');
}

/* MM2 СКРИПТЫ */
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
  const approved = scriptsCache.filter(s=>s.approved);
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
      <button class="btn small" onclick="copyScript('${s.id}')">Скопировать</button>
      <button class="btn small ghost" onclick="useScript('${s.id}')">Я использую</button>
      ${s.author===currentUser.login ? `<button class="btn small ghost" onclick="deleteOwnScript('${s.id}')">🗑 Удалить</button>` : ''}
    </div>
  `).join('');
}
async function publishScript(){
  const desc = document.getElementById('scDesc').value.trim();
  const code = document.getElementById('scCode').value.trim();
  const src  = document.getElementById('scSrc').value.trim();
  const ph   = document.getElementById('scPhoto').files[0];
  if(!desc || !code){ toast('Заполните описание и код'); return; }
  const finish = async photo=>{
    try{
      await addDoc(collection(db,'scripts'), {
        title: currentUser.nickname||currentUser.login,
        desc, code, src, photo,
        author: currentUser.login,
        approved: false, copies:0, uses:0,
        createdAt: Date.now()
      });
      const key = 'support__'+currentUser.login;
      await addDoc(collection(db,'chats',key,'messages'), {
        from: currentUser.login,
        text: `Заявка на публикацию скрипта.\nОписание: ${desc}\nКод:\n${code}`,
        time: Date.now(), timeStr: nowTime()
      });
      setTimeout(async ()=>{
        try{
          await addDoc(collection(db,'chats',key,'messages'), {
            from:'support',
            text:'Ваша заявка принята в очередь. Ожидайте одобрения администратора.',
            time: Date.now(), timeStr: nowTime()
          });
          notifySound();
        }catch(e){}
      }, 900);
    }catch(e){ toast('Ошибка: '+e.message); return; }
    openChat('support');
    toast('Заявка отправлена на модерацию');
  };
  if(ph){
    const r = new FileReader();
    r.onload = ()=>finish(r.result);
    r.readAsDataURL(ph);
  } else finish('');
}
async function copyScript(id){
  const s = scriptsCache.find(x=>x.id===id); if(!s) return;
  try{
    await navigator.clipboard.writeText(s.code);
    await updateDoc(doc(db,'scripts',id), {copies: (s.copies||0)+1});
    toast('Скрипт скопирован');
  }catch(e){ toast('Не удалось скопировать'); }
}
async function useScript(id){
  const s = scriptsCache.find(x=>x.id===id); if(!s) return;
  try{ await updateDoc(doc(db,'scripts',id), {uses: (s.uses||0)+1}); }catch(e){}
  toast('Отмечено: вы используете скрипт');
}
async function deleteOwnScript(id){
  const s = scriptsCache.find(x=>x.id===id);
  if(!s || s.author!==currentUser.login) return;
  if(!confirm('Удалить ваш скрипт «'+s.title+'»?')) return;
  try{ await deleteDoc(doc(db,'scripts',id)); }catch(e){}
  toast('Скрипт удалён');
}

/* ЛИЦЕНЗИЯ */
function renderLicense(){
  const area = document.getElementById('mainArea');
  area.innerHTML = `<div class="panel">
    <div class="card" style="text-align:center">
      <h3>💳 Лицензия Script|Exsut</h3>
      <div class="license-wrap" style="display:flex;flex-direction:column;align-items:center;gap:18px;padding:20px 0">
        <div class="pay-card">
          <div class="pay-chip"></div>
          <div class="pay-num">${CARD_NUMBER}</div>
          <div class="pay-row">
            <div><div class="k">Банк</div><div>${CARD_BANK}</div></div>
            <div><div class="k">Получатель</div><div>${CARD_NAME}</div></div>
          </div>
          <div class="pay-row">
            <div class="pay-gold">ЛИЦЕНЗИЯ ВЫДАЁТСЯ ТОЛЬКО ЧЕРЕЗ АДМИН-ПАНЕЛЬ</div>
            <div class="pay-green">${LICENSE_PRICE} ₽ / навсегда</div>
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
    <div class="pay-box">
      <p style="font-size:14px;margin-bottom:8px">Номер карты: <b style="color:#e8c65a;font-size:16px">${CARD_NUMBER}</b></p>
      <p style="font-size:14px;margin-bottom:4px">Банк: ${CARD_BANK}</p>
      <p style="font-size:14px;margin-bottom:12px">Получатель: ${CARD_NAME}</p>
      <div style="background:#120c13;border:1px solid #2a1a22;border-radius:10px;padding:12px;font-size:13px;color:#b9a3a6;margin-bottom:12px">
        Инструкция: переведите ${LICENSE_PRICE} ₽ на карту, затем прикрепите фото перевода, укажите номер транзакции и нажмите «Подтвердить перевод».
      </div>
      <div class="field"><label>Номер транзакции</label><input id="txNumber" placeholder="например: 123456789"></div>
      <div class="field"><label>Фото перевода</label><input type="file" accept="image/*" id="txPhoto"></div>
      <button class="btn" onclick="submitTx()">Подтвердить перевод</button>
      <div id="txStatus" class="pay-status" style="display:none"></div>
    </div>
  </div>`;
}
function nextTxNumber(){
  const used = new Set(txsCache.map(t=>+String(t.txNumber).replace(/\D/g,'')).filter(Boolean));
  let n = TX_START_NUMBER;
  while(used.has(n)) n++;
  return '№'+n;
}
function submitTx(){
  const num = document.getElementById('txNumber').value.trim();
  const ph  = document.getElementById('txPhoto').files[0];
  if(!num){ toast('Введите номер транзакции'); return; }
  if(!ph){ toast('Прикрепите фото перевода'); return; }
  const r = new FileReader();
  r.onload = async ()=>{
    const txNum = nextTxNumber();
    const now = Date.now();
    const expiresAt = now + PAY_TIMEOUT_MIN*60*1000;
    const tx = {
      login: currentUser.login,
      amount: LICENSE_PRICE,
      txNumber: txNum,
      photo: r.result,
      status:'pending',
      time: now,
      expiresAt
    };
    try{
      const ref = await addDoc(collection(db,'txs'), tx);
      currentTx = {id:ref.id, ...tx};
      txsCache.push({id:ref.id, ...tx});
    }catch(e){
      currentTx = {...tx};
    }
    startPayTimer(txNum, expiresAt);
    const st = document.getElementById('txStatus');
    st.style.display='block';
    st.className='pay-status';
    st.innerHTML = `Транзакция <b>${txNum}</b> создана. Статус: <b>Ожидает</b>.<div class="pay-timer" id="payTimer">15:00</div>`;
    toast('Транзакция отправлена');
  };
  r.readAsDataURL(ph);
}
function startPayTimer(txNum, expiresAt){
  if(payTimer) clearInterval(payTimer);
  const timerEl = document.getElementById('payTimer');
  if(!timerEl) return;
  const tick = ()=>{
    const left = Math.max(0, expiresAt - Date.now());
    const m = Math.floor(left/60000);
    const s = Math.floor((left%60000)/1000);
    timerEl.textContent = `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
    if(left<=0){
      clearInterval(payTimer); payTimer = null;
      timerEl.classList.add('expired');
      timerEl.textContent = '00:00';
      if(currentTx && currentTx.id){
        updateDoc(doc(db,'txs',currentTx.id), {status:'expired'}).catch(()=>{});
        currentTx.status = 'expired';
      }
      const st = document.getElementById('txStatus');
      if(st){ st.className='pay-status expired'; st.innerHTML = `Транзакция <b>${txNum}</b> просрочена (15 минут истекли).`; }
      toast('Время оплаты истекло');
    }
  };
  tick();
  payTimer = setInterval(tick, 1000);
}

/* НАСТРОЙКИ */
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
      <div class="field">
        <label><input type="checkbox" id="setShowPhone" ${u.showPhone!==false?'checked':''}> Показывать номер телефона</label>
      </div>
      <button class="btn" onclick="saveSettings()">Сохранить настройки</button>
    </div>
    <div class="card">
      <h3>Выход</h3>
      <button class="btn ghost" onclick="logout()">Выйти из аккаунта</button>
    </div>
  </div>`;
}
async function saveSettings(){
  currentUser.canCall = document.getElementById('setCall').checked;
  currentUser.canWrite = document.getElementById('setWrite').checked;
  currentUser.showPhone = document.getElementById('setShowPhone').checked;
  try{ await updateDoc(doc(db,'users',currentUser.login), {canCall:currentUser.canCall, canWrite:currentUser.canWrite, showPhone:currentUser.showPhone}); }catch(e){}
  toast('Настройки сохранены');
}

/* АДМИН */
function renderAdmin(){
  if(!currentUser.admin){ toast('Доступ только для администратора'); return; }
  const area = document.getElementById('mainArea');
  const pendingScripts = scriptsCache.filter(s=>!s.approved);
  const approvedScripts = scriptsCache.filter(s=>s.approved);
  const pendingTx = txsCache.filter(t=>t.status==='pending');
  const pendingReports = reportsCache.filter(r=>r.status==='pending');
  const allUsers = Object.values(usersCache);

  // группируем жалобы на аккаунты
  const accByTarget = {};
  accountReportsCache.forEach(r=>{
    accByTarget[r.target] = accByTarget[r.target] || [];
    accByTarget[r.target].push(r);
  });

  area.innerHTML = `<div class="panel">
    <div class="card">
      <h3>🛡 История игроков</h3>
      <table>
        <tr><th>Логин</th><th>Никнейм</th><th>Телефон</th><th>Статус</th><th>Действия</th></tr>
        ${allUsers.map(u=>`<tr>
          <td>@${escapeHtml(u.login)}</td>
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
            <button class="btn small ghost" onclick="adminDelete('${u.login}')">Удалить</button>
          </td>
        </tr>`).join('')}
      </table>
    </div>

    <div class="card">
      <h3>🚩 Жалобы на аккаунты (${accountReportsCache.length})</h3>
      ${Object.keys(accByTarget).length ? Object.keys(accByTarget).map(login=>{
        const list = accByTarget[login];
        const pending = list.filter(x=>x.status==='pending').length;
        const u = usersCache[login] || {};
        const flag = list.length >= 3 ? '<span class="tag bad">ПРОВЕРКА (3+)</span>' : '';
        const isBlocked = u.blocked || (u.blockUntil && u.blockUntil > Date.now());
        return `<div class="script-card">
          <h4>@${escapeHtml(login)} ${flag} ${isBlocked?'<span class="tag bad">БЛОК</span>':''}</h4>
          <div class="desc">Всего жалоб: <b>${list.length}</b> · Ожидают: <b>${pending}</b></div>
          ${list.map(r=>`
            <div style="border-top:1px solid #2a1a22;padding:8px 0;font-size:12px">
              <div>Причина: <b>${escapeHtml(r.reason)}</b> · от @${escapeHtml(r.reporter)} · ${fmtDate(r.time)}</div>
              <div>Статус: <b>${r.status==='pending'?'Ожидает':r.status==='reviewed'?'Рассмотрено':'Отклонено'}</b></div>
            </div>
          `).join('')}
          <div style="margin-top:8px">
            <button class="btn small" onclick="adminBlockTemp('${login}')">⏳ Временная блокировка</button>
            <button class="btn small ghost" onclick="adminMarkReportsReviewed('${login}')">✅ Отметить рассмотренными</button>
          </div>
        </div>`;
      }).join('') : '<div style="color:#8a7d80;font-size:13px">Жалоб на аккаунты нет</div>'}
    </div>

    <div class="card">
      <h3>⚠️ Жалобы на сообщения (${pendingReports.length})</h3>
      ${pendingReports.length
        ? pendingReports.map(r=>`
          <div class="script-card">
            <h4>Жалоба от @${escapeHtml(r.reporter)} на @${escapeHtml(r.from)}</h4>
            <div class="desc">Причина: <b>${escapeHtml(r.reason)}</b> · ${fmtDate(r.time)}</div>
            <div class="code">${escapeHtml(r.text)}</div>
            <button class="btn small" onclick="viewReportedMsg('${r.id}')">👁 Просмотреть (в журнал)</button>
            <button class="btn small gold" onclick="adminBanFromReport('${r.id}','${r.from}')">Забанить автора</button>
            <button class="btn small ghost" onclick="rejectReport('${r.id}')">Отклонить</button>
          </div>
        `).join('')
        : '<div style="color:#8a7d80;font-size:13px">Жалоб нет</div>'}
    </div>

    <div class="card">
      <h3>📝 Журнал модерации (${modLogsCache.length})</h3>
      ${modLogsCache.length ? modLogsCache.slice(-20).reverse().map(l=>`
        <div class="script-card">
          <h4>${escapeHtml(l.moderator)} — ${escapeHtml(l.action)}</h4>
          <div class="desc">${fmtDate(l.time)} · Автор: @${escapeHtml(l.author||l.target||'')}</div>
          <div class="code">${escapeHtml(l.text||l.reason||'')}</div>
        </div>
      `).join('') : '<div style="color:#8a7d80;font-size:13px">Журнал пуст</div>'}
    </div>

    <div class="card">
      <h3>📞 Звонки (${callsCache.length})</h3>
      ${callsCache.length ? callsCache.slice(-20).reverse().map(c=>`
        <div class="script-card">
          <h4>@${escapeHtml(c.from)} → @${escapeHtml(c.to)} · ${c.type==='video'?'Видео':'Аудио'}</h4>
          <div class="desc">${fmtDate(c.time)} · Статус: ${escapeHtml(c.status||'')}</div>
          ${c.recording ? `
            <video controls src="${c.recording}" style="max-width:240px;border-radius:8px;margin-bottom:8px"></video>
            <button class="btn small" onclick="downloadRecording('${c.id}')">⬇ Скачать запись</button>
          ` : '<div style="color:#8a7d80;font-size:12px">Записи нет</div>'}
        </div>
      `).join('') : '<div style="color:#8a7d80;font-size:13px">Звонков пока нет</div>'}
    </div>

    <div class="card">
      <h3>📜 Заявки на скрипты (${pendingScripts.length})</h3>
      ${pendingScripts.length? pendingScripts.map(s=>`
        <div class="script-card">
          <h4>@${escapeHtml(s.author)}</h4>
          <div class="desc">${escapeHtml(s.desc)}</div>
          <div class="code">${escapeHtml(s.code)}</div>
          ${s.photo?`<img src="${s.photo}" style="max-width:160px;border-radius:8px;margin-bottom:8px">`:''}
          <button class="btn small gold" onclick="approveScript('${s.id}')">Одобрить</button>
          <button class="btn small ghost" onclick="rejectScript('${s.id}')">Отклонить</button>
        </div>
      `).join('') : '<div style="color:#8a7d80;font-size:13px">Нет заявок</div>'}
    </div>

    <div class="card">
      <h3>💳 Транзакции игроков (${pendingTx.length})</h3>
      ${pendingTx.length? pendingTx.map(t=>`
        <div class="script-card">
          <h4>${escapeHtml(t.txNumber)} — @${escapeHtml(t.login)} — ${t.amount} ₽</h4>
          <div class="desc">Оплата: ${escapeHtml(t.txNumber)} · Статус: ${t.status==='approved'?'Оплачено':t.status==='rejected'?'Отклонено':t.status==='expired'?'Просрочено':'Ожидает'}</div>
          <img src="${t.photo}" style="max-width:200px;border-radius:8px;margin-bottom:8px;cursor:pointer" onclick="showImg('${t.photo}')">
          <button class="btn small gold" onclick="approveTx('${t.id}')">Подтвердить (деньги пришли)</button>
          <button class="btn small ghost" onclick="rejectTx('${t.id}')">Перевод не пришёл</button>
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
          <button class="btn small ghost" onclick="adminDeleteScript('${s.id}')">🗑 Удалить скрипт</button>
        </div>
      `).join('') : '<div style="color:#8a7d80;font-size:13px">Нет опубликованных скриптов</div>'}
    </div>

    <div class="card">
      <h3>📊 Статистика</h3>
      <div class="stats" style="display:flex;gap:20px;flex-wrap:wrap">
        <div>👥 Игроков: <b>${allUsers.length}</b></div>
        <div>🚫 Заблокировано: <b>${allUsers.filter(u=>u.blocked).length}</b></div>
        <div>💳 С лицензией: <b>${allUsers.filter(u=>u.licensed).length}</b></div>
        <div>📜 Скриптов: <b>${scriptsCache.length}</b></div>
        <div>⏳ Заявок: <b>${pendingScripts.length}</b></div>
        <div>🧾 Транзакций: <b>${txsCache.length}</b></div>
        <div>⚠️ Жалоб: <b>${pendingReports.length}</b></div>
        <div>📞 Звонков: <b>${callsCache.length}</b></div>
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
async function adminLicense(login){
  if(!usersCache[login]) return;
  try{ await updateDoc(doc(db,'users',login), {licensed:true}); }catch(e){}
  toast('Лицензия выдана @'+login); renderAdmin();
}
async function adminUnlicense(login){
  if(!usersCache[login]) return;
  try{ await updateDoc(doc(db,'users',login), {licensed:false}); }catch(e){}
  toast('Лицензия снята с @'+login); renderAdmin();
}
async function adminVerify(login){
  if(!usersCache[login]) return;
  try{ await updateDoc(doc(db,'users',login), {verified: !usersCache[login].verified}); }catch(e){}
  renderAdmin();
}
async function adminBlock(login){
  if(!usersCache[login] || usersCache[login].admin) return;
  try{ await updateDoc(doc(db,'users',login), {blocked: !usersCache[login].blocked}); }catch(e){}
  renderAdmin();
}
async function adminBlockTemp(login){
  if(!usersCache[login] || usersCache[login].admin) return;
  const hours = prompt('На сколько часов заблокировать @'+login+'? (например 24)');
  if(!hours) return;
  const reason = prompt('Причина блокировки:');
  if(!reason) return;
  const until = Date.now() + (+hours)*3600*1000;
  try{
    await updateDoc(doc(db,'users',login), {
      blocked: true,
      blockReason: reason,
      blockUntil: until,
      blockedBy: currentUser.login
    });
    const inbox = (usersCache[login].inbox||[]);
    inbox.push({
      text: `Ваш аккаунт заблокирован до ${fmtDate(until)}. Причина: ${reason}. Обжалование: напишите в поддержку.`,
      time: Date.now(), read:false
    });
    await updateDoc(doc(db,'users',login), {inbox}).catch(()=>{});
    await addDoc(collection(db,'modLogs'), {
      moderator: currentUser.login,
      action: 'temp_block',
      target: login,
      reason,
      until,
      time: Date.now()
    });
    toast('Временная блокировка выдана');
    renderAdmin();
  }catch(e){ toast('Ошибка: '+e.message); }
}
async function adminMarkReportsReviewed(login){
  const list = accountReportsCache.filter(r=>r.target===login && r.status==='pending');
  for(const r of list){
    try{ await updateDoc(doc(db,'accountReports',r.id), {status:'reviewed', moderator: currentUser.login}); }catch(e){}
  }
  toast('Жалобы отмечены рассмотренными');
  renderAdmin();
}
async function viewReportedMsg(reportId){
  const r = reportsCache.find(x=>x.id===reportId);
  if(!r) return;
  try{
    await addDoc(collection(db,'modLogs'), {
      moderator: currentUser.login,
      action: 'view_message',
      reportId,
      author: r.from,
      text: r.text,
      time: Date.now()
    });
    if(usersCache[r.from]){
      const inbox = usersCache[r.from].inbox || [];
      inbox.push({text:'Ваше сообщение проверено модератором.', time:Date.now(), read:false});
      await updateDoc(doc(db,'users',r.from), {inbox}).catch(()=>{});
    }
    toast('Просмотр зафиксирован в журнале');
  }catch(e){ toast('Ошибка: '+e.message); }
}
async function adminBanFromReport(reportId, login){
  if(!login || login===ADMIN_LOGIN) return;
  try{
    await updateDoc(doc(db,'users',login), {blocked:true});
    await updateDoc(doc(db,'reports',reportId), {status:'resolved'});
    toast('Пользователь @'+login+' заблокирован');
    renderAdmin();
  }catch(e){ toast('Ошибка: '+e.message); }
}
async function rejectReport(reportId){
  try{
    await updateDoc(doc(db,'reports',reportId), {status:'rejected'});
    toast('Жалоба отклонена');
    renderAdmin();
  }catch(e){ toast('Ошибка: '+e.message); }
}
async function adminDelete(login){
  if(!usersCache[login] || usersCache[login].admin) return;
  if(!confirm('Удалить профиль @'+login+'?')) return;
  try{ await deleteDoc(doc(db,'users',login)); }catch(e){}
  toast('Профиль удалён'); renderAdmin();
}
async function approveScript(id){
  try{ await updateDoc(doc(db,'scripts',id), {approved:true}); }catch(e){}
  toast('Скрипт одобрен'); renderAdmin();
}
async function rejectScript(id){
  try{ await deleteDoc(doc(db,'scripts',id)); }catch(e){}
  renderAdmin();
}
async function adminDeleteScript(id){
  const s = scriptsCache.find(x=>x.id===id);
  if(!s) return;
  if(!confirm('Удалить скрипт «' + (s.title||s.author) + '»?')) return;
  try{ await deleteDoc(doc(db,'scripts',id)); }catch(e){}
  toast('Скрипт удалён'); renderAdmin();
}
async function approveTx(id){
  const t = txsCache.find(x=>x.id===id); if(!t) return;
  try{
    await updateDoc(doc(db,'txs',id), {status:'approved'});
    if(usersCache[t.login]) await updateDoc(doc(db,'users',t.login), {licensed:true});
  }catch(e){}
  toast('Лицензия выдана @'+t.login); renderAdmin();
}
async function rejectTx(id){
  const t = txsCache.find(x=>x.id===id); if(!t) return;
  try{ await updateDoc(doc(db,'txs',id), {status:'rejected'}); }catch(e){}
  toast('Транзакция отклонена'); renderAdmin();
}
async function adminBroadcast(){
  const text = document.getElementById('broadcastText').value.trim();
  if(!text) return;
  const promises = Object.keys(usersCache).map(login=>{
    const inbox = (usersCache[login].inbox||[]);
    inbox.push({text, time:Date.now(), read:false});
    return updateDoc(doc(db,'users',login), {inbox}).catch(()=>{});
  });
  await Promise.all(promises);
  toast('Уведомление отправлено всем');
}
function adminFind(){
  const q = document.getElementById('adminFindLogin').value.trim().toLowerCase();
  const u = usersCache[q];
  const box = document.getElementById('adminFindResult');
  if(!u){ box.innerHTML = '<div style="color:#ff8a8a">Игрок не найден</div>'; return; }
  box.innerHTML = `<div style="font-size:13px;line-height:1.6">
    <div>Логин: <b>@${escapeHtml(u.login)}</b></div>
    <div>Никнейм: ${escapeHtml(u.nickname||'')}</div>
    <div>Телефон: ${escapeHtml(u.phone||'')}</div>
    <div>Статус: ${u.blocked?'ЗАБЛОКИРОВАН':'АКТИВЕН'} · ${u.licensed?'ЛИЦЕНЗИЯ ЕСТЬ':'БЕЗ ЛИЦЕНЗИИ'}</div>
  </div>`;
}
function adminExport(){
  const data = { users: usersCache, scripts: scriptsCache, txs: txsCache, exportedAt: Date.now() };
  const blob = new Blob([JSON.stringify(data, null, 2)], {type:'application/json'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'script-exsut-backup.json';
  a.click();
  toast('Экспорт готов');
}

/* Закрытие модалок */
document.querySelectorAll('.modal').forEach(m=>{
  m.addEventListener('click', e=>{ if(e.target===m) m.classList.remove('active'); });
});

/* ЭКСПОРТ ФУНКЦИЙ */
Object.assign(window, {
  toggleAuth, unlockAnon, applyAnon, doRegister, doLogin, logout,
  renderSearch, addFriend, openChat, sendMsg, editMsg, delMsg, reportMsg, reportAccount,
  attachPhoto, showImg, closeModal, toggleVoice, startCall, toggleMute, endCall, downloadRecording,
  uploadAvatar, uploadBg, removeAvatar, removeBg, saveProfile, renderStories,
  addStory, removeStory, publishScript, copyScript, useScript, deleteOwnScript,
  renderBuyPanel, submitTx, saveSettings,
  adminLicense, adminUnlicense, adminVerify, adminBlock, adminDelete,
  adminBlockTemp, adminMarkReportsReviewed, viewReportedMsg, adminBanFromReport, rejectReport,
  approveScript, rejectScript, adminDeleteScript, approveTx, rejectTx,
  adminBroadcast, adminFind, adminExport, switchView, openProfileCard
});
