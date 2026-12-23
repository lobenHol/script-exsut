/* ============================================================
   КОНФИГ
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
const ADMIN_PASS  = '***';
const ANON_PASS   = '***';
const LICENSE_PRICE = 320;
const TX_START = 1200;
const PAY_TIMEOUT = 15;
const SHOP_AVATAR = `url("shop-avatar.jpg")`;
const BACKGROUND_IMAGE = SHOP_AVATAR;

const PAY_DETAILS = {
  card: {
    title: 'Банковская карта',
    lines: [
      'Номер карты: <b>2202 2033 2444 5555</b>',
      'Банк: <b>Сбербанк</b>',
      'Получатель: <b>Иван Иванов</b>'
    ]
  },
  other: {
    title: 'Другой способ',
    lines: [
      'Перевод по СБП / ЮMoney — реквизиты выдаются в чате поддержки после создания заказа.',
      'Напишите в «Поддержку», чтобы получить реквизиты.'
    ]
  }
};

/* FIREBASE */
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js';
import {
  getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword,
  onAuthStateChanged, signOut, updatePassword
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
let activeView = 'market';
let adminTab = 'licenses';
let ordersCache = [];
let dealReportsCache = [];
let refundsCache = [];
let dealTimers = {};
let adminInChat = {};
let snowEnabled = true;
let productsCache = [], purchasesCache = [], reviewsCache = [], txsCache = [];
let reportsCache = [], accountReportsCache = [], modLogsCache = [], callsCache = [], scriptsCache = [];
let unsubMessages=null, unsubUsers=null, unsubProducts=null, unsubPurchases=null, unsubReviews=null, unsubTxs=null, unsubReports=null, unsubAccountReports=null, unsubModLogs=null, unsubCalls=null, unsubScripts=null, unsubOrders=null, unsubDealReports=null, unsubRefunds=null;
let searchResults = [], marketFilter = 'all', marketQuery = '';
let payTimer = null, currentTx = null, payMethod = 'card';
let callState = { active:false, type:null, stream:null, recorder:null, chunks:[] };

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

/* ============================================================
   ЗАГРУЗКА + СНЕГОПАД
   ============================================================ */
const loaderBg = document.getElementById('loaderBg');
if(loaderBg) loaderBg.style.setProperty('--bgimg', BACKGROUND_IMAGE);

(function createSnow(){
  const layer = document.getElementById('snowLayer');
  if(!layer) return;
  for(let i=0;i<60;i++){
    const el = document.createElement('div');
    el.className = 'snowflake';
    el.style.left = Math.random()*100 + 'vw';
    el.style.animationDuration = (4 + Math.random()*6) + 's';
    el.style.animationDelay = (-Math.random()*6) + 's';
    el.style.opacity = 0.4 + Math.random()*0.6;
    el.style.width = el.style.height = (4 + Math.random()*7) + 'px';
    layer.appendChild(el);
  }
})();

let loadProgress = 0;
const loadTimer = setInterval(()=>{
  loadProgress += 2 + Math.random()*3;
  if(loadProgress >= 100){
    loadProgress = 100;
    clearInterval(loadTimer);
    setTimeout(()=>{ const l = document.getElementById('loader'); if(l) l.style.display='none'; }, 400);
  }
  const bar = document.getElementById('loadBar'); if(bar) bar.style.width = loadProgress+'%';
  const pct = document.getElementById('loadPct'); if(pct) pct.textContent = Math.floor(loadProgress)+'%';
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
if(countrySel){
  COUNTRIES.forEach((c,i)=>{
    const o = document.createElement('option');
    o.value = i; o.textContent = `${c.flag} ${c.name} (${c.code})`;
    countrySel.appendChild(o);
  });
}
function genPhone(){
  if(!countrySel) return;
  const i = +countrySel.value;
  const c = COUNTRIES[i];
  let num = '';
  const len = c.code === '+7' ? 10 : 9;
  for(let k=0;k<len;k++) num += Math.floor(Math.random()*10);
  const rp = document.getElementById('regPhone');
  if(rp) rp.value = `${c.flag} ${c.code} ${num.replace(/(\d{3})(\d{3})(\d{2})(\d{2})/,'$1 $2-$3-$4')}`;
}
if(countrySel){ countrySel.addEventListener('change', genPhone); genPhone(); }

/* ============================================================
   АВТОРИЗАЦИЯ
   ============================================================ */
function toggleAuth(mode){
  const lf = document.getElementById('loginForm'), rf = document.getElementById('regForm'), at = document.getElementById('authTitle');
  if(lf) lf.classList.toggle('hidden', mode!=='login');
  if(rf) rf.classList.toggle('hidden', mode!=='reg');
  if(at) at.textContent = mode==='login' ? 'Вход' : 'Регистрация';
}
function unlockAnon(){
  const p = document.getElementById('anonPass')?.value;
  if(p === ANON_PASS){
    document.getElementById('anonPanel')?.classList.remove('hidden');
    toast('Доступ к анонимному номеру открыт');
  } else toast('Неверный пароль');
}
function applyAnon(){
  const val = document.getElementById('anonStyle')?.value || '';
  const rp = document.getElementById('regPhone');
  if(rp) rp.value = '🕶️ ' + val;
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
  document.getElementById('auth')?.classList.remove('active');
  enterApp();
  subscribeAll();
  toast('Вход выполнен как администратор');
}

async function doRegister(){
  const login = (document.getElementById('regLogin')?.value || '').trim().toLowerCase();
  const p1 = document.getElementById('regPass')?.value || '';
  const p2 = document.getElementById('regPass2')?.value || '';
  const phone = document.getElementById('regPhone')?.value || '';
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
      password: p1,
      createdAt: Date.now()
    });
    await signOut(auth);
    toast('Аккаунт создан! Войдите.');
    toggleAuth('login');
    const ll = document.getElementById('loginLogin'); if(ll) ll.value = login;
  }catch(e){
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
      const ll = document.getElementById('loginLogin'); if(ll) ll.value = login;
    }catch(err){
      toast('Ошибка: ' + (e.code === 'auth/email-already-in-use' ? 'логин занят' : err.message));
    }
  }
}

async function doLogin(){
  const login = (document.getElementById('loginLogin')?.value || '').trim().toLowerCase();
  const pass = document.getElementById('loginPass')?.value || '';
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
    document.getElementById('auth')?.classList.remove('active');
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
  [unsubUsers,unsubScripts,unsubTxs,unsubReports,unsubAccountReports,unsubModLogs,unsubCalls,unsubProducts,unsubPurchases,unsubReviews,unsubOrders,unsubDealReports,unsubRefunds].forEach(f=>{ try{ f && f(); }catch(e){} });
  if(unsubMessages){ unsubMessages(); unsubMessages = null; }
  if(payTimer){ clearInterval(payTimer); payTimer = null; }
  document.getElementById('app')?.classList.remove('active');
  document.getElementById('auth')?.classList.add('active');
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
        signOut(auth); return;
      }
      currentUser = {login, ...data};
      document.getElementById('auth')?.classList.remove('active');
      enterApp();
      subscribeAll();
    }catch(err){ toast('Ошибка доступа: ' + err.message); }
  } else if(!currentUser){
    document.getElementById('app')?.classList.remove('active');
    document.getElementById('auth')?.classList.add('active');
  }
});

/* ============================================================
   ПОДПИСКИ
   ============================================================ */
