/* КОНФИГ */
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
let unsubMessages = null, unsubUsers = null, unsubScripts = null, unsubTxs = null;
let unsubReports = null, unsubAccountReports = null, unsubModLogs = null, unsubCalls = null;
let unsubProducts = null, unsubPurchases = null, unsubReviews = null;
let callState = { active:false, type:null, stream:null, recorder:null, chunks:[] };
let callsCache = [], reportsCache = [], accountReportsCache = [], modLogsCache = [];
let productsCache = [], purchasesCache = [], reviewsCache = [];
let searchResults = [], scriptsCache = [], txsCache = [];
let payTimer = null, currentTx = null;
let marketFilter = 'all', marketQuery = '';
let payMethod = 'card';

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
      <circle cx='50' cy='50' r='16' fill='#e11d48'/>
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
  subscribeAll();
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
    const exists = await getDoc(doc(db,'users',login));
    if(exists.exists()){ toast('Логин занят'); return; }

    await createUserWithEmailAndPassword(auth, login + '@exsut.local', p1);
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
    // fallback в Firestore, если Firebase Auth не пускает
    try{
      const exists = await getDoc(doc(db,'users',login));
      if(exists.exists()){ toast('Логин занят'); return; }
      await setDoc(doc(db,'users',login), {
        login, nickname:login, phone, password:p1,
        avatar:'', bg:'', bio:'', stories:[], friends:[],
        verified:false, licensed:false, blocked:false,
        canCall:true, canWrite:true, admin:false,
        numbers:[], inbox:[], showPhone:true, avatarHistory:[],
        accountReports:0, blockReason:'', blockUntil:0, blockedBy:'', appealText:'',
        createdAt: Date.now()
      });
      toast('Аккаунт создан! Войдите.');
      toggleAuth('login');
      document.getElementById('loginLogin').value = login;
    }catch(err){
      toast('Ошибка: ' + (e.code === 'auth/email-already-in-use' ? 'логин занят' : err.message));
    }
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
    return;
  }catch(e){}

  try{
    const snap = await getDoc(doc(db,'users',login));
    if(!snap.exists()){ toast('Аккаунт не найден'); return; }
    const data = snap.data();
    if(data.password && data.password !== pass){ toast('Неверный пароль'); return; }
    if(data.blocked || (data.blockUntil && data.blockUntil > Date.now())){
      const until = data.blockUntil ? fmtDate(data.blockUntil) : 'навсегда';
      toast(`Аккаунт заблокирован до ${until}. Причина: ${data.blockReason||'не указана'}. Обжалование: напишите в поддержку.`);
      return;
    }
    currentUser = {login, ...data};
    document.getElementById('auth').classList.remove('active');
    enterApp();
    subscribeAll();
    toast('Вход выполнен');
  }catch(e){
    toast('Ошибка входа: ' + e.message);
  }
}
function logout(){
  try{ signOut(auth); }catch(e){}
  currentUser = null;
  [unsubUsers,unsubScripts,unsubTxs,unsubReports,unsubAccountReports,unsubModLogs,unsubCalls,unsubProducts,unsubPurchases,unsubReviews].forEach(f=>{ try{ f && f(); }catch(e){} });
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
        toast(`Аккаунт заблокирован до ${until}. Причина: ${data.blockReason||'не указана'}.`);
        signOut(auth);
        return;
      }
      currentUser = {login, ...data};
      document.getElementById('auth').classList.remove('active');
      enterApp();
      subscribeAll();
    }catch(err){ toast('Ошибка доступа: ' + err.message); }
  } else if(!currentUser){
    document.getElementById('app').classList.remove('active');
    document.getElementById('auth').classList.add('active');
  }
});

/* ПОДПИСКИ */
function subscribeAll(){
  subscribeUsers(); subscribeScripts(); subscribeTxs();
  subscribeReports(); subscribeAccountReports(); subscribeModLogs(); subscribeCalls();
  subscribeProducts(); subscribePurchases(); subscribeReviews();
}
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
function subscribeProducts(){
  if(unsubProducts) unsubProducts();
  unsubProducts = onSnapshot(collection(db,'products'), snap=>{
    productsCache = [];
    snap.forEach(d=>productsCache.push({id:d.id, ...d.data()}));
    if(document.getElementById('marketGrid')) renderMarketGrid();
    if(document.getElementById('mainArea').innerHTML.includes('Товары на модерации')) renderAdmin();
  }, err=>{ console.warn('products:', err.message); });
}
function subscribePurchases(){
  if(unsubPurchases) unsubPurchases();
  unsubPurchases = onSnapshot(collection(db,'purchases'), snap=>{
    purchasesCache = [];
    snap.forEach(d=>purchasesCache.push({id:d.id, ...d.data()}));
  }, err=>{ console.warn('purchases:', err.message); });
}
function subscribeReviews(){
  if(unsubReviews) unsubReviews();
  unsubReviews = onSnapshot(collection(db,'reviews'), snap=>{
    reviewsCache = [];
    snap.forEach(d=>reviewsCache.push({id:d.id, ...d.data()}));
    if(document.getElementById('profileModal').classList.contains('active')) { /* обновим при открытии */ }
  }, err=>{ console.warn('reviews:', err.message); });
}

/* ВХОД В ПРИЛОЖЕНИЕ */
function enterApp(){
  document.getElementById('app').classList.add('active');
  renderNav();
  renderSideUser();
  openChat('support');
}
function renderNav(){
  const nav = document.getElementById('nav');
  const items = [
    ['chats','💬 Чаты'],
    ['market','🛒 Маркет'],
    ['purchases','📦 Мои покупки'],
    ['profile','👤 Профиль'],
    ['license','💳 Лицензия'],
    ['settings','⚙️ Настройки']
  ];
  if(currentUser.admin) items.push(['admin','🛡 Админ-панель']);
  nav.innerHTML = items.map(([id,label])=>
    `<button data-view="${id}" onclick="switchView('${id}')">${label}</button>`
  ).join('');
}
function renderSideUser(){
  const u = currentUser;
  const el = document.getElementById('sideUser');
  if(!el) return;
  el.innerHTML = `
    <div class="su-avatar">${u.avatar?`<img src="${u.avatar}">`:(u.nickname||u.login)[0].toUpperCase()}</div>
    <div>
      <div class="su-name">${escapeHtml(u.nickname||u.login)} ${u.verified?'<span class="verified">✔</span>':''}</div>
      <div class="su-status">● В сети</div>
    </div>`;
}
function switchView(view){
  document.querySelectorAll('#nav button').forEach(b=>
    b.classList.toggle('active', b.dataset.view===view));
  document.getElementById('topbar').style.display='none';
  if(view==='chats'){ renderChatList(); openChat(activeChat||'support'); }
  else if(view==='market') renderMarket();
  else if(view==='purchases') renderPurchases();
  else if(view==='profile') renderProfile();
  else if(view==='license') renderLicense();
  else if(view==='settings') renderSettings();
  else if(view==='admin') renderAdmin();
}

/* ЧАТЫ (как в референсе) */
function chatKey(other){ return [currentUser.login, other].sort().join('__'); }
function renderSearch(){
  const q = document.getElementById('globalSearch')?.value.trim().toLowerCase() || '';
  searchResults = q ? Object.keys(usersCache).filter(l=>l.includes(q) && l!==currentUser.login) : [];
  renderChatList();
}
function avatarHtml(u){
  if(u && u.blocked){
    return `<div class="avatar blocked" onclick="event.stopPropagation();openProfileCard('${u.login}')">
      <img src="data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' fill='#1a0a0a'/><path d='M8 48 Q32 38 56 48 L56 60 L8 60 Z' fill='#2a1a10'/><rect x='22' y='18' width='20' height='26' rx='4' fill='#6b6b6b'/><path d='M16 52 Q32 46 48 52' stroke='#8b0000' stroke-width='2' fill='none'/></svg>`)}">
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
    <div class="chat-meta"><div class="chat-name">Поддержка <span class="verified">✔</span></div><div class="chat-prev">Официальный чат администратора</div></div>
  </div>`;
  if(searchResults.length){
    html += `<div style="padding:8px 14px;font-size:11px;color:#fb7185;letter-spacing:1px">НАЙДЕНЫ ИГРОКИ</div>`;
    searchResults.forEach(l=>{
      const u = usersCache[l];
      html += `<div class="chat-item" onclick="openChat('${l}')">
        ${avatarHtml(u)}
        <div class="chat-meta"><div class="chat-name" onclick="event.stopPropagation();openProfileCard('${l}')">${escapeHtml(u.nickname||l)} ${u.verified?'<span class="verified">✔</span>':''}</div><div class="chat-prev">@${l}</div></div>
        <button class="btn small" onclick="event.stopPropagation();addFriend('${l}')">+</button>
      </div>`;
    });
  }
  (currentUser.friends||[]).forEach(other=>{
    const u = usersCache[other]; if(!u) return;
    html += `<div class="chat-item ${activeChat===other?'active':''}" onclick="openChat('${other}')">
      ${avatarHtml(u)}
      <div class="chat-meta"><div class="chat-name" onclick="event.stopPropagation();openProfileCard('${other}')">${escapeHtml(u.nickname||other)} ${u.verified?'<span class="verified">✔</span>':''}</div><div class="chat-prev">@${other}</div></div>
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
     <span style="color:#8a94ab;font-size:12px">${escapeHtml(sub)}</span>`;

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
  const tools = mine ? `<div class="tools"><button onclick="editMsg('${m.id}')">✎</button><button onclick="delMsg('${m.id}')">🗑</button></div>`
                     : `<div class="tools"><button onclick="reportMsg('${m.id}','${escapeHtml(m.from)}','${escapeHtml(m.text||'')}')">⚠️</button></div>`;
  return `<div class="msg ${mine?'mine':'other'}">${tools}${media}<div>${escapeHtml(m.text||'')}</div><div class="meta">${m.timeStr||''} ${m.edited?'· изменено':''}</div></div>`;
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
  try{ await addDoc(msgsRef, { from: currentUser.login, text, time: Date.now(), timeStr: nowTime() }); }
  catch(e){ toast('Ошибка отправки: '+e.message); return; }
  inp.value='';
  if(activeChat==='support' && !currentUser.admin){
    setTimeout(async ()=>{
      try{ await addDoc(msgsRef, { from:'support', text:'Ваша заявка принята в очередь. Ожидайте ответа администратора.', time: Date.now(), timeStr: nowTime() }); notifySound(); }catch(e){}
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
  const map = {'1':'спам','2':'оскорбление','3':'мошенничество','4':'другое'};
  const reasonText = map[reason.trim()] || 'другое';
  try{
    await addDoc(collection(db,'reports'), {msgId, from, text, reason:reasonText, reporter:currentUser.login, chatKey: activeChat==='support' ? 'support__'+currentUser.login : chatKey(activeChat), time:Date.now(), status:'pending'});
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
    await addDoc(collection(db,'accountReports'), {target:login, reporter:currentUser.login, reason, time:Date.now(), status:'pending', moderator:''});
    if(usersCache[login]) await updateDoc(doc(db,'users',login), {accountReports:(usersCache[login].accountReports||0)+1}).catch(()=>{});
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
      try{ await addDoc(collection(db,'chats',key,'messages'), { from:currentUser.login, text:'', type:'image', media:r.result, time:Date.now(), timeStr:nowTime() }); }catch(e){ toast('Ошибка: '+e.message); }
    };
    r.readAsDataURL(f);
  };
  inp.click();
}
function showImg(src){ document.getElementById('imgModalSrc').src = src; document.getElementById('imgModal').classList.add('active'); }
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
        try{ await addDoc(collection(db,'chats',key,'messages'), { from:currentUser.login, text:'', type:'audio', media:r.result, time:Date.now(), timeStr:nowTime() }); }catch(e){ toast('Ошибка: '+e.message); }
      };
      r.readAsDataURL(blob);
      stream.getTracks().forEach(t=>t.stop());
      const vb = document.getElementById('voiceBtn'); if(vb) vb.textContent='🎤';
    };
    recorder.start();
    document.getElementById('voiceBtn').textContent='⏹';
    toast('Запись… нажмите ещё раз для отправки');
    setTimeout(()=>{ if(recorder.state==='recording') recorder.stop(); }, 30000);
  }).catch(()=>toast('Нет доступа к микрофону'));
}

/* ЗВОНКИ */
function startCall(type){
  if(activeChat==='support' && !currentUser.admin){ toast('В поддержку звонки недоступны'); return; }
  if(activeChat!=='support'){ const u = usersCache[activeChat]; if(u && !u.canCall){ toast('Пользователь запретил звонки'); return; } }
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
          try{ await addDoc(collection(db,'calls'), { from:currentUser.login, to:activeChat, type, time:Date.now(), recording:reader.result, status:'finished' }); toast('Запись звонка сохранена'); }catch(e){ toast('Ошибка: '+e.message); }
        };
        reader.readAsDataURL(blob);
      };
      callState.recorder.start();
    }).catch(()=>{});
  }
}
function toggleMute(){ if(callState.stream){ callState.stream.getAudioTracks().forEach(t=>t.enabled = !t.enabled); toast('Микрофон переключён'); } }
function endCall(){
  if(callState.recorder && callState.recorder.state==='recording') callState.recorder.stop();
  if(callState.stream) callState.stream.getTracks().forEach(t=>t.stop());
  callState = {active:false,type:null,stream:null,recorder:null,chunks:[]};
  document.getElementById('callModal').classList.remove('active');
}
function downloadRecording(callId){
  const c = callsCache.find(x=>x.id===callId); if(!c || !c.recording) return;
  const a = document.createElement('a'); a.href = c.recording; a.download = `call_${c.from}_${c.to}_${c.time}.webm`; a.click(); toast('Запись скачивается');
}

/* МАРКЕТ */
const MARKET_CATS = [['all','Все'],['mm2','MM2'],['adopt','Adopt Me'],['brookhaven','Brookhaven'],['studio','Roblox Studio'],['other','Другие']];
function renderMarket(){
  const area = document.getElementById('mainArea');
  area.innerHTML = `<div class="panel">
    <div class="market-top">
      <input id="marketSearch" placeholder="Поиск по товарам, авторам…" value="${escapeHtml(marketQuery)}" oninput="marketQuery=this.value;renderMarketGrid()">
      <button class="btn small ghost" onclick="openProductForm()">＋ Товар</button>
    </div>
    <div class="market-cats" id="marketCats"></div>
    <div class="market-banner">
      <div>
        <h2>Ресурсы для Roblox</h2>
        <p>UI шаблоны, NPC системы, модули сохранения данных и полезные гайды. Только разрешённые материалы.</p>
      </div>
      <div style="font-size:54px">💻</div>
    </div>
    <div class="section-title">Популярные товары</div>
    <div class="market-grid" id="marketGrid"></div>
  </div>`;
  document.getElementById('marketCats').innerHTML = MARKET_CATS.map(([id,label])=>
    `<button class="chip ${marketFilter===id?'active':''}" onclick="marketFilter='${id}';renderMarket()">${label}</button>`
  ).join('');
  renderMarketGrid();
}
function renderMarketGrid(){
  const grid = document.getElementById('marketGrid'); if(!grid) return;
  const q = marketQuery.trim().toLowerCase();
  const list = productsCache.filter(p=>{
    if(p.status !== 'approved') return false;
    if(marketFilter !== 'all' && p.category !== marketFilter) return false;
    if(q && !((p.title||'').toLowerCase().includes(q) || (p.author||'').toLowerCase().includes(q))) return false;
    return true;
  });
  if(!list.length){ grid.innerHTML = `<div style="color:#8a94ab;font-size:13px">Товаров пока нет.</div>`; return; }
  grid.innerHTML = list.map(p=>{
    const revs = reviewsCache.filter(r=>r.productId===p.id);
    const avg = revs.length ? (revs.reduce((s,r)=>s+(r.rating||0),0)/revs.length).toFixed(1) : null;
    return `<div class="product-card" onclick="openProduct('${p.id}')">
      <div class="product-thumb">${p.image?`<img src="${p.image}">`:'🧩'}</div>
      <div class="product-title">${escapeHtml(p.title||'')}</div>
      <div class="product-author">@${escapeHtml(p.author||'')} <span class="tag">Продавец</span></div>
      <div class="product-meta">${escapeHtml(p.category||'')} · v${escapeHtml(p.version||'1.0')}</div>
      <div class="product-price">${p.price>0?p.price+' ₽ (демо)':'Бесплатно'}</div>
      <div class="product-rating">${avg?`★ ${avg} · ${revs.length} отзыв(ов)`:'Нет отзывов'}</div>
    </div>`;
  }).join('');
}
function openProduct(id){
  const p = productsCache.find(x=>x.id===id); if(!p) return;
  const box = document.getElementById('profileCardBox');
  const revs = reviewsCache.filter(r=>r.productId===id);
  const bought = purchasesCache.some(x=>x.productId===id && x.buyer===currentUser.login);
  box.innerHTML = `<h3>${escapeHtml(p.title)}</h3>
    ${p.image?`<img src="${p.image}" style="max-width:100%;border-radius:10px;margin-bottom:10px">`:''}
    <div class="pc-row"><span class="k">Автор</span><span>@${escapeHtml(p.author)} <span class="tag">Продавец</span></span></div>
    <div class="pc-row"><span class="k">Категория</span><span>${escapeHtml(p.category)}</span></div>
    <div class="pc-row"><span class="k">Версия</span><span>${escapeHtml(p.version)}</span></div>
    <div class="pc-row"><span class="k">Цена</span><span>${p.price>0?p.price+' ₽ (демо)':'Бесплатно'}</span></div>
    <div class="pc-row"><span class="k">Описание</span><span>${escapeHtml(p.desc)}</span></div>
    <div style="margin-top:10px">
      ${bought ? `<div style="color:#86efac;font-size:12px;margin-bottom:8px">✔ Вы приобрели этот товар (демо)</div>
        <button class="btn small" onclick="openReviewForm('${id}')">Оставить отзыв</button>`
        : `<button class="btn gold" onclick="demoBuy('${id}')">Купить (демо)</button>`}
    </div>
    <div class="section-title">Отзывы (${revs.length})</div>
    ${revs.length ? revs.map(r=>`<div class="script-card"><h4>@${escapeHtml(r.author)} — ${'★'.repeat(r.rating||0)}</h4><div class="desc">${escapeHtml(r.text||'')}</div></div>`).join('') : '<div style="color:#8a94ab;font-size:12px">Отзывов пока нет</div>'}
    <div style="margin-top:12px"><button class="btn ghost small" onclick="closeModal('profileModal')">Закрыть</button></div>`;
  document.getElementById('profileModal').classList.add('active');
}
function demoBuy(id){
  const p = productsCache.find(x=>x.id===id); if(!p) return;
  const box = document.getElementById('profileCardBox');
  box.innerHTML = `<h3>Демонстрационная оплата</h3>
    <p style="font-size:13px;color:#aab3c7;margin-bottom:10px">Реальные платежи не подключены. Настройка оплаты — после обсуждения с родителем или опекуном.</p>
    <div class="pc-row"><span class="k">Товар</span><span>${escapeHtml(p.title)}</span></div>
    <div class="pc-row"><span class="k">Сумма (демо)</span><span>${p.price} ₽</span></div>
    <div style="margin-top:12px">
      <button class="btn gold" onclick="confirmDemoBuy('${id}')">Подтвердить (демо)</button>
      <button class="btn ghost small" onclick="openProduct('${id}')">Назад</button>
    </div>`;
}
async function confirmDemoBuy(id){
  const p = productsCache.find(x=>x.id===id);
  try{ await addDoc(collection(db,'purchases'), { productId:id, buyer:currentUser.login, price:p.price, demo:true, time:Date.now() }); toast('Покупка (демо) подтверждена'); openProduct(id); }
  catch(e){ toast('Ошибка: '+e.message); }
}
function openReviewForm(id){
  const box = document.getElementById('profileCardBox');
  box.innerHTML = `<h3>Оставить отзыв</h3>
    <div class="field"><label>Оценка</label><select id="rvRating"><option value="5">5</option><option value="4">4</option><option value="3">3</option><option value="2">2</option><option value="1">1</option></select></div>
    <div class="field"><label>Текст</label><textarea id="rvText" rows="3"></textarea></div>
    <button class="btn" onclick="submitReview('${id}')">Отправить</button>
    <div style="margin-top:8px"><button class="btn ghost small" onclick="openProduct('${id}')">Назад</button></div>`;
}
async function submitReview(id){
  const rating = +document.getElementById('rvRating').value;
  const text = document.getElementById('rvText').value.trim();
  if(!text){ toast('Напишите текст отзыва'); return; }
  const bought = purchasesCache.some(x=>x.productId===id && x.buyer===currentUser.login);
  if(!bought){ toast('Отзыв доступен только после покупки'); return; }
  try{ await addDoc(collection(db,'reviews'), { productId:id, author:currentUser.login, rating, text, time:Date.now() }); toast('Отзыв отправлен'); openProduct(id); }
  catch(e){ toast('Ошибка: '+e.message); }
}
function openProductForm(){
  const box = document.getElementById('profileCardBox');
  box.innerHTML = `<h3>Подать товар</h3>
    <div class="field"><label>Название</label><input id="prTitle"></div>
    <div class="field"><label>Категория</label><select id="prCat">${MARKET_CATS.filter(c=>c[0]!=='all').map(c=>`<option value="${c[0]}">${c[1]}</option>`).join('')}</select></div>
    <div class="field"><label>Описание</label><textarea id="prDesc" rows="3"></textarea></div>
    <div class="field"><label>Версия</label><input id="prVer" value="1.0"></div>
    <div class="field"><label>Цена (демо, ₽)</label><input id="prPrice" type="number" value="0" min="0"></div>
    <div class="field"><label>Изображение (своё/лицензированное)</label><input type="file" accept="image/*" id="prImg"></div>
    <div class="field"><label><input type="checkbox" id="prRights"> Подтверждаю, что у меня есть права на материал, и он не нарушает правила</label></div>
    <button class="btn" onclick="submitProduct()">Отправить на модерацию</button>
    <div style="margin-top:8px"><button class="btn ghost small" onclick="closeModal('profileModal')">Отмена</button></div>`;
  document.getElementById('profileModal').classList.add('active');
}
async function submitProduct(){
  const title = document.getElementById('prTitle').value.trim();
  const category = document.getElementById('prCat').value;
  const desc = document.getElementById('prDesc').value.trim();
  const version = document.getElementById('prVer').value.trim();
  const price = +document.getElementById('prPrice').value;
  const rights = document.getElementById('prRights').checked;
  const ph = document.getElementById('prImg').files[0];
  if(!title || !desc){ toast('Заполните название и описание'); return; }
  if(!rights){ toast('Подтвердите права на материал'); return; }
  const finish = async image=>{
    try{ await addDoc(collection(db,'products'), { title, category, desc, version, price, image, author:currentUser.login, status:'pending', createdAt:Date.now() }); toast('Товар отправлен на модерацию'); closeModal('profileModal'); }
    catch(e){ toast('Ошибка: '+e.message); }
  };
  if(ph){ const r = new FileReader(); r.onload = ()=>finish(r.result); r.readAsDataURL(ph); }
  else finish('');
}

/* МОИ ПОКУПКИ */
function renderPurchases(){
  const area = document.getElementById('mainArea');
  const my = purchasesCache.filter(p=>p.buyer===currentUser.login);
  area.innerHTML = `<div class="panel">
    <div class="card">
      <h3>📦 Мои покупки</h3>
      ${my.length ? my.map(p=>{
        const prod = productsCache.find(x=>x.id===p.productId);
        return `<div class="script-card">
          <h4>${escapeHtml(prod?prod.title:'Товар')}</h4>
          <div class="desc">${fmtDate(p.time)} · ${p.price} ₽ (демо)</div>
        </div>`;
      }).join('') : '<div style="color:#8a94ab;font-size:13px">Покупок пока нет</div>'}
    </div>
  </div>`;
}

/* ПРОФИЛЬ */
function renderProfile(){
  const u = currentUser;
  const area = document.getElementById('mainArea');
  const numbers = u.numbers && u.numbers.length
    ? u.numbers.map(n=>`<div style="color:#facc15">${escapeHtml(n)}</div>`).join('')
    : `<div style="color:#8a94ab">${escapeHtml(u.phone||'')}</div>`;
  const myTx = txsCache.filter(t=>t.login === currentUser.login);
  const txHtml = myTx.length ? myTx.map(t=>`
    <div class="script-card"><h4>${escapeHtml(t.txNumber)} — ${t.amount} ₽</h4><div class="desc">${fmtDate(t.time)} · Статус: <b>${t.status==='approved'?'Оплачено':t.status==='rejected'?'Отклонено':t.status==='expired'?'Просрочено':'Ожидает'}</b></div></div>
  `).join('') : '<div style="color:#8a94ab;font-size:13px">Транзакций пока нет</div>';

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
        <div class="field"><label>Аватарка (файл)</label><input type="file" accept="image/*" onchange="uploadAvatar(this)">${u.avatar?`<button class="btn small ghost" style="margin-top:6px" onclick="removeAvatar()">🗑 Удалить аватарку</button>`:''}</div>
        <div class="field"><label>Фон профиля (файл)</label><input type="file" accept="image/*" onchange="uploadBg(this)">${u.bg?`<button class="btn small ghost" style="margin-top:6px" onclick="removeBg()">🗑 Удалить фон</button>`:''}</div>
      </div>
      <div class="field"><label><input type="checkbox" id="pShowPhone" ${u.showPhone!==false?'checked':''}> Показывать номер телефона в карточке профиля</label></div>
      <button class="btn" onclick="saveProfile()">Сохранить</button>
    </div>
    <div class="card"><h3>Сторисы (до 3)</h3><div class="stories" id="storiesBox"></div></div>
    <div class="card"><h3>💳 Транзакции</h3>${txHtml}</div>
    <div class="card"><h3>📉 Списания</h3>${myTx.filter(t=>t.amount>0).length ? myTx.map(t=>`<div class="script-card"><h4>−${t.amount} ₽ · ${escapeHtml(t.txNumber)}</h4><div class="desc">${fmtDate(t.time)} · ${t.status==='approved'?'Оплачено':t.status==='rejected'?'Отклонено':'Ожидает'}</div></div>`).join('') : '<div style="color:#8a94ab;font-size:13px">Списаний нет</div>'}</div>
  </div>`;
  renderStories();
}
function uploadAvatar(inp){
  const f = inp.files[0]; if(!f) return;
  const r = new FileReader();
  r.onload = async ()=>{
    const hist = (currentUser.avatarHistory||[]).slice();
    if(currentUser.avatar) hist.push({url:currentUser.avatar, time:Date.now()});
    currentUser.avatar = r.result; currentUser.avatarHistory = hist;
    try{ await updateDoc(doc(db,'users',currentUser.login), {avatar:r.result, avatarHistory:hist}); }catch(e){}
    renderProfile(); toast('Аватарка обновлена');
  };
  r.readAsDataURL(f);
}
function uploadBg(inp){
  const f = inp.files[0]; if(!f) return;
  const r = new FileReader();
  r.onload = async ()=>{ currentUser.bg = r.result; try{ await updateDoc(doc(db,'users',currentUser.login), {bg:r.result}); }catch(e){} toast('Фон обновлён'); };
  r.readAsDataURL(f);
}
async function removeAvatar(){ if(!currentUser.avatar) return; if(!confirm('Удалить аватарку?')) return; currentUser.avatar=''; try{ await updateDoc(doc(db,'users',currentUser.login), {avatar:''}); }catch(e){} renderProfile(); toast('Аватарка удалена'); }
async function removeBg(){ if(!currentUser.bg) return; if(!confirm('Удалить фон профиля?')) return; currentUser.bg=''; try{ await updateDoc(doc(db,'users',currentUser.login), {bg:''}); }catch(e){} renderProfile(); toast('Фон удалён'); }
async function saveProfile(){
  const nick = document.getElementById('pNick').value.trim();
  const bio = document.getElementById('pBio').value;
  const showPhone = document.getElementById('pShowPhone').checked;
  if(nick) currentUser.nickname = nick;
  currentUser.bio = bio; currentUser.showPhone = showPhone;
  try{ await updateDoc(doc(db,'users',currentUser.login), {nickname:currentUser.nickname, bio, showPhone}); }catch(e){}
  toast('Профиль сохранён'); renderChatList(); renderSideUser();
}
function renderStories(){
  const box = document.getElementById('storiesBox'); if(!box) return;
  let html = '';
  for(let i=0;i<3;i++){
    const s = (currentUser.stories||[])[i];
    html += `<div class="story ${s?'filled':''}" style="position:relative">
      ${s ? `<img src="${s}" onclick="showImg('${s}')"><button onclick="event.stopPropagation();removeStory(${i})" style="position:absolute;top:2px;right:2px;background:#e11d48;color:#fff;border:none;border-radius:50%;width:20px;height:20px;cursor:pointer;font-size:12px;line-height:1;z-index:2">✕</button>` : `<span onclick="addStory(${i})">+ сторис</span>`}
    </div>`;
  }
  box.innerHTML = html;
}
function addStory(i){
  const inp = document.createElement('input'); inp.type='file'; inp.accept='image/*';
  inp.onchange = ()=>{
    const f = inp.files[0]; if(!f) return;
    const r = new FileReader();
    r.onload = async ()=>{ if(!currentUser.stories) currentUser.stories=[]; currentUser.stories[i]=r.result; try{ await updateDoc(doc(db,'users',currentUser.login), {stories:currentUser.stories}); }catch(e){} renderStories(); };
    r.readAsDataURL(f);
  };
  inp.click();
}
async function removeStory(i){
  if(!currentUser.stories || !currentUser.stories[i]) return; if(!confirm('Удалить сторис?')) return;
  currentUser.stories[i]=''; currentUser.stories = currentUser.stories.filter(Boolean);
  try{ await updateDoc(doc(db,'users',currentUser.login), {stories:currentUser.stories}); }catch(e){}
  renderStories(); toast('Сторис удалён');
}