function subscribeAll(){
  subscribeUsers(); subscribeScripts(); subscribeTxs();
  subscribeReports(); subscribeAccountReports(); subscribeModLogs(); subscribeCalls();
  subscribeProducts(); subscribePurchases(); subscribeReviews();
  subscribeOrders(); subscribeDealReports(); subscribeRefunds();
}
function subscribeUsers(){
  if(unsubUsers) unsubUsers();
  unsubUsers = onSnapshot(collection(db,'users'), snap=>{
    usersCache = {};
    snap.forEach(d=>{ usersCache[d.id] = d.data(); });
    if(activeView==='chats') renderChatsList();
    if(activeView==='admin') renderAdmin();
  }, err=>{ console.warn('users:', err.message); });
}
function subscribeScripts(){
  if(unsubScripts) unsubScripts();
  unsubScripts = onSnapshot(collection(db,'scripts'), snap=>{
    scriptsCache = [];
    snap.forEach(d=>scriptsCache.push({id:d.id, ...d.data()}));
    if(activeView==='admin') renderAdmin();
  }, err=>{ console.warn('scripts:', err.message); });
}
function subscribeTxs(){
  if(unsubTxs) unsubTxs();
  unsubTxs = onSnapshot(collection(db,'txs'), snap=>{
    txsCache = [];
    snap.forEach(d=>txsCache.push({id:d.id, ...d.data()}));
    if(activeView==='admin') renderAdmin();
  }, err=>{ console.warn('txs:', err.message); });
}
function subscribeReports(){
  if(unsubReports) unsubReports();
  unsubReports = onSnapshot(collection(db,'reports'), snap=>{
    reportsCache = [];
    snap.forEach(d=>reportsCache.push({id:d.id, ...d.data()}));
    if(activeView==='admin') renderAdmin();
  }, err=>{ console.warn('reports:', err.message); });
}
function subscribeAccountReports(){
  if(unsubAccountReports) unsubAccountReports();
  unsubAccountReports = onSnapshot(collection(db,'accountReports'), snap=>{
    accountReportsCache = [];
    snap.forEach(d=>accountReportsCache.push({id:d.id, ...d.data()}));
    if(activeView==='admin') renderAdmin();
  }, err=>{ console.warn('accountReports:', err.message); });
}
function subscribeModLogs(){
  if(unsubModLogs) unsubModLogs();
  unsubModLogs = onSnapshot(collection(db,'modLogs'), snap=>{
    modLogsCache = [];
    snap.forEach(d=>modLogsCache.push({id:d.id, ...d.data()}));
    if(activeView==='admin') renderAdmin();
  }, err=>{ console.warn('modLogs:', err.message); });
}
function subscribeCalls(){
  if(unsubCalls) unsubCalls();
  unsubCalls = onSnapshot(collection(db,'calls'), snap=>{
    callsCache = [];
    snap.forEach(d=>callsCache.push({id:d.id, ...d.data()}));
    if(activeView==='admin') renderAdmin();
  }, err=>{ console.warn('calls:', err.message); });
}
function subscribeProducts(){
  if(unsubProducts) unsubProducts();
  unsubProducts = onSnapshot(collection(db,'products'), snap=>{
    productsCache = [];
    snap.forEach(d=>productsCache.push({id:d.id, ...d.data()}));
    if(activeView==='market') renderMarket();
    if(activeView==='admin') renderAdmin();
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
    if(document.getElementById('marketGrid')) renderMarketGrid();
  }, err=>{ console.warn('reviews:', err.message); });
}
function subscribeOrders(){
  if(unsubOrders) unsubOrders();
  unsubOrders = onSnapshot(collection(db,'orders'), snap=>{
    ordersCache = [];
    snap.forEach(d=>ordersCache.push({id:d.id, ...d.data()}));
    if(activeView==='chats' && activeChat) openChat(activeChat);
    if(activeView==='admin') renderAdmin();
  }, err=>{ console.warn('orders:', err.message); });
}
function subscribeDealReports(){
  if(unsubDealReports) unsubDealReports();
  unsubDealReports = onSnapshot(collection(db,'dealReports'), snap=>{
    dealReportsCache = [];
    snap.forEach(d=>dealReportsCache.push({id:d.id, ...d.data()}));
    if(activeView==='admin') renderAdmin();
  }, err=>{ console.warn('dealReports:', err.message); });
}
function subscribeRefunds(){
  if(unsubRefunds) unsubRefunds();
  unsubRefunds = onSnapshot(collection(db,'refunds'), snap=>{
    refundsCache = [];
    snap.forEach(d=>refundsCache.push({id:d.id, ...d.data()}));
    if(activeView==='admin') renderAdmin();
  }, err=>{ console.warn('refunds:', err.message); });
}

/* ============================================================
   НАВИГАЦИЯ
   ============================================================ */
function enterApp(){
  document.getElementById('app')?.classList.add('active');
  renderNav();
  renderSideUser();
  switchView('market');
}
function renderNav(){
  const nav = document.getElementById('nav');
  if(!nav) return;
  const items = [
    ['market','🏠 Главная'],
    ['chats','💬 Чат'],
    ['publish','➕ Опубликовать скрипт'],
    ['purchases','📦 Мои покупки'],
    ['pay','💳 Лицензия'],
    ['profile','👤 Профиль'],
    ['settings','⚙️ Настройки']
  ];
  if(currentUser && currentUser.admin) items.push(['admin','🛡 Админ-панель']);
  nav.innerHTML = items.map(([id,label])=>
    `<button data-view="${id}" onclick="switchView('${id}')">${label}</button>`
  ).join('');
}
function renderSideUser(){
  const u = currentUser;
  const el = document.getElementById('sideUser');
  if(!el || !u) return;
  el.innerHTML = `
    <div class="su-avatar" style="background-image:${SHOP_AVATAR}"></div>
    <div>
      <div class="su-name">${escapeHtml(u.nickname||u.login)} ${u.verified?'<span class="verified">✔</span>':''}</div>
      <div class="su-status">● В сети</div>
    </div>`;
}
function switchView(view){
  activeView = view;
  document.querySelectorAll('#nav button').forEach(b=>
    b.classList.toggle('active', b.dataset.view===view));
  if(view==='chats') renderChats();
  else if(view==='market') renderMarket();
  else if(view==='publish') renderPublish();
  else if(view==='purchases') renderPurchases();
  else if(view==='pay') renderPayPage();
  else if(view==='profile') renderProfile();
  else if(view==='settings') renderSettings();
  else if(view==='admin') renderAdmin();
}

/* ============================================================
   МАРКЕТ СКРИПТОВ
   ============================================================ */
const MARKET_CATS = [
  ['all','Все'], ['mm2','MM2'], ['adopt','Adopt Me'], ['brookhaven','Brookhaven'],
  ['studio','Roblox Studio'], ['ui','UI'], ['npc','NPC'], ['data','Data Save'],
  ['tools','Инструменты'], ['guides','Гайды']
];