/* КАРТОЧКА ПРОФИЛЯ */
function openProfileCard(login){
  if(!login) return;
  const u = usersCache[login]; if(!u) return;
  const isOwner = currentUser.login === login;
  const isAdmin = currentUser.admin;
  const canSeePhone = isOwner || isAdmin;
  const hist = (u.avatarHistory||[]).slice(-5).reverse();
  const box = document.getElementById('profileCardBox');
  box.innerHTML = `<div class="pc-avatar">${u.blocked ? `<img src="data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' fill='#1a0a0a'/><path d='M8 48 Q32 38 56 48 L56 60 L8 60 Z' fill='#2a1a10'/><rect x='22' y='18' width='20' height='26' rx='4' fill='#6b6b6b'/><path d='M16 52 Q32 46 48 52' stroke='#8b0000' stroke-width='2' fill='none'/></svg>`)}">` : (u.avatar ? `<img src="${u.avatar}">` : (u.nickname||login)[0].toUpperCase())}</div>
    <h3>${escapeHtml(u.nickname||login)} ${u.verified?'<span class="verified">✔</span>':''}</h3>
    <div class="pc-login">@${escapeHtml(login)}</div>
    <div class="pc-row"><span class="k">Статус</span><span>${u.blocked?'<span class="tag bad">ЗАБЛОКИРОВАН</span>':'<span class="tag ok">АКТИВЕН</span>'}</span></div>
    <div class="pc-row"><span class="k">Верификация</span><span>${u.verified?'<span class="tag gold">✔ Подтверждён</span>':'<span class="tag">Нет</span>'}</span></div>
    <div class="pc-row"><span class="k">Лицензия</span><span>${u.licensed?'<span class="tag ok">Есть</span>':'<span class="tag">Нет</span>'}</span></div>
    ${canSeePhone ? `<div class="pc-row"><span class="k">Телефон</span><span>${escapeHtml(u.phone||'—')}</span></div>` : `<div class="pc-row"><span class="k">Телефон</span><span style="color:#8a94ab">Скрыт</span></div>`}
    ${u.bio ? `<div class="pc-row"><span class="k">О себе</span><span>${escapeHtml(u.bio)}</span></div>` : ''}
    ${u.blocked ? `<div class="pc-row"><span class="k">Блокировка до</span><span>${u.blockUntil?fmtDate(u.blockUntil):'навсегда'}</span></div><div class="pc-row"><span class="k">Причина</span><span>${escapeHtml(u.blockReason||'—')}</span></div><div class="pc-row"><span class="k">Обжалование</span><span>Напишите в поддержку</span></div>` : ''}
    ${hist.length ? `<div class="section-title">История аватарок</div>${hist.map(a=>`<div class="h-item" style="display:flex;gap:8px;align-items:center;margin-bottom:6px"><img src="${a.url||a}" style="width:32px;height:32px;border-radius:50%;object-fit:cover"><span style="font-size:11px;color:#8a94ab">${a.time?fmtDate(a.time):''}</span></div>`).join('')}` : ''}
    ${!isOwner ? `<div style="margin-top:10px"><button class="btn small ghost" onclick="reportAccount('${login}')">⚠️ Пожаловаться на аккаунт</button></div>` : ''}
    <div style="margin-top:14px"><button class="btn ghost small" onclick="closeModal('profileModal')">Закрыть</button></div>`;
  document.getElementById('profileModal').classList.add('active');
}