function renderMarket(){
  const area = document.getElementById('mainArea');
  if(!area) return;
  area.innerHTML = `<div class="panel">
    <div class="market-hero">
      <div>
        <h2>Маркет скриптов<br>для Roblox</h2>
        <p>Скрипты от игроков: MM2, Adopt Me, Brookhaven, Roblox Studio и другие. Только проверенные и разрешённые.</p>
        <div class="market-top" style="margin-top:14px">
          <input id="marketSearch" placeholder="Поиск по названию или автору…" value="${escapeHtml(marketQuery)}" oninput="marketQuery=this.value;renderMarketGrid()">
          <button class="btn small" onclick="marketFilter='all';renderMarket()">🔍</button>
        </div>
      </div>
      <div style="font-size:56px">📜</div>
    </div>
    <div class="market-cats" id="marketCats"></div>
    <div class="section-title">Скрипты игроков</div>
    <div class="market-grid" id="marketGrid"></div>
    <div class="card" style="margin-top:18px"><h3>🛡 Проверенные продавцы</h3><p style="font-size:13px;color:#aab3c7">Все скрипты проходят модерацию администратором. Запрещены читы, эксплойты и продажа аккаунтов.</p></div>
  </div>`;
  const cats = document.getElementById('marketCats');
  if(cats) cats.innerHTML = MARKET_CATS.map(([id,label])=>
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
  if(!list.length){ grid.innerHTML = `<div style="color:#8b95aa;font-size:14px">Скриптов пока нет.</div>`; return; }
  grid.innerHTML = list.map(p=>{
    const revs = reviewsCache.filter(r=>r.productId===p.id);
    const avg = revs.length ? (revs.reduce((s,r)=>s+(r.rating||0),0)/revs.length).toFixed(1) : null;
    return `<div class="product-card" onclick="openProduct('${p.id}')">
      <div class="product-thumb">${p.image?`<img src="${p.image}">`:'📜'}</div>
      <div class="product-title">${escapeHtml(p.title||'')}</div>
      <div class="product-author">@${escapeHtml(p.author||'')} <span class="seller-badge">Продавец скрипта</span></div>
      <div class="product-meta">${escapeHtml(p.category||'')} · v${escapeHtml(p.version||'1.0')}</div>
      <div class="product-price">${p.price>0?p.price+' ₽':'Бесплатно'}</div>
      <div class="product-rating">${avg?`★ ${avg} · ${revs.length} отзыв(ов)`:'Нет отзывов'}</div>
      <span class="mod-badge ok">✓ Одобрено</span>
    </div>`;
  }).join('');
}
function openProduct(id){
  const p = productsCache.find(x=>x.id===id); if(!p) return;
  const box = document.getElementById('profileCardBox'); if(!box) return;
  const revs = reviewsCache.filter(r=>r.productId===id);
  const bought = purchasesCache.some(x=>x.productId===id && x.buyer===currentUser.login);
  box.innerHTML = `<h3>${escapeHtml(p.title)}</h3>
    ${p.image?`<img src="${p.image}" style="max-width:100%;border-radius:10px;margin-bottom:10px">`:''}
    <div class="pc-row"><span class="k">Автор</span><span>@${escapeHtml(p.author)} <span class="seller-badge">Продавец скрипта</span></span></div>
    <div class="pc-row"><span class="k">Категория</span><span>${escapeHtml(p.category)}</span></div>
    <div class="pc-row"><span class="k">Версия</span><span>${escapeHtml(p.version)}</span></div>
    <div class="pc-row"><span class="k">Цена</span><span>${p.price>0?p.price+' ₽':'Бесплатно'}</span></div>
    <div class="pc-row"><span class="k">Описание</span><span>${escapeHtml(p.desc)}</span></div>
    <div style="margin-top:10px">
      ${bought
        ? `<div style="color:#86efac;font-size:12px;margin-bottom:8px">✔ Вы приобрели этот скрипт</div>
           <button class="btn small" onclick="openReviewForm('${id}')">Оставить отзыв</button>`
        : `<button class="btn gold" onclick="openPayForProduct('${id}')">Оплатить</button>`}
    </div>
    <div class="section-title">Отзывы (${revs.length})</div>
    ${revs.length
      ? revs.map(r=>`<div class="card" style="padding:12px"><h4 style="margin-bottom:4px">@${escapeHtml(r.author)} — ${'★'.repeat(r.rating||0)}</h4><div class="desc" style="font-size:13px;color:#aab3c7">${escapeHtml(r.text||'')}</div></div>`).join('')
      : '<div style="color:#8b95aa;font-size:12px">Отзывов пока нет</div>'}
    <div style="margin-top:12px"><button class="btn ghost small" onclick="closeModal('profileModal')">Закрыть</button></div>`;
  document.getElementById('profileModal')?.classList.add('active');
}

/* ============================================================
   ОТЗЫВЫ
   ============================================================ */
function openReviewForm(id){
  const box = document.getElementById('profileCardBox'); if(!box) return;
  box.innerHTML = `<h3>Оставить отзыв</h3>
    <div class="field"><label>Оценка</label>
      <div class="stars" id="stars" role="radiogroup" aria-label="Оценка">
        ${[1,2,3,4,5].map(i=>`<span class="star" tabindex="0" role="radio" aria-checked="false" data-i="${i}">★</span>`).join('')}
      </div>
    </div>
    <div class="field"><label>Текст</label><textarea id="rvText" rows="3"></textarea></div>
    <button class="btn" onclick="submitReview('${id}')">Отправить</button>
    <div style="margin-top:8px"><button class="btn ghost small" onclick="openProduct('${id}')">Назад</button></div>`;
  let selected = 0;
  const stars = box.querySelectorAll('.star');
  const paint = (n)=>stars.forEach(s=>s.classList.toggle('active', +s.dataset.i <= n));
  stars.forEach(s=>{
    s.addEventListener('mouseenter', ()=>paint(+s.dataset.i));
    s.addEventListener('mouseleave', ()=>paint(selected));
    s.addEventListener('click', ()=>{ selected = +s.dataset.i; paint(selected); window._rvRating = selected; });
    s.addEventListener('keydown', (e)=>{
      if(e.key === 'Enter' || e.key === ' '){ e.preventDefault(); selected = +s.dataset.i; paint(selected); window._rvRating = selected; }
      if(e.key === 'ArrowRight'){ const next = Math.min(5, +s.dataset.i + 1); stars[next-1].focus(); }
      if(e.key === 'ArrowLeft'){ const prev = Math.max(1, +s.dataset.i - 1); stars[prev-1].focus(); }
    });
  });
  document.getElementById('profileModal')?.classList.add('active');
}
async function submitReview(productId){
  const rating = window._rvRating || 0;
  const text = document.getElementById('rvText')?.value.trim() || '';
  if(!rating){ toast('Выберите оценку'); return; }
  if(!text){ toast('Напишите текст отзыва'); return; }
  const order = ordersCache.find(o => o.buyer === currentUser.login && o.productId === productId && o.status === 'completed');
  if(!order){ toast('Отзыв можно оставить только после завершённого заказа'); return; }
  const existing = reviewsCache.find(r => r.orderId === order.id);
  if(existing){ toast('Отзыв на этот заказ уже оставлен'); return; }
  try{
    await addDoc(collection(db,'reviews'), { productId, orderId: order.id, author: currentUser.login, rating, text, time: Date.now() });
    toast('Отзыв отправлен'); openProduct(productId);
  }catch(e){ toast('Ошибка: '+e.message); }
}

/* ============================================================
   ПУБЛИКАЦИЯ СКРИПТА
   ============================================================ */
function renderPublish(){
  const area = document.getElementById('mainArea'); if(!area) return;
  area.innerHTML = `<div class="panel">
    <div class="page-head"><h1>Опубликовать скрипт</h1><p>Только материалы, которые вы вправе распространять</p></div>
    <div class="card" style="max-width:640px">
      <div class="field"><label>Название скрипта</label><input id="prTitle" placeholder="Например: AutoFarm MM2"></div>
      <div class="field"><label>Категория</label><select id="prCat">${MARKET_CATS.filter(c=>c[0]!=='all').map(c=>`<option value="${c[0]}">${c[1]}</option>`).join('')}</select></div>
      <div class="field"><label>Что делает скрипт (описание)</label><textarea id="prDesc" rows="3"></textarea></div>
      <div class="field"><label>Код скрипта</label><textarea id="prCode" rows="5" placeholder="-- вставьте код"></textarea></div>
      <div class="grid2">
        <div class="field"><label>Версия</label><input id="prVer" value="1.0"></div>
        <div class="field"><label>Цена (₽)</label><input id="prPrice" type="number" value="0" min="0"></div>
      </div>
      <div class="field"><label>Изображение (своё или лицензированное)</label><input type="file" accept="image/*" id="prImg"></div>
      <div class="field"><label><input type="checkbox" id="prRights"> Подтверждаю, что у меня есть права на скрипт, и он не нарушает правила</label></div>
      <div class="pay-note">Запрещено: читы, эксплойты, продажа аккаунтов и игровых предметов.</div>
      <button class="btn" onclick="submitProduct()">Отправить на модерацию</button>
    </div>
  </div>`;
}
async function submitProduct(){
  const title = document.getElementById('prTitle')?.value.trim() || '';
  const category = document.getElementById('prCat')?.value || '';
  const desc = document.getElementById('prDesc')?.value.trim() || '';
  const code = document.getElementById('prCode')?.value.trim() || '';
  const version = document.getElementById('prVer')?.value.trim() || '1.0';
  const price = +(document.getElementById('prPrice')?.value || 0);
  const rights = document.getElementById('prRights')?.checked || false;
  const ph = document.getElementById('prImg')?.files?.[0];
  if(!title || !desc || !code){ toast('Заполните название, описание и код'); return; }
  if(!rights){ toast('Подтвердите права на скрипт'); return; }
  const finish = async image=>{
    try{
      await addDoc(collection(db,'products'), { title, category, desc, code, version, price, image, author:currentUser.login, status:'pending', createdAt:Date.now() });
      toast('Скрипт отправлен на модерацию');
      switchView('market');
    }catch(e){ toast('Ошибка: '+e.message); }
  };
  if(ph){ const r = new FileReader(); r.onload = ()=>finish(r.result); r.readAsDataURL(ph); }
  else finish('');
}

/* ============================================================
   ЛИЦЕНЗИЯ (платный доступ к скриптам)
   ============================================================ */
function renderPayPage(){
  const area = document.getElementById('mainArea'); if(!area) return;
  area.innerHTML = `<div class="panel">
    <div class="page-head">
      <div>
        <h1>Лицензия на скрипты</h1>
        <p>Платный доступ к скачиванию и установке скриптов с маркета.</p>
      </div>
    </div>
    <div class="pay-layout">
      <div class="pay-panel">
        <div class="pay-item">
          <div class="pi-icon">🔑</div>
          <div><h3>Лицензия Script Exsut</h3><p>Платный доступ к скриптам</p></div>
          <div style="margin-left:auto;font-size:22px;font-weight:800;color:#fff">${LICENSE_PRICE} ₽</div>
        </div>
        <div class="pay-row"><span class="k">Что даёт</span><span>Доступ к скачиванию скриптов игроков</span></div>
        <div class="pay-row"><span class="k">Срок</span><span>Навсегда</span></div>
        <div class="pay-row"><span class="k">Выдача</span><span>Администратором после проверки оплаты</span></div>
        <div class="pay-note">После оплаты заявка уходит администратору. Он проверит оплату и выдаст лицензию.</div>
        <button class="btn gold" onclick="goToPayForm()">Перейти к оплате</button>
      </div>
      <div class="pay-panel">
        <h3>Транзакция</h3>
        <div class="pay-steps">
          <div class="pay-step active"><div class="dot">1</div>Ожидает оплаты</div>
          <div class="pay-step"><div class="dot">2</div>Оплачено</div>
          <div class="pay-step"><div class="dot">3</div>Завершено</div>
        </div>
        <div class="pay-note">Таймер появится после выбора способа оплаты.</div>
      </div>
    </div>
  </div>`;
}

function goToPayForm(){
  const area = document.getElementById('mainArea'); if(!area) return;
  area.innerHTML = `<div class="panel">
    <div class="page-head"><div><h1>Способ оплаты</h1><p>Выберите удобный способ оплаты.</p></div></div>
    <div class="pay-layout">
      <div class="pay-panel">
        <h3>Способ оплаты</h3>
        <div class="pay-methods">
          <div class="pay-method ${payMethod==='card'?'active':''}" onclick="payMethod='card';goToPayForm()">
            <div class="pm-radio"></div><div class="pm-icon">💳</div>
            <div><div class="pm-name">Банковская карта</div><div class="pm-note">Быстро и безопасно</div></div>
          </div>
          <div class="pay-method ${payMethod==='other'?'active':''}" onclick="payMethod='other';goToPayForm()">
            <div class="pm-radio"></div><div class="pm-icon">•••</div>
            <div><div class="pm-name">Другой способ</div><div class="pm-note">ЮMoney, СБП и другие</div></div>
          </div>
        </div>
        <div class="pay-req">
          <div style="font-weight:700;margin-bottom:6px">${PAY_DETAILS[payMethod].title}</div>
          ${PAY_DETAILS[payMethod].lines.map(l=>`<div>${l}</div>`).join('')}
        </div>
        <button class="pay-confirm" onclick="createOrderAndPay()">🔒 Я оплатил</button>
        <div class="pay-note">Оплата производится через защищённого платёжного провайдера.</div>
        <div style="display:flex;justify-content:space-between;margin-top:10px">
          <button class="btn ghost small" onclick="switchView('pay')">← Назад к заказу</button>
          <button class="btn ghost small" onclick="cancelOrder()">Отменить заказ</button>
        </div>
      </div>
      <div class="pay-panel">
        <h3>Транзакция</h3>
        <div class="pay-steps">
          <div class="pay-step active"><div class="dot">1</div>Ожидает оплаты</div>
          <div class="pay-step"><div class="dot">2</div>Оплачено</div>
          <div class="pay-step"><div class="dot">3</div>Завершено</div>
        </div>
        <div class="pay-timer-box">
          <div class="label">До завершения оплаты</div>
          <div class="timer" id="payTimer">15:00</div>
          <div class="bar"><i id="payBar" style="width:100%"></i></div>
        </div>
        <div class="pay-note">После нажатия «Я оплатил» администратор проверит платёж и выдаст лицензию.</div>
      </div>
    </div>
  </div>`;
  startPayTimer();
}

function startPayTimer(){
  if(payTimer) clearInterval(payTimer);
  if(!currentTx || !currentTx.expiresAt) currentTx = { expiresAt: Date.now() + PAY_TIMEOUT*60000 };
  const tick = ()=>{
    const l = Math.max(0, currentTx.expiresAt - Date.now());
    const mm = Math.floor(l/60000), ss = Math.floor((l%60000)/1000);
    const t = document.getElementById('payTimer'), b = document.getElementById('payBar');
    if(t) t.textContent = `${String(mm).padStart(2,'0')}:${String(ss).padStart(2,'0')}`;
    if(b) b.style.width = (l/(PAY_TIMEOUT*60000))*100 + '%';
    if(l<=0){ clearInterval(payTimer); payTimer=null; toast('Время оплаты истекло'); }
  };
  tick();
  payTimer = setInterval(tick, 1000);
}

function cancelOrder(){
  if(payTimer){ clearInterval(payTimer); payTimer=null; }
  if(currentTx && currentTx.productId){
    const prod = productsCache.find(x=>x.id===currentTx.productId);
    if(prod && prod.status === 'sold') updateDoc(doc(db,'products',prod.id), {status:'approved'}).catch(()=>{});
  }
  currentTx = null;
  toast('Заказ отменён');
  switchView('pay');
}

/* Автоответ после оплаты + чат с продавцом */
async function createOrderAndPay(){
  if(!currentTx) currentTx = { txNumber:'№'+(TX_START + txsCache.length), time:Date.now(), expiresAt:Date.now()+PAY_TIMEOUT*60000, item:'Лицензия Script Exsut', price:LICENSE_PRICE };
  currentTx.method = payMethod;

  try{
    const ref = await addDoc(collection(db,'txs'), {
      txNumber: currentTx.txNumber,
      login: currentUser.login,
      amount: currentTx.price,
      method: payMethod,
      status: 'pending',
      time: Date.now()
    });
    currentTx.id = ref.id;
  }catch(e){}

  try{
    await addDoc(collection(db,'adminNotices'), {
      type:'license_payment',
      login: currentUser.login,
      txNumber: currentTx.txNumber,
      amount: currentTx.price,
      method: payMethod,
      text:`Игрок @${currentUser.login} сообщил об оплате лицензии ${currentTx.txNumber} (${currentTx.price} ₽). Проверьте и выдайте лицензию.`,
      time: Date.now(),
      status:'new'
    });
  }catch(e){}

  toast('Заявка отправлена администратору. Ожидайте выдачи лицензии.');
  openChat('support');
  switchView('chats');
}

function openPayForProduct(id){
  const p = productsCache.find(x=>x.id===id); if(!p) return;
  closeModal('profileModal');
  currentTx = {
    txNumber:'№'+(TX_START + txsCache.length),
    time: Date.now(),
    expiresAt: Date.now() + PAY_TIMEOUT*60000,
    item: p.title,
    price: p.price||0,
    productId: id,
    seller: p.author,
    code: p.code || ''
  };
  switchView('pay');
  goToPayForm();
}

/* ============================================================
   МОИ ПОКУПКИ / ЗАКАЗЫ
   ============================================================ */
function renderPurchases(){
  const area = document.getElementById('mainArea'); if(!area) return;
  const my = purchasesCache.filter(p=>p.buyer===currentUser.login);
  const myOrders = ordersCache.filter(o=>o.buyer===currentUser.login || o.seller===currentUser.login);
  area.innerHTML = `<div class="panel"><div class="page-head"><h1>Мои покупки и заказы</h1></div>
    <div class="card"><h3>Заказы</h3>
    ${myOrders.length ? myOrders.map(o=>`
      <div class="card" style="padding:14px">
        <h4>Заказ №${o.id} — ${o.buyer===currentUser.login?'покупка':'продажа'}</h4>
        <div class="desc" style="font-size:13px;color:#aab3c7">Статус: ${o.status} · ${o.price} ₽</div>
        <button class="btn small" onclick="openOrderChat('${o.id}')">Открыть чат заказа</button>
      </div>`).join('') : '<div style="color:#8b95aa;font-size:13px">Заказов пока нет</div>'}
    </div>
    <div class="card"><h3>Покупки</h3>
    ${my.length ? my.map(p=>{
      const prod = productsCache.find(x=>x.id===p.productId);
      return `<div class="card" style="padding:14px"><h4>${escapeHtml(prod?prod.title:'Скрипт')}</h4><div class="desc" style="font-size:13px;color:#aab3c7">${fmtDate(p.time)} · ${p.price} ₽</div></div>`;
    }).join('') : '<div style="color:#8b95aa;font-size:13px">Покупок пока нет</div>'}
    </div>
  </div>`;
}
function openOrderChat(orderId){
  const o = ordersCache.find(x=>x.id===orderId); if(!o) return;
  const other = o.buyer === currentUser.login ? o.seller : o.buyer;
  openChat(other);
  switchView('chats');
}

/* ============================================================
   ЧАТЫ
   ============================================================ */
let chatSearch = '';
function renderChats(){
  const area = document.getElementById('mainArea'); if(!area) return;
  area.innerHTML = `<div class="chat-layout">
    <div class="chat-side">
      <div class="chat-side-head"><h3>Чаты</h3><input id="chatSearch" placeholder="Поиск в чатах…" value="${escapeHtml(chatSearch)}" oninput="chatSearch=this.value;renderChatsList()"></div>
      <div class="chat-list" id="chatList"></div>
    </div>
    <div class="chat-main" id="chatMain"></div>
  </div>`;
  renderChatsList();
  if(activeChat) openChat(activeChat);
  else { const cm = document.getElementById('chatMain'); if(cm) cm.innerHTML = `<div style="display:flex;align-items:center;justify-content:center;height:100%;color:#8b95aa">Выберите чат слева</div>`; }
}
function renderChatsList(){
  const list = document.getElementById('chatList'); if(!list || !currentUser) return;
  let html = '';
  html += `<div class="chat-item ${activeChat==='support'?'active':''}" onclick="openChat('support')"><div class="avatar">🛡</div><div class="chat-meta"><div class="chat-name">Поддержка <span class="verified">✔</span></div><div class="chat-prev">Официальный чат</div></div></div>`;
  const q = chatSearch.trim().toLowerCase();
  const all = new Set([...(currentUser.friends||[]), ...ordersCache.filter(o=>o.buyer===currentUser.login||o.seller===currentUser.login).map(o=>o.buyer===currentUser.login?o.seller:o.buyer)]);
  all.forEach(other=>{
    if(!other || other===currentUser.login) return;
    const u = usersCache[other] || {};
    if(q && !(other.includes(q) || (u.nickname||'').toLowerCase().includes(q))) return;
    html += `<div class="chat-item ${activeChat===other?'active':''}" onclick="openChat('${other}')"><div class="avatar">${u.avatar?`<img src="${u.avatar}">`:(u.nickname||other)[0].toUpperCase()}</div><div class="chat-meta"><div class="chat-name">${escapeHtml(u.nickname||other)} ${u.verified?'<span class="verified">✔</span>':''}</div><div class="chat-prev">@${other}</div></div></div>`;
  });
  list.innerHTML = html;
}
function chatKey(a,b){ return [a,b].sort().join('__'); }
function openChat(other){
  if(!currentUser) return;
  activeChat = other;
  renderChatsList();
  const main = document.getElementById('chatMain'); if(!main) return;
  let title = other==='support' ? 'Поддержка' : '@'+other;
  const u = usersCache[other];
  if(u) title = (u.nickname||other);
  const mySale = ordersCache.find(o => o.seller === currentUser.login && o.buyer === other && o.status === 'paid');
  const myOrder = ordersCache.find(o => o.buyer === currentUser.login && o.seller === other && o.status === 'seller_done');

  main.innerHTML = `<div class="chat-top">
      <span class="who">${escapeHtml(title)}</span>
      <div class="actions">
        <button class="icon-btn" title="Пожаловаться" onclick="reportChat('${other}')">⚠️</button>
        <button class="icon-btn" title="Заблокировать" onclick="blockUser('${other}')">🚫</button>
        ${mySale ? `<button class="btn small gold" onclick="sellerMarkDone('${mySale.id}')">Я передал товар</button>` : ''}
        ${myOrder ? `<button class="btn small gold" onclick="buyerConfirmReceive('${myOrder.id}')">Подтвердить получение</button>` : ''}
        ${(mySale || myOrder) ? `<button class="btn small ghost" onclick="reportDeal('${(mySale||myOrder).id}')">Пожаловаться на сделку</button>` : ''}
      </div>
    </div>
    <div class="pinned">📌 Пожалуйста, ознакомьтесь с инструкцией перед использованием продукта</div>
    <div class="messages" id="messages"></div>
    <div class="composer">
      <button class="icon-btn" onclick="attachPhoto()">🖼</button>
      <button class="icon-btn" id="voiceBtn" onclick="toggleVoice()">🎤</button>
      <input type="text" id="msgInput" placeholder="Написать сообщение…" onkeydown="if(event.key==='Enter')sendMsg()">
      <button class="icon-btn" onclick="sendMsg()">➤</button>
    </div>`;
  if(unsubMessages){ unsubMessages(); unsubMessages = null; }
  const key = other==='support' ? 'support__'+currentUser.login : chatKey(currentUser.login, other);
  const msgsRef = collection(db,'chats',key,'messages');
  const q = query(msgsRef, orderBy('time'));
  unsubMessages = onSnapshot(q, snap=>{
    const box = document.getElementById('messages'); if(!box) return;
    const msgs = []; snap.forEach(d=>msgs.push({id:d.id, ...d.data()}));
    box.innerHTML = msgs.map(m=>renderMsg(m)).join('');
    box.scrollTop = box.scrollHeight;
  }, err=>{ toast('Ошибка чата: '+err.message); });
}
function renderMsg(m){
  let media = '';
  if(m.type==='image') media = `<img class="att" src="${m.media}" onclick="showImg('${m.media}')">`;
  if(m.type==='audio') media = `<audio controls src="${m.media}"></audio>`;
  if(m.from === 'system') return `<div class="msg system">${escapeHtml(m.text||'')}</div>`;
  const mine = m.from === currentUser.login;
  const tools = mine
    ? `<div class="tools"><button onclick="editMsg('${m.id}')">✎</button><button onclick="delMsg('${m.id}')">🗑</button></div>`
    : `<div class="tools"><button onclick="reportMsg('${m.id}','${escapeHtml(m.from)}','${escapeHtml(m.text||'')}')">⚠️</button></div>`;
  return `<div class="msg ${mine?'mine':'other'}">${tools}${media}<div>${escapeHtml(m.text||'')}</div><div class="meta">${m.timeStr||''} ${m.edited?'· изменено':''}</div></div>`;
}
async function sendMsg(){
  if(!activeChat || !currentUser) return;
  const inp = document.getElementById('msgInput'); if(!inp) return;
  const text = inp.value.trim(); if(!text) return;
  const key = activeChat==='support' ? 'support__'+currentUser.login : chatKey(currentUser.login, activeChat);
  try{
    await addDoc(collection(db,'chats',key,'messages'), { from: currentUser.login, text, time: Date.now(), timeStr: nowTime() });
    inp.value='';
  }catch(e){ toast('Ошибка: '+e.message); }
}
async function editMsg(id){
  const key = activeChat==='support' ? 'support__'+currentUser.login : chatKey(currentUser.login, activeChat);
  const nw = prompt('Изменить:'); if(!nw) return;
  try{ await updateDoc(doc(db,'chats',key,'messages',id), {text:nw, edited:true}); }catch(e){}
}
async function delMsg(id){
  const key = activeChat==='support' ? 'support__'+currentUser.login : chatKey(currentUser.login, activeChat);
  try{ await deleteDoc(doc(db,'chats',key,'messages',id)); }catch(e){}
}
async function reportMsg(id, from, text){
  const r = prompt('Причина: 1 спам, 2 оскорбление, 3 мошенничество'); if(!r) return;
  const map = {'1':'спам','2':'оскорбление','3':'мошенничество'};
  try{
    await addDoc(collection(db,'reports'), { msgId:id, from, text, reason:map[r]||'другое', reporter:currentUser.login, time:Date.now(), status:'pending' });
    toast('Жалоба отправлена');
  }catch(e){ toast('Ошибка'); }
}
function reportChat(login){
  toast('Жалоба на чат с @'+login+' отправлена модерации');
  addDoc(collection(db,'accountReports'), { target:login, reporter:currentUser.login, reason:'жалоба на чат', time:Date.now(), status:'pending' }).catch(()=>{});
}
function blockUser(login){
  if(confirm('Заблокировать @'+login+'?')) toast('Пользователь @'+login+' заблокирован');
}
function attachPhoto(){
  const i = document.createElement('input'); i.type='file'; i.accept='image/*';
  i.onchange = ()=>{
    const f = i.files[0]; if(!f) return;
    const r = new FileReader();
    r.onload = async ()=>{
      const key = activeChat==='support' ? 'support__'+currentUser.login : chatKey(currentUser.login, activeChat);
      try{ await addDoc(collection(db,'chats',key,'messages'), { from:currentUser.login, text:'', type:'image', media:r.result, time:Date.now(), timeStr:nowTime() }); }catch(e){}
    };
    r.readAsDataURL(f);
  };
  i.click();
}
function showImg(src){ const el = document.getElementById('imgModalSrc'); if(el) el.src = src; document.getElementById('imgModal')?.classList.add('active'); }
function closeModal(id){ document.getElementById(id)?.classList.remove('active'); }

/* ГОЛОСОВЫЕ */
let recorder = null, recChunks = [];
function toggleVoice(){
  if(recorder && recorder.state==='recording'){ recorder.stop(); return; }
  if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia){ toast('Микрофон недоступен'); return; }
  navigator.mediaDevices.getUserMedia({audio:true}).then(stream=>{
    recorder = new MediaRecorder(stream); recChunks = [];
    recorder.ondataavailable = e=>recChunks.push(e.data);
    recorder.onstop = async ()=>{
      const blob = new Blob(recChunks, {type:'audio/webm'});
      const r = new FileReader();
      r.onload = async ()=>{
        const key = activeChat==='support' ? 'support__'+currentUser.login : chatKey(currentUser.login, activeChat);
        try{ await addDoc(collection(db,'chats',key,'messages'), { from:currentUser.login, text:'', type:'audio', media:r.result, time:Date.now(), timeStr:nowTime() }); }catch(e){}
      };
      r.readAsDataURL(blob);
      stream.getTracks().forEach(t=>t.stop());
      const vb = document.getElementById('voiceBtn'); if(vb) vb.textContent='🎤';
    };
    recorder.start();
    document.getElementById('voiceBtn').textContent='⏹';
    toast('Запись…');
    setTimeout(()=>{ if(recorder.state==='recording') recorder.stop(); }, 30000);
  }).catch(()=>toast('Нет доступа к микрофону'));
}

/* ЗАГЛУШКИ ЗВОНКОВ */
function startCall(type){ toast('Звонки скоро появятся'); }
function toggleMute(){ toast('Микрофон переключён'); }
function endCall(){ document.getElementById('callModal')?.classList.remove('active'); }
function downloadRecording(){ toast('Запись скачивается'); }

/* ============================================================
   СДЕЛКА: ПРОДАВЕЦ / ПОКУПАТЕЛЬ / ЖАЛОБА / АДМИН
   ============================================================ */
async function sellerMarkDone(orderId){
  try{
    await updateDoc(doc(db,'orders',orderId), {status:'seller_done', sellerDoneAt:Date.now()});
    toast('Заказ отмечен как выполненный');
    const o = ordersCache.find(x=>x.id===orderId);
    if(o){
      const key = chatKey(o.buyer, o.seller);
      const prod = productsCache.find(p=>p.id===o.productId);
      await addDoc(collection(db,'chats',key,'messages'), { from:'system', text:`Продавец передал товар. Скрипт: ${prod?.code||'см. описание'}. Покупатель, подтвердите получение.`, time:Date.now(), timeStr:nowTime() });
      startConfirmTimer(orderId);
    }
  }catch(e){ toast('Ошибка: '+e.message); }
}
function startConfirmTimer(orderId){
  if(dealTimers[orderId]) clearTimeout(dealTimers[orderId]);
  dealTimers[orderId] = setTimeout(async ()=>{
    const o = ordersCache.find(x=>x.id===orderId);
    if(!o || o.status !== 'seller_done') return;
    try{
      await addDoc(collection(db,'adminNotices'), { type:'order_confirm_timeout', orderId, buyer:o.buyer, seller:o.seller, text:`Покупатель @${o.buyer} не подтвердил заказ №${orderId} в течение 5 минут.`, time:Date.now(), status:'new' });
      toast('Администратор уведомлён о задержке подтверждения');
    }catch(e){}
  }, 5*60*1000);
}
async function buyerConfirmReceive(orderId){
  const o = ordersCache.find(x=>x.id===orderId); if(!o) return;
  try{
    await updateDoc(doc(db,'orders',orderId), {status:'completed', buyerConfirmedAt:Date.now(), reviewAllowed:true});
    if(dealTimers[orderId]){ clearTimeout(dealTimers[orderId]); delete dealTimers[orderId]; }
    toast('Получение подтверждено. Деньги отправлены продавцу.');
    const key = chatKey(o.buyer, o.seller);
    await addDoc(collection(db,'chats',key,'messages'), { from:'system', text:'Покупатель подтвердил получение. Сделка завершена, средства переданы продавцу.', time:Date.now(), timeStr:nowTime() });
  }catch(e){ toast('Ошибка: '+e.message); }
}
async function reportDeal(orderId){
  const o = ordersCache.find(x=>x.id===orderId); if(!o) return;
  const reason = prompt('Причина жалобы на сделку:'); if(!reason) return;
  try{
    const key = chatKey(o.buyer, o.seller);
    await addDoc(collection(db,'dealReports'), { orderId, buyer:o.buyer, seller:o.seller, reason, reporter: currentUser.login, time:Date.now(), status:'pending', chatKey:key });
    adminInChat[key] = true;
    await addDoc(collection(db,'chats',key,'messages'), { from:'system', text:'Администратор подключился к чату для решения проблемы.', time:Date.now(), timeStr:nowTime() });
    toast('Жалоба отправлена. Администратор подключился к чату.');
  }catch(e){ toast('Ошибка: '+e.message); }
}
async function adminOpenDealChat(reportId){
  const r = dealReportsCache.find(x=>x.id===reportId); if(!r) return;
  adminInChat[r.chatKey] = true;
  activeChat = r.buyer === currentUser.login ? r.seller : r.buyer;
  switchView('chats');
  await addDoc(collection(db,'modLogs'), { moderator:currentUser.login, action:'open_deal_chat', orderId:r.orderId, chatKey:r.chatKey, time:Date.now() });
}
async function adminRefundDeal(reportId){
  const r = dealReportsCache.find(x=>x.id===reportId); if(!r) return;
  const reason = prompt('Причина возврата:'); if(!reason) return;
  try{
    await updateDoc(doc(db,'dealReports',reportId), {status:'refunded'});
    await addDoc(collection(db,'modLogs'), { moderator:currentUser.login, action:'refund', orderId:r.orderId, reason, time:Date.now() });
    toast('Возврат оформлен');
  }catch(e){ toast('Ошибка: '+e.message); }
}
async function adminConfirmDeal(reportId){
  const r = dealReportsCache.find(x=>x.id===reportId); if(!r) return;
  const reason = prompt('Причина подтверждения:'); if(!reason) return;
  try{
    await updateDoc(doc(db,'orders',r.orderId), {status:'completed', adminConfirmed:true, reviewAllowed:true});
    await updateDoc(doc(db,'dealReports',reportId), {status:'resolved'});
    await addDoc(collection(db,'modLogs'), { moderator:currentUser.login, action:'confirm_deal', orderId:r.orderId, reason, time:Date.now() });
    toast('Сделка подтверждена');
  }catch(e){ toast('Ошибка: '+e.message); }
}
async function adminCancelDeal(reportId){
  const r = dealReportsCache.find(x=>x.id===reportId); if(!r) return;
  const reason = prompt('Причина отмены:'); if(!reason) return;
  try{
    await updateDoc(doc(db,'orders',r.orderId), {status:'cancelled'});
    await updateDoc(doc(db,'dealReports',reportId), {status:'cancelled'});
    await addDoc(collection(db,'modLogs'), { moderator:currentUser.login, action:'cancel_deal', orderId:r.orderId, reason, time:Date.now() });
    toast('Заказ отменён');
  }catch(e){ toast('Ошибка: '+e.message); }
}