/* ЛИЦЕНЗИЯ (карта-паспорт + демо-оплата) */
function renderLicense(){
  const u = currentUser;
  const area = document.getElementById('mainArea');
  const status = u.licensed ? '<span class="pass-status ok">АКТИВНА</span>' : '<span class="pass-status no">НЕ АКТИВНА</span>';
  area.innerHTML = `<div class="panel">
    <div class="card" style="text-align:center">
      <h3>💳 Лицензия Script|Exsut</h3>
      <div style="display:flex;flex-direction:column;align-items:center;gap:18px;padding:20px 0">
        <div class="pass-card">
          <div class="pass-top"><div class="pass-title">LICENSE</div><div class="pass-brand">Script|Exsut</div></div>
          <div class="pass-body">
            <div class="pass-photo">${u.avatar ? `<img src="${u.avatar}">` : (u.nickname||u.login)[0].toUpperCase()}</div>
            <div class="pass-info">
              <div class="pass-name">${escapeHtml(u.nickname||u.login)} ${u.verified?'<span class="verified">✔</span>':''}</div>
              <div class="pass-login">@${escapeHtml(u.login)}</div>
              <div class="pass-row"><span class="k">ID</span><span>#${escapeHtml(u.login).toUpperCase()}</span></div>
              <div class="pass-row"><span class="k">Статус</span>${status}</div>
              <div class="pass-row"><span class="k">Тариф</span><span>${LICENSE_PRICE} ₽ / навсегда</span></div>
            </div>
          </div>
          <div class="pass-bottom"><div class="pass-chip"></div><div class="pass-note">ЛИЦЕНЗИЯ ВЫДАЁТСЯ ТОЛЬКО ЧЕРЕЗ АДМИН-ПАНЕЛЬ</div></div>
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
      <div class="pay-steps">
        <div class="pay-step active"><div class="dot">1</div>Создание заявки</div>
        <div class="pay-step"><div class="dot">2</div>Подтверждение</div>
        <div class="pay-step"><div class="dot">3</div>Завершение</div>
      </div>
      <div class="section-title">Способ оплаты (демо)</div>
      <div class="pay-methods">
        <div class="pay-method ${payMethod==='card'?'active':''}" onclick="payMethod='card';renderBuyPanel()">
          <div class="pm-icon">💳</div>
          <div class="pm-name">Карта</div>
          <div class="pm-note">Демо-режим</div>
        </div>
        <div class="pay-method ${payMethod==='crypto'?'active':''}" onclick="payMethod='crypto';renderBuyPanel()">
          <div class="pm-icon">₿</div>
          <div class="pm-name">Крипто</div>
          <div class="pm-note">Демо-режим</div>
        </div>
      </div>
      <div style="background:#161b28;border:1px solid #1f2637;border-radius:10px;padding:12px;font-size:13px;color:#aab3c7;margin-bottom:12px">
        ${payMethod==='card'
          ? 'Демонстрационный перевод на карту. Реальные реквизиты не публикуются. Настройка — после обсуждения с родителем или опекуном.'
          : 'Демонстрационный перевод в криптовалюте. Реальные адреса не публикуются. Настройка — после обсуждения с родителем или опекуном.'}
      </div>
      <div class="field"><label>Номер транзакции (демо)</label><input id="txNumber" placeholder="например: DEMO-123"></div>
      <button class="btn gold" onclick="submitDemoTx()">Подтвердить (демо)</button>
      <div id="txStatus" class="pay-status" style="display:none"></div>
    </div>
  </div>`;
}
function submitDemoTx(){
  const num = document.getElementById('txNumber').value.trim();
  if(!num){ toast('Введите номер (демо)'); return; }
  const st = document.getElementById('txStatus');
  st.style.display='block'; st.className='pay-status paid';
  st.textContent='Демо-оплата подтверждена. Реальные платежи не подключены.';
  toast('Демо-оплата');
}