/* ЗАПРОС ВОЗВРАТА */
async function requestRefund(){
  const reason = prompt('Причина возврата:'); if(!reason) return;
  try{
    await addDoc(collection(db,'refunds'), { login: currentUser.login, reason, time: Date.now(), status: 'pending' });
    await addDoc(collection(db,'adminNotices'), { type:'refund_request', login: currentUser.login, reason, text:`Игрок @${currentUser.login} запросил возврат. Причина: ${reason}`, time: Date.now(), status:'new' });
    toast('Запрос возврата отправлен администратору');
  }catch(e){ toast('Ошибка: '+e.message); }
}
async function adminApproveRefund(id){
  try{ await updateDoc(doc(db,'refunds',id), {status:'approved'}); toast('Возврат подтверждён'); renderAdmin(); }catch(e){ toast('Ошибка: '+e.message); }
}
async function adminRejectRefund(id){
  try{ await updateDoc(doc(db,'refunds',id), {status:'rejected'}); toast('Возврат отклонён'); renderAdmin(); }catch(e){ toast('Ошибка: '+e.message); }
}

/* ============================================================
   ПРОФИЛЬ / НАСТРОЙКИ / АДМИН
   ============================================================ */
function renderProfile(){
  const u = currentUser; if(!u) return;
  const area = document.getElementById('mainArea'); if(!area) return;
  const ordersCount = ordersCache.filter(o=>o.buyer===u.login).length;
  const favCount = (u.favorites||[]).length;
  area.innerHTML = `<div class="panel"><div class="page-head"><h1>Мой профиль</h1></div>
    <div class="card">
      <div style="display:flex;gap:16px;align-items:center;margin-bottom:16px">
        <div class="avatar" style="width:80px;height:80px;font-size:28px">${u.avatar?`<img src="${u.avatar}">`:(u.nickname||u.login)[0].toUpperCase()}</div>
        <div>
          <h2>${escapeHtml(u.nickname||u.login)} ${u.verified?'<span class="verified">✔</span>':''}</h2>
          <p style="color:#8b95aa;font-size:13px">@${u.login}</p>
          <p>${u.admin?'<span class="tag gold">АДМИНИСТРАТОР</span>':''} ${u.licensed?'<span class="tag ok">ЛИЦЕНЗИЯ</span>':''}</p>
        </div>
      </div>
      <div style="display:flex;gap:18px;margin:10px 0 16px">
        <div style="text-align:center"><div style="font-size:20px;font-weight:800;color:#fff">${ordersCount}</div><div style="font-size:11px;color:#8b95aa">Покупок</div></div>
        <div style="text-align:center"><div style="font-size:20px;font-weight:800;color:#fff">${favCount}</div><div style="font-size:11px;color:#8b95aa">Избранное</div></div>
        <div style="text-align:center"><div style="font-size:20px;font-weight:800;color:#fff">0</div><div style="font-size:11px;color:#8b95aa">Вопросов</div></div>
      </div>
      <div class="section-title">Настройки</div>
      <div class="field"><label>Имя пользователя</label><input id="pNick" value="${escapeHtml(u.nickname||'')}"></div>
      <div class="field"><label>О себе</label><textarea id="pBio" rows="3">${escapeHtml(u.bio||'')}</textarea></div>
      <div class="field"><label>Email</label><input value="${u.email||'не указан'}" disabled></div>
      <div class="grid2">
        <div class="field"><label>Аватарка</label><input type="file" accept="image/*" onchange="uploadAvatar(this)"></div>
        <div class="field"><label>Фон</label><input type="file" accept="image/*" onchange="uploadBg(this)"></div>
      </div>
      <button class="btn" onclick="saveProfile()">Сохранить</button>
      <button class="btn ghost" style="margin-top:10px" onclick="requestRefund()">Запросить возврат</button>
    </div></div>`;
}
function uploadAvatar(inp){
  const f = inp.files[0]; if(!f) return;
  const r = new FileReader();
  r.onload = async ()=>{
    currentUser.avatar = r.result;
    try{ await updateDoc(doc(db,'users',currentUser.login), {avatar:r.result}); }catch(e){}
    renderProfile(); renderSideUser(); toast('Аватарка обновлена');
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
async function saveProfile(){
  const nick = document.getElementById('pNick')?.value.trim() || '';
  const bio = document.getElementById('pBio')?.value || '';
  if(nick) currentUser.nickname = nick;
  currentUser.bio = bio;
  try{ await updateDoc(doc(db,'users',currentUser.login), {nickname:currentUser.nickname, bio}); }catch(e){}
  toast('Профиль сохранён'); renderSideUser();
}
function renderSettings(){
  const area = document.getElementById('mainArea'); if(!area || !currentUser) return;
  area.innerHTML = `<div class="panel"><div class="page-head"><h1>Настройки</h1></div><div class="card">
    <div class="field"><label><input type="checkbox" id="setCall" ${currentUser.canCall?'checked':''}> Разрешить звонки</label></div>
    <div class="field"><label><input type="checkbox" id="setWrite" ${currentUser.canWrite?'checked':''}> Разрешить сообщения</label></div>
    <div class="field"><label><input type="checkbox" id="setSnow" ${snowEnabled?'checked':''}> Анимация снегопада</label></div>
    <button class="btn" onclick="saveSettings()">Сохранить</button></div>
    <div class="card"><h3>Выход</h3><button class="btn ghost" onclick="logout()">Выйти из аккаунта</button></div></div>`;
}
async function saveSettings(){
  currentUser.canCall = document.getElementById('setCall')?.checked || false;
  currentUser.canWrite = document.getElementById('setWrite')?.checked || false;
  snowEnabled = document.getElementById('setSnow')?.checked || false;
  const snowLayer = document.getElementById('snowLayer');
  if(snowLayer) snowLayer.style.display = snowEnabled ? 'block' : 'none';
  try{ await updateDoc(doc(db,'users',currentUser.login), {canCall:currentUser.canCall, canWrite:currentUser.canWrite}); }catch(e){}
  toast('Настройки сохранены');
}

/* ============================================================
   АДМИН-ПАНЕЛЬ (много функций + логи + пароли + чаты)
   ============================================================ */
function renderAdmin(){
  if(!currentUser || !currentUser.admin){ toast('Доступ только для администратора'); return; }
  const area = document.getElementById('mainArea'); if(!area) return;
  area.innerHTML = `<div class="panel">
    <div class="page-head"><h1>Админ-панель</h1></div>
    <div class="admin-tabs" id="adminTabs"></div>
    <div id="adminContent"></div>
  </div>`;
  const tabs = [
    ['licenses','💳 Лицензии'],
    ['refunds','↩️ Возвраты'],
    ['moderation','🛒 Модерация'],
    ['published','📜 Скрипты'],
    ['deals','⚖️ Жалобы на сделки'],
    ['reports','⚠️ Жалобы на сообщения'],
    ['users','👥 Игроки'],
    ['passwords','🔑 Пароли'],
    ['logs','📝 Логи'],
    ['chats','💬 Все чаты'],
    ['export','📦 Экспорт']
  ];
  const tabsEl = document.getElementById('adminTabs');
  if(tabsEl) tabsEl.innerHTML = tabs.map(([id,label])=>
    `<button class="${adminTab===id?'active':''}" onclick="adminTab='${id}';renderAdmin()">${label}</button>`
  ).join('');
  const content = document.getElementById('adminContent');
  if(!content) return;

  if(adminTab === 'licenses'){
    const pending = txsCache.filter(t=>t.status==='pending');
    content.innerHTML = `<div class="card"><h3>💳 Заявки на лицензию (${pending.length})</h3>
      ${pending.length ? pending.map(t=>`
        <div class="card" style="padding:14px">
          <h4>${escapeHtml(t.txNumber)} — @${escapeHtml(t.login)} — ${t.amount} ₽</h4>
          <div class="desc" style="font-size:13px;color:#aab3c7">Способ: ${escapeHtml(t.method||'')} · ${fmtDate(t.time)}</div>
          <button class="btn small gold" onclick="adminApproveTx('${t.id}','${t.login}')">Выдать лицензию</button>
          <button class="btn small ghost" onclick="adminRejectTx('${t.id}')">Отклонить</button>
        </div>`).join('') : '<div style="color:#8b95aa">Нет заявок</div>'}
    </div>`;
  }
  else if(adminTab === 'refunds'){
    const pending = refundsCache.filter(r=>r.status==='pending');
    content.innerHTML = `<div class="card"><h3>↩️ Возвраты (${pending.length})</h3>
      ${pending.length ? pending.map(r=>`
        <div class="card" style="padding:14px">
          <h4>@${escapeHtml(r.login)} — ${fmtDate(r.time)}</h4>
          <div class="desc">Причина: ${escapeHtml(r.reason)}</div>
          <button class="btn small gold" onclick="adminApproveRefund('${r.id}')">Подтвердить</button>
          <button class="btn small ghost" onclick="adminRejectRefund('${r.id}')">Отклонить</button>
        </div>`).join('') : '<div style="color:#8b95aa">Нет запросов</div>'}
    </div>`;
  }
  else if(adminTab === 'moderation'){
    const pending = productsCache.filter(p=>p.status==='pending');
    content.innerHTML = `<div class="card"><h3>🛒 Товары на модерации (${pending.length})</h3>
      ${pending.length ? pending.map(p=>`
        <div class="card" style="padding:14px">
          <h4>${escapeHtml(p.title)} — @${escapeHtml(p.author)}</h4>
          <div class="desc" style="font-size:13px;color:#aab3c7">${escapeHtml(p.desc)}</div>
          <div class="code" style="font-family:Consolas,monospace;font-size:12px;color:#9ad6a0;white-space:pre-wrap;background:#0b0e15;border:1px solid var(--line);border-radius:8px;padding:10px;max-height:140px;overflow:auto;margin:8px 0">${escapeHtml(p.code||'')}</div>
          <button class="btn small gold" onclick="approveProduct('${p.id}')">Одобрить</button>
          <button class="btn small ghost" onclick="rejectProduct('${p.id}')">Отклонить</button>
          <button class="btn small ghost" onclick="deleteProduct('${p.id}')">🗑 Удалить</button>
        </div>`).join('') : '<div style="color:#8b95aa">Нет товаров</div>'}
    </div>`;
  }
  else if(adminTab === 'published'){
    const published = productsCache.filter(p=>p.status==='approved');
    content.innerHTML = `<div class="card"><h3>📜 Опубликованные скрипты (${published.length})</h3>
      ${published.length ? published.map(p=>`
        <div class="card" style="padding:14px">
          <h4>${escapeHtml(p.title)} — @${escapeHtml(p.author)}</h4>
          <div class="desc">${escapeHtml(p.desc)} · ${p.price} ₽</div>
          <button class="btn small ghost" onclick="deleteProduct('${p.id}')">🗑 Удалить объявление</button>
        </div>`).join('') : '<div style="color:#8b95aa">Нет скриптов</div>'}
    </div>`;
  }
  else if(adminTab === 'deals'){
    const pending = dealReportsCache.filter(r=>r.status==='pending');
    content.innerHTML = `<div class="card"><h3>⚖️ Жалобы на сделки (${pending.length})</h3>
      ${pending.length ? pending.map(r=>`
        <div class="card" style="padding:14px">
          <h4>Заказ №${r.orderId} — @${escapeHtml(r.buyer)} ↔ @${escapeHtml(r.seller)}</h4>
          <div class="desc">Причина: ${escapeHtml(r.reason)} · от @${escapeHtml(r.reporter)}</div>
          <button class="btn small" onclick="adminOpenDealChat('${r.id}')">Открыть чат сделки</button>
          <button class="btn small gold" onclick="adminRefundDeal('${r.id}')">Оформить возврат</button>
          <button class="btn small" onclick="adminConfirmDeal('${r.id}')">Подтвердить сделку</button>
          <button class="btn small ghost" onclick="adminCancelDeal('${r.id}')">Отменить заказ</button>
        </div>`).join('') : '<div style="color:#8b95aa">Жалоб нет</div>'}
    </div>`;
  }
  else if(adminTab === 'reports'){
    const pending = reportsCache.filter(r=>r.status==='pending');
    content.innerHTML = `<div class="card"><h3>⚠️ Жалобы на сообщения (${pending.length})</h3>
      ${pending.length ? pending.map(r=>`
        <div class="card" style="padding:14px">
          <h4>@${escapeHtml(r.reporter)} → @${escapeHtml(r.from)}</h4>
          <div class="desc">${escapeHtml(r.reason)}</div>
          <div class="code">${escapeHtml(r.text||'')}</div>
        </div>`).join('') : '<div style="color:#8b95aa">Жалоб нет</div>'}
    </div>`;
  }
  else if(adminTab === 'users'){
    content.innerHTML = `<div class="card"><h3>👥 Игроки (${Object.keys(usersCache).length})</h3>
      <div class="field"><input id="adminUserSearch" placeholder="Поиск по логину или нику…" oninput="filterAdminUsers(this.value)"></div>
      <table><tr><th>Логин</th><th>Ник</th><th>Телефон</th><th>Статус</th><th>Действия</th></tr>
      <tbody id="adminUsersBody">${renderAdminUsersRows()}</tbody>
      </table>
    </div>`;
  }
  else if(adminTab === 'passwords'){
    const list = Object.values(usersCache).filter(u=>u.password);
    content.innerHTML = `<div class="card"><h3>🔑 Пароли игроков (${list.length})</h3>
      <p style="font-size:12px;color:#fca5a5;margin-bottom:10px">Видно только администратору. Не публикуйте.</p>
      <table class="pw-table"><tr><th>Логин</th><th>Пароль</th><th>Ник</th><th>Телефон</th></tr>
      ${list.map(u=>`<tr><td>@${escapeHtml(u.login)}</td><td>${escapeHtml(u.password)}</td><td>${escapeHtml(u.nickname||'')}</td><td>${escapeHtml(u.phone||'')}</td></tr>`).join('')}
      </table>
    </div>`;
  }
  else if(adminTab === 'logs'){
    content.innerHTML = `<div class="card"><h3>📝 Логи модерации (${modLogsCache.length})</h3>
      ${modLogsCache.length ? modLogsCache.slice(-50).reverse().map(l=>`
        <div class="log-row">
          <b>@${escapeHtml(l.moderator||'')}</b>
          <span>${escapeHtml(l.action||'')}</span>
          <span>${l.orderId?('заказ №'+l.orderId):''}</span>
          <span>${escapeHtml(l.reason||l.text||'')}</span>
          <span style="color:#8b95aa">${fmtDate(l.time)}</span>
        </div>`).join('') : '<div style="color:#8b95aa">Логов нет</div>'}
    </div>`;
  }
  else if(adminTab === 'chats'){
    const chats = Object.keys(usersCache);
    content.innerHTML = `<div class="card"><h3>💬 Все чаты игроков</h3>
      <p style="font-size:12px;color:#8b95aa;margin-bottom:10px">Выберите игрока — откроется его чат с поддержкой и список сообщений.</p>
      ${chats.map(login=>`
        <div class="card" style="padding:14px">
          <h4>@${escapeHtml(login)}</h4>
          <button class="btn small" onclick="adminViewUserChat('${login}')">Показать сообщения</button>
        </div>`).join('')}
      <div id="adminChatView"></div>
    </div>`;
  }
  else if(adminTab === 'export'){
    content.innerHTML = `<div class="card"><h3>📦 Экспорт данных</h3>
      <p style="font-size:13px;color:#aab3c7;margin-bottom:10px">Скачать JSON со всеми данными: игроки, скрипты, заказы, транзакции, жалобы.</p>
      <button class="btn ghost" onclick="adminExport()">Скачать JSON</button>
    </div>`;
  }
}
function renderAdminUsersRows(){
  return Object.values(usersCache).map(u=>`
    <tr>
      <td>@${escapeHtml(u.login)}</td>
      <td>${escapeHtml(u.nickname||'')}</td>
      <td>${escapeHtml(u.phone||'')}</td>
      <td>${u.blocked?'<span class="tag bad">БЛОК</span>':'<span class="tag ok">АКТИВЕН</span>'} ${u.admin?'<span class="tag gold">АДМИН</span>':''} ${u.licensed?'<span class="tag ok">ЛИЦ</span>':''}</td>
      <td>
        <button class="btn small" onclick="adminLicense('${u.login}')">Лицензия</button>
        <button class="btn small ghost" onclick="adminUnlicense('${u.login}')">Снять лицензию</button>
        <button class="btn small ghost" onclick="adminBlock('${u.login}')">${u.blocked?'Разблок':'Блок'}</button>
        <button class="btn small ghost" onclick="adminChangePassword('${u.login}')">Сменить пароль</button>
        <button class="btn small ghost" onclick="adminDeleteUser('${u.login}')">Удалить</button>
      </td>
    </tr>`).join('');
}
function filterAdminUsers(q){
  q = q.trim().toLowerCase();
  const body = document.getElementById('adminUsersBody'); if(!body) return;
  const list = Object.values(usersCache).filter(u=>!q || (u.login||'').includes(q) || (u.nickname||'').toLowerCase().includes(q));
  body.innerHTML = list.map(u=>`
    <tr>
      <td>@${escapeHtml(u.login)}</td>
      <td>${escapeHtml(u.nickname||'')}</td>
      <td>${escapeHtml(u.phone||'')}</td>
      <td>${u.blocked?'<span class="tag bad">БЛОК</span>':'<span class="tag ok">АКТИВЕН</span>'}</td>
      <td>
        <button class="btn small" onclick="adminLicense('${u.login}')">Лицензия</button>
        <button class="btn small ghost" onclick="adminBlock('${u.login}')">${u.blocked?'Разблок':'Блок'}</button>
        <button class="btn small ghost" onclick="adminChangePassword('${u.login}')">Сменить пароль</button>
        <button class="btn small ghost" onclick="adminDeleteUser('${u.login}')">Удалить</button>
      </td>
    </tr>`).join('');
}
async function adminApproveTx(id, login){
  try{ await updateDoc(doc(db,'txs',id), {status:'approved'}); }catch(e){}
  try{ await updateDoc(doc(db,'users',login), {licensed:true}); }catch(e){}
  toast('Лицензия выдана @'+login);
  renderAdmin();
}
async function adminRejectTx(id){
  try{ await updateDoc(doc(db,'txs',id), {status:'rejected'}); }catch(e){}
  toast('Заявка отклонена');
  renderAdmin();
}
async function approveProduct(id){ try{ await updateDoc(doc(db,'products',id), {status:'approved'}); }catch(e){} toast('Скрипт одобрен'); renderAdmin(); }
async function rejectProduct(id){ try{ await updateDoc(doc(db,'products',id), {status:'rejected'}); }catch(e){} toast('Скрипт отклонён'); renderAdmin(); }
async function deleteProduct(id){
  if(!confirm('Удалить объявление?')) return;
  try{ await deleteDoc(doc(db,'products',id)); }catch(e){}
  toast('Объявление удалено'); renderAdmin();
}
async function adminLicense(login){ try{ await updateDoc(doc(db,'users',login), {licensed:true}); }catch(e){} toast('Лицензия выдана'); renderAdmin(); }
async function adminUnlicense(login){ try{ await updateDoc(doc(db,'users',login), {licensed:false}); }catch(e){} toast('Лицензия снята'); renderAdmin(); }
async function adminBlock(login){ if(!usersCache[login] || usersCache[login].admin) return; try{ await updateDoc(doc(db,'users',login), {blocked: !usersCache[login].blocked}); }catch(e){} renderAdmin(); }
async function adminChangePassword(login){
  const nw = prompt('Новый пароль для @'+login+':'); if(!nw) return;
  try{ await updateDoc(doc(db,'users',login), {password:nw}); }catch(e){}
  toast('Пароль изменён'); renderAdmin();
}
async function adminDeleteUser(login){
  if(!usersCache[login] || usersCache[login].admin) return;
  if(!confirm('Удалить аккаунт @'+login+'?')) return;
  try{ await deleteDoc(doc(db,'users',login)); }catch(e){}
  toast('Аккаунт удалён'); renderAdmin();
}
function adminViewUserChat(login){
  const box = document.getElementById('adminChatView'); if(!box) return;
  const key = 'support__'+login;
  const msgsRef = collection(db,'chats',key,'messages');
  const q = query(msgsRef, orderBy('time'));
  onSnapshot(q, snap=>{
    const msgs = []; snap.forEach(d=>msgs.push({id:d.id, ...d.data()}));
    box.innerHTML = `<div class="chat-view">${msgs.length ? msgs.map(m=>`<div class="m"><b>@${escapeHtml(m.from)}</b>: ${escapeHtml(m.text||'')}</div>`).join('') : '<div style="color:#8b95aa">Сообщений нет</div>'}</div>`;
  });
}
function adminExport(){
  const data = { users: usersCache, products: productsCache, orders: ordersCache, txs: txsCache, reports: reportsCache, refunds: refundsCache, modLogs: modLogsCache, exportedAt: Date.now() };
  const blob = new Blob([JSON.stringify(data, null, 2)], {type:'application/json'});
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'script-exsut-backup.json'; a.click();
  toast('Экспорт готов');
}

/* ============================================================
   ПОИСК ИГРОКОВ (исправлен)
   ============================================================ */
function renderSearch(){
  const q = (document.getElementById('globalSearch')?.value || '').trim().toLowerCase();
  searchResults = q ? Object.keys(usersCache).filter(l=>{
    if(l === currentUser.login) return false;
    const u = usersCache[l];
    return l.includes(q) || (u.nickname||'').toLowerCase().includes(q);
  }) : [];
  renderChatList();
}
function renderChatList(){
  const list = document.getElementById('chatList'); if(!list || !currentUser) return;
  let html = '';
  html += `<div class="chat-item ${activeChat==='support'?'active':''}" onclick="openChat('support')"><div class="avatar">🛡</div><div class="chat-meta"><div class="chat-name">Поддержка <span class="verified">✔</span></div><div class="chat-prev">Официальный чат</div></div></div>`;
  if(searchResults.length){
    html += `<div style="padding:8px 14px;font-size:11px;color:#fb7185;letter-spacing:1px">НАЙДЕНЫ ИГРОКИ</div>`;
    searchResults.forEach(l=>{
      const u = usersCache[l] || {};
      html += `<div class="chat-item" onclick="openChat('${l}')">
        <div class="avatar">${u.avatar?`<img src="${u.avatar}">`:(u.nickname||l)[0].toUpperCase()}</div>
        <div class="chat-meta"><div class="chat-name">${escapeHtml(u.nickname||l)} ${u.verified?'<span class="verified">✔</span>':''}</div><div class="chat-prev">@${l}</div></div>
        <button class="btn small" onclick="event.stopPropagation();addFriend('${l}')">+</button>
      </div>`;
    });
  }
  const all = new Set([...(currentUser.friends||[]), ...searchResults]);
  all.forEach(other=>{
    if(!other || other===currentUser.login) return;
    if(searchResults.length && !searchResults.includes(other)) return;
    const u = usersCache[other] || {};
    html += `<div class="chat-item ${activeChat===other?'active':''}" onclick="openChat('${other}')">
      <div class="avatar">${u.avatar?`<img src="${u.avatar}">`:(u.nickname||other)[0].toUpperCase()}</div>
      <div class="chat-meta"><div class="chat-name">${escapeHtml(u.nickname||other)} ${u.verified?'<span class="verified">✔</span>':''}</div><div class="chat-prev">@${other}</div></div>
    </div>`;
  });
  list.innerHTML = html;
}
async function addFriend(login){
  if(!currentUser.friends) currentUser.friends = [];
  if(!currentUser.friends.includes(login)){
    currentUser.friends.push(login);
    try{ await updateDoc(doc(db,'users',currentUser.login), {friends: currentUser.friends}); }catch(e){}
    toast('Добавлено в друзья');
  }
  openChat(login);
}

/* ============================================================
   ЗАКРЫТИЕ МОДАЛОК + ЭКСПОРТ
   ============================================================ */
document.querySelectorAll('.modal').forEach(m=>{
  m.addEventListener('click', e=>{ if(e.target===m) m.classList.remove('active'); });
});

Object.assign(window, {
  toggleAuth, unlockAnon, applyAnon, doRegister, doLogin, logout, switchView,
  renderMarket, renderMarketGrid, openProduct, openReviewForm, submitReview,
  renderPublish, submitProduct, renderPayPage, goToPayForm, createOrderAndPay, cancelOrder,
  openPayForProduct, renderPurchases, openOrderChat, renderChats, renderChatsList, openChat,
  sendMsg, editMsg, delMsg, reportMsg, reportChat, blockUser, attachPhoto, showImg,
  closeModal, toggleVoice, startCall, toggleMute, endCall, downloadRecording,
  renderProfile, uploadAvatar, uploadBg, saveProfile, renderSettings, saveSettings,
  renderAdmin, approveProduct, rejectProduct, deleteProduct, adminLicense, adminUnlicense,
  adminBlock, adminChangePassword, adminDeleteUser, adminViewUserChat, adminExport,
  adminApproveTx, adminRejectTx, sellerMarkDone, buyerConfirmReceive, reportDeal,
  adminOpenDealChat, adminRefundDeal, adminConfirmDeal, adminCancelDeal, requestRefund,
  adminApproveRefund, adminRejectRefund, renderSearch, renderChatList, addFriend
});