/* НАСТРОЙКИ */
function renderSettings(){
  const u = currentUser;
  const area = document.getElementById('mainArea');
  area.innerHTML = `<div class="panel">
    <div class="card">
      <h3>⚙️ Настройки аккаунта</h3>
      <div class="field"><label><input type="checkbox" id="setCall" ${u.canCall?'checked':''}> Разрешить звонки</label></div>
      <div class="field"><label><input type="checkbox" id="setWrite" ${u.canWrite?'checked':''}> Разрешить писать сообщения</label></div>
      <div class="field"><label><input type="checkbox" id="setShowPhone" ${u.showPhone!==false?'checked':''}> Показывать номер телефона</label></div>
      <button class="btn" onclick="saveSettings()">Сохранить настройки</button>
    </div>
    <div class="card"><h3>Выход</h3><button class="btn ghost" onclick="logout()">Выйти из аккаунта</button></div>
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
  const pendingProducts = productsCache.filter(p=>p.status==='pending');
  const allUsers = Object.values(usersCache);
  const accByTarget = {};
  accountReportsCache.forEach(r=>{ accByTarget[r.target] = accByTarget[r.target] || []; accByTarget[r.target].push(r); });

  area.innerHTML = `<div class="panel">
    <div class="card"><h3>🛡 История игроков</h3>
      <table><tr><th>Логин</th><th>Никнейм</th><th>Телефон</th><th>Статус</th><th>Действия</th></tr>
      ${allUsers.map(u=>`<tr><td>@${escapeHtml(u.login)}</td><td>${escapeHtml(u.nickname||'')}</td><td>${escapeHtml(u.phone||'')}</td>
        <td>${u.blocked?'<span class="tag bad">БЛОК</span>':'<span class="tag ok">АКТИВЕН</span>'} ${u.licensed?'<span class="tag ok">ЛИЦЕНЗИЯ</span>':''} ${u.verified?'<span class="tag gold">✔</span>':''} ${u.admin?'<span class="tag gold">АДМИН</span>':''}</td>
        <td><button class="btn small" onclick="adminLicense('${u.login}')">Лицензия</button> <button class="btn small ghost" onclick="adminBlock('${u.login}')">${u.blocked?'Разблок':'Блок'}</button> <button class="btn small ghost" onclick="adminDelete('${u.login}')">Удалить</button></td></tr>`).join('')}
      </table>
    </div>

    <div class="card"><h3>🛒 Товары на модерации (${pendingProducts.length})</h3>
      ${pendingProducts.length ? pendingProducts.map(p=>`
        <div class="script-card"><h4>${escapeHtml(p.title)} — @${escapeHtml(p.author)}</h4>
          <div class="desc">${escapeHtml(p.desc)} · ${escapeHtml(p.category)} · v${escapeHtml(p.version)} · ${p.price} ₽ (демо)</div>
          ${p.image?`<img src="${p.image}" style="max-width:160px;border-radius:8px;margin-bottom:8px">`:''}
          <button class="btn small gold" onclick="approveProduct('${p.id}')">Одобрить</button>
          <button class="btn small ghost" onclick="rejectProduct('${p.id}')">Отклонить</button>
        </div>`).join('') : '<div style="color:#8a94ab;font-size:13px">Нет товаров на модерации</div>'}
    </div>

    <div class="card"><h3>🚩 Жалобы на аккаунты (${accountReportsCache.length})</h3>
      ${Object.keys(accByTarget).length ? Object.keys(accByTarget).map(login=>{
        const list = accByTarget[login]; const pending = list.filter(x=>x.status==='pending').length;
        const u = usersCache[login] || {}; const flag = list.length >= 3 ? '<span class="tag bad">ПРОВЕРКА (3+)</span>' : '';
        return `<div class="script-card"><h4>@${escapeHtml(login)} ${flag}</h4>
          <div class="desc">Всего жалоб: <b>${list.length}</b> · Ожидают: <b>${pending}</b></div>
          ${list.map(r=>`<div style="border-top:1px solid #1f2637;padding:8px 0;font-size:12px"><div>Причина: <b>${escapeHtml(r.reason)}</b> · от @${escapeHtml(r.reporter)} · ${fmtDate(r.time)}</div><div>Статус: <b>${r.status==='pending'?'Ожидает':r.status==='reviewed'?'Рассмотрено':'Отклонено'}</b></div></div>`).join('')}
          <div style="margin-top:8px"><button class="btn small" onclick="adminBlockTemp('${login}')">⏳ Временная блокировка</button> <button class="btn small ghost" onclick="adminMarkReportsReviewed('${login}')">✅ Рассмотрено</button></div>
        </div>`;
      }).join('') : '<div style="color:#8a94ab;font-size:13px">Жалоб на аккаунты нет</div>'}
    </div>

    <div class="card"><h3>⚠️ Жалобы на сообщения (${pendingReports.length})</h3>
      ${pendingReports.length ? pendingReports.map(r=>`
        <div class="script-card"><h4>@${escapeHtml(r.reporter)} → @${escapeHtml(r.from)}</h4><div class="desc">${escapeHtml(r.reason)} · ${fmtDate(r.time)}</div><div class="code">${escapeHtml(r.text)}</div>
          <button class="btn small" onclick="viewReportedMsg('${r.id}')">👁 Просмотр</button>
          <button class="btn small gold" onclick="adminBanFromReport('${r.id}','${r.from}')">Забанить</button>
          <button class="btn small ghost" onclick="rejectReport('${r.id}')">Отклонить</button>
        </div>`).join('') : '<div style="color:#8a94ab;font-size:13px">Жалоб нет</div>'}
    </div>

    <div class="card"><h3>📝 Журнал модерации (${modLogsCache.length})</h3>
      ${modLogsCache.length ? modLogsCache.slice(-20).reverse().map(l=>`<div class="script-card"><h4>${escapeHtml(l.moderator)} — ${escapeHtml(l.action)}</h4><div class="desc">${fmtDate(l.time)} · @${escapeHtml(l.author||l.target||'')}</div><div class="code">${escapeHtml(l.text||l.reason||'')}</div></div>`).join('') : '<div style="color:#8a94ab;font-size:13px">Журнал пуст</div>'}
    </div>

    <div class="card"><h3>📞 Звонки (${callsCache.length})</h3>
      ${callsCache.length ? callsCache.slice(-20).reverse().map(c=>`<div class="script-card"><h4>@${escapeHtml(c.from)} → @${escapeHtml(c.to)} · ${c.type==='video'?'Видео':'Аудио'}</h4><div class="desc">${fmtDate(c.time)}</div>${c.recording?`<video controls src="${c.recording}" style="max-width:240px;border-radius:8px;margin-bottom:8px"></video><button class="btn small" onclick="downloadRecording('${c.id}')">⬇ Скачать</button>`:'<div style="color:#8a94ab;font-size:12px">Записи нет</div>'}</div>`).join('') : '<div style="color:#8a94ab;font-size:13px">Звонков пока нет</div>'}
    </div>

    <div class="card"><h3>📜 Заявки на скрипты (${pendingScripts.length})</h3>
      ${pendingScripts.length ? pendingScripts.map(s=>`<div class="script-card"><h4>@${escapeHtml(s.author)}</h4><div class="desc">${escapeHtml(s.desc)}</div><div class="code">${escapeHtml(s.code)}</div><button class="btn small gold" onclick="approveScript('${s.id}')">Одобрить</button> <button class="btn small ghost" onclick="rejectScript('${s.id}')">Отклонить</button></div>`).join('') : '<div style="color:#8a94ab;font-size:13px">Нет заявок</div>'}
    </div>

    <div class="card"><h3>💳 Транзакции (${pendingTx.length})</h3>
      ${pendingTx.length ? pendingTx.map(t=>`<div class="script-card"><h4>${escapeHtml(t.txNumber)} — @${escapeHtml(t.login)} — ${t.amount} ₽</h4><div class="desc">${t.status==='approved'?'Оплачено':t.status==='rejected'?'Отклонено':t.status==='expired'?'Просрочено':'Ожидает'}</div><button class="btn small gold" onclick="approveTx('${t.id}')">Подтвердить</button> <button class="btn small ghost" onclick="rejectTx('${t.id}')">Отклонить</button></div>`).join('') : '<div style="color:#8a94ab;font-size:13px">Нет транзакций</div>'}
    </div>

    <div class="card"><h3>📜 Опубликованные скрипты (${approvedScripts.length})</h3>
      ${approvedScripts.length ? approvedScripts.map(s=>`<div class="script-card"><h4>${escapeHtml(s.title)} (@${escapeHtml(s.author)})</h4><div class="desc">${escapeHtml(s.desc)}</div><div class="stats"><span>📋 ${s.copies||0}</span><span>👥 ${s.uses||0}</span></div><button class="btn small ghost" onclick="adminDeleteScript('${s.id}')">🗑 Удалить</button></div>`).join('') : '<div style="color:#8a94ab;font-size:13px">Нет скриптов</div>'}
    </div>

    <div class="card"><h3>📊 Статистика</h3>
      <div style="display:flex;gap:20px;flex-wrap:wrap">
        <div>👥 Игроков: <b>${allUsers.length}</b></div>
        <div>🚫 Заблокировано: <b>${allUsers.filter(u=>u.blocked).length}</b></div>
        <div>💳 С лицензией: <b>${allUsers.filter(u=>u.licensed).length}</b></div>
        <div>📜 Скриптов: <b>${scriptsCache.length}</b></div>
        <div>🛒 Товаров: <b>${productsCache.length}</b></div>
        <div>🧾 Транзакций: <b>${txsCache.length}</b></div>
        <div>⚠️ Жалоб: <b>${pendingReports.length}</b></div>
        <div>📞 Звонков: <b>${callsCache.length}</b></div>
      </div>
    </div>

    <div class="card"><h3>📢 Рассылка всем</h3><div class="field"><input id="broadcastText" placeholder="Введите сообщение…"></div><button class="btn" onclick="adminBroadcast()">Отправить всем</button></div>
    <div class="card"><h3>🔎 Поиск игрока</h3><div class="field"><input id="adminFindLogin" placeholder="Логин игрока…"></div><button class="btn ghost small" onclick="adminFind()">Найти</button><div id="adminFindResult" style="margin-top:10px"></div></div>
    <div class="card"><h3>📦 Экспорт данных</h3><button class="btn ghost small" onclick="adminExport()">Скачать JSON (все данные)</button></div>
  </div>`;
}
async function approveProduct(id){ try{ await updateDoc(doc(db,'products',id), {status:'approved'}); }catch(e){} toast('Товар одобрен'); renderAdmin(); }
async function rejectProduct(id){ try{ await updateDoc(doc(db,'products',id), {status:'rejected'}); }catch(e){} toast('Товар отклонён'); renderAdmin(); }
async function adminLicense(login){ if(!usersCache[login]) return; try{ await updateDoc(doc(db,'users',login), {licensed:true}); }catch(e){} toast('Лицензия выдана @'+login); renderAdmin(); }
async function adminUnlicense(login){ if(!usersCache[login]) return; try{ await updateDoc(doc(db,'users',login), {licensed:false}); }catch(e){} toast('Лицензия снята с @'+login); renderAdmin(); }
async function adminVerify(login){ if(!usersCache[login]) return; try{ await updateDoc(doc(db,'users',login), {verified: !usersCache[login].verified}); }catch(e){} renderAdmin(); }
async function adminBlock(login){ if(!usersCache[login] || usersCache[login].admin) return; try{ await updateDoc(doc(db,'users',login), {blocked: !usersCache[login].blocked}); }catch(e){} renderAdmin(); }
async function adminBlockTemp(login){
  if(!usersCache[login] || usersCache[login].admin) return;
  const hours = prompt('На сколько часов заблокировать @'+login+'? (например 24)'); if(!hours) return;
  const reason = prompt('Причина блокировки:'); if(!reason) return;
  const until = Date.now() + (+hours)*3600*1000;
  try{
    await updateDoc(doc(db,'users',login), {blocked:true, blockReason:reason, blockUntil:until, blockedBy:currentUser.login});
    const inbox = (usersCache[login].inbox||[]);
    inbox.push({text:`Ваш аккаунт заблокирован до ${fmtDate(until)}. Причина: ${reason}. Обжалование: напишите в поддержку.`, time:Date.now(), read:false});
    await updateDoc(doc(db,'users',login), {inbox}).catch(()=>{});
    await addDoc(collection(db,'modLogs'), {moderator:currentUser.login, action:'temp_block', target:login, reason, until, time:Date.now()});
    toast('Временная блокировка выдана'); renderAdmin();
  }catch(e){ toast('Ошибка: '+e.message); }
}
async function adminMarkReportsReviewed(login){
  const list = accountReportsCache.filter(r=>r.target===login && r.status==='pending');
  for(const r of list){ try{ await updateDoc(doc(db,'accountReports',r.id), {status:'reviewed', moderator: currentUser.login}); }catch(e){} }
  toast('Жалобы отмечены рассмотренными'); renderAdmin();
}
async function viewReportedMsg(reportId){
  const r = reportsCache.find(x=>x.id===reportId); if(!r) return;
  try{
    await addDoc(collection(db,'modLogs'), {moderator:currentUser.login, action:'view_message', reportId, author:r.from, text:r.text, time:Date.now()});
    if(usersCache[r.from]){ const inbox = usersCache[r.from].inbox||[]; inbox.push({text:'Ваше сообщение проверено модератором.', time:Date.now(), read:false}); await updateDoc(doc(db,'users',r.from), {inbox}).catch(()=>{}); }
    toast('Просмотр зафиксирован в журнале');
  }catch(e){ toast('Ошибка: '+e.message); }
}
async function adminBanFromReport(reportId, login){
  if(!login || login===ADMIN_LOGIN) return;
  try{ await updateDoc(doc(db,'users',login), {blocked:true}); await updateDoc(doc(db,'reports',reportId), {status:'resolved'}); toast('Пользователь @'+login+' заблокирован'); renderAdmin(); }catch(e){ toast('Ошибка: '+e.message); }
}
async function rejectReport(reportId){ try{ await updateDoc(doc(db,'reports',reportId), {status:'rejected'}); toast('Жалоба отклонена'); renderAdmin(); }catch(e){ toast('Ошибка: '+e.message); } }
async function adminDelete(login){ if(!usersCache[login] || usersCache[login].admin) return; if(!confirm('Удалить профиль @'+login+'?')) return; try{ await deleteDoc(doc(db,'users',login)); }catch(e){} toast('Профиль удалён'); renderAdmin(); }
async function approveScript(id){ try{ await updateDoc(doc(db,'scripts',id), {approved:true}); }catch(e){} toast('Скрипт одобрен'); renderAdmin(); }
async function rejectScript(id){ try{ await deleteDoc(doc(db,'scripts',id)); }catch(e){} renderAdmin(); }
async function adminDeleteScript(id){ const s = scriptsCache.find(x=>x.id===id); if(!s) return; if(!confirm('Удалить скрипт «' + (s.title||s.author) + '»?')) return; try{ await deleteDoc(doc(db,'scripts',id)); }catch(e){} toast('Скрипт удалён'); renderAdmin(); }
async function approveTx(id){ const t = txsCache.find(x=>x.id===id); if(!t) return; try{ await updateDoc(doc(db,'txs',id), {status:'approved'}); if(usersCache[t.login]) await updateDoc(doc(db,'users',t.login), {licensed:true}); }catch(e){} toast('Лицензия выдана @'+t.login); renderAdmin(); }
async function rejectTx(id){ const t = txsCache.find(x=>x.id===id); if(!t) return; try{ await updateDoc(doc(db,'txs',id), {status:'rejected'}); }catch(e){} toast('Транзакция отклонена'); renderAdmin(); }
async function adminBroadcast(){
  const text = document.getElementById('broadcastText').value.trim(); if(!text) return;
  await Promise.all(Object.keys(usersCache).map(login=>{ const inbox = (usersCache[login].inbox||[]); inbox.push({text, time:Date.now(), read:false}); return updateDoc(doc(db,'users',login), {inbox}).catch(()=>{}); }));
  toast('Уведомление отправлено всем');
}
function adminFind(){
  const q = document.getElementById('adminFindLogin').value.trim().toLowerCase();
  const u = usersCache[q]; const box = document.getElementById('adminFindResult');
  if(!u){ box.innerHTML = '<div style="color:#fca5a5">Игрок не найден</div>'; return; }
  box.innerHTML = `<div style="font-size:13px;line-height:1.6"><div>Логин: <b>@${escapeHtml(u.login)}</b></div><div>Никнейм: ${escapeHtml(u.nickname||'')}</div><div>Телефон: ${escapeHtml(u.phone||'')}</div><div>Статус: ${u.blocked?'ЗАБЛОКИРОВАН':'АКТИВЕН'}</div></div>`;
}
function adminExport(){
  const data = { users: usersCache, scripts: scriptsCache, txs: txsCache, products: productsCache, exportedAt: Date.now() };
  const blob = new Blob([JSON.stringify(data, null, 2)], {type:'application/json'});
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'script-exsut-backup.json'; a.click(); toast('Экспорт готов');
}

/* Закрытие модалок */
document.querySelectorAll('.modal').forEach(m=>{ m.addEventListener('click', e=>{ if(e.target===m) m.classList.remove('active'); }); });

/* ЭКСПОРТ ФУНКЦИЙ */
Object.assign(window, {
  toggleAuth, unlockAnon, applyAnon, doRegister, doLogin, logout,
  renderSearch, addFriend, openChat, sendMsg, editMsg, delMsg, reportMsg, reportAccount,
  attachPhoto, showImg, closeModal, toggleVoice, startCall, toggleMute, endCall, downloadRecording,
  uploadAvatar, uploadBg, removeAvatar, removeBg, saveProfile, renderStories, addStory, removeStory,
  renderBuyPanel, submitDemoTx, saveSettings,
  adminLicense, adminUnlicense, adminVerify, adminBlock, adminDelete, adminBlockTemp,
  adminMarkReportsReviewed, viewReportedMsg, adminBanFromReport, rejectReport,
  approveScript, rejectScript, adminDeleteScript, approveTx, rejectTx,
  adminBroadcast, adminFind, adminExport, switchView, openProfileCard,
  renderMarket, renderMarketGrid, openProduct, demoBuy, confirmDemoBuy, openReviewForm, submitReview,
  openProductForm, submitProduct, approveProduct, rejectProduct
});
