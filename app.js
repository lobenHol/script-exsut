/* ============================================================
   КОНФИГ FIREBASE (исправленный apiKey)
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
const LICENSE_PRICE = 150;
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
let callState = { active:false, type:null, stream:null };
let searchResults = [];
let scriptsCache = [];
let txsCache = [];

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

/* СОЗДАНИЕ АДМИНА В AUTH + FIRESTORE */
async function ensureAdminExists(){
  const email = ADMIN_LOGIN + '@exsut.local';
  try{
    await signInWithEmailAndPassword(auth, email, ADMIN_PASS);
    await signOut(auth);
  }catch(e){
    try{
      await createUserWithEmailAndPassword(auth, email, ADMIN_PASS);
      await signOut(auth);
    }catch(err){ /* уже существует — ок */ }
  }
  const adminRef = doc(db,'users',ADMIN_LOGIN);
  const snap = await getDoc(adminRef);
  if(!snap.exists()){
    try{
      await setDoc(adminRef, {
        login: ADMIN_LOGIN, nickname:'miki',
        phone:'+1 000 111', numbers:['+1 000 111','+888 0800 1488'],
        avatar:'', bg:'', bio:'Корпорация Exsut', stories:[], friends:[],
        verified:true, licensed:true, blocked:false,
        canCall:true, canWrite:true, admin:true,
        inbox:[], createdAt: Date.now()
      });
    }catch(err){}
  }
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
    const email = login + '@exsut.local';
    await createUserWithEmailAndPassword(auth, email, p1);
    await setDoc(doc(db,'users',login), {
      login, nickname:login, phone,
      avatar:'', bg:'', bio:'', stories:[], friends:[],
      verified:false, licensed:false, blocked:false,
      canCall:true, canWrite:true, admin:false,
      numbers:[], inbox:[],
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

/* ВХОД С FALLBACK ДЛЯ АДМИНА */
async function doLogin(){
  const login = document.getElementById('loginLogin').value.trim().toLowerCase();
  const pass = document.getElementById('loginPass').value;
  if(!login || !pass){ toast('Введите логин и пароль'); return; }

  try{
    await signInWithEmailAndPassword(auth, login + '@exsut.local', pass);
    return;
  }catch(e){
    // Fallback для админа
    if(login === ADMIN_LOGIN && pass === ADMIN_PASS){
      try{
        await createUserWithEmailAndPassword(auth, login + '@exsut.local', pass);
        await signOut(auth);
        await signInWithEmailAndPassword(auth, login + '@exsut.local', pass);
        return;
      }catch(err){}

      // Локальный вход без Auth
      try{
        const adminRef = doc(db,'users',ADMIN_LOGIN);
        let snap = await getDoc(adminRef);
        if(!snap.exists()){
          await setDoc(adminRef, {
            login: ADMIN_LOGIN, nickname:'miki',
            phone:'+1 000 111', numbers:['+1 000 111','+888 0800 1488'],
            avatar:'', bg:'', bio:'Корпорация Exsut', stories:[], friends:[],
            verified:true, licensed:true, blocked:false,
            canCall:true, canWrite:true, admin:true,
            inbox:[], createdAt: Date.now()
          });
          snap = await getDoc(adminRef);
        }
        currentUser = {login: ADMIN_LOGIN, ...snap.data()};
        document.getElementById('auth').classList.remove('active');
        enterApp();
        subscribeUsers();
        subscribeScripts();
        subscribeTxs();
        toast('Вход выполнен как администратор');
        return;
      }catch(err){
        toast('Нет доступа к базе: ' + err.message);
        return;
      }
    }
    toast('Неверный логин или пароль');
  }
}
function logout(){ signOut(auth); }

/* АВТОРИЗАЦИЯ — СОСТОЯНИЕ */
onAuthStateChanged(auth, async (fbUser)=>{
  if(fbUser){
    const login = fbUser.email.split('@')[0];
    try{
      const snap = await getDoc(doc(db,'users',login));
      if(!snap.exists()){ toast('Профиль не найден'); signOut(auth); return; }
      const data = snap.data();
      if(data.blocked){ toast('Аккаунт заблокирован'); signOut(auth); return; }
      currentUser = {login, ...data};
      document.getElementById('auth').classList.remove('active');
      enterApp();
      subscribeUsers();
      subscribeScripts();
      subscribeTxs();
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
  }, err=>{ console.warn('txs:', err.message); });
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
        <div class="avatar">${u.avatar?`<img src="${u.avatar}">`:(u.nickname||l)[0].toUpperCase()}</div>
        <div class="chat-meta">
          <div class="chat-name">${escapeHtml(u.nickname||l)} ${u.verified?'<span class="verified">✔</span>':''}</div>
          <div class="chat-prev">@${l}</div>
        </div>
        <button class="btn small" onclick="event.stopPropagation();addFriend('${l}')">+</button>
      </div>`;
    });
  }

  (currentUser.friends||[]).forEach(other=>{
    const u = usersCache[other]; if(!u) return;
    html += `<div class="chat-item ${activeChat===other?'active':''}" onclick="openChat('${other}')">
      <div class="avatar">${u.avatar?`<img src="${u.avatar}">`:(u.nickname||other)[0].toUpperCase()}</div>
      <div class="chat-meta">
        <div class="chat-name">${escapeHtml(u.nickname||other)} ${u.verified?'<span class="verified">✔</span>':''}</div>
        <div class="chat-prev">@${other}</div>
      </div>
    </div>`;
  });
  list.innerHTML = html;
}
async function addFriend(login){
  if(!currentUser.friends.includes(login)){
    currentUser.friends.push(login);
    try{
      await updateDoc(doc(db,'users',currentUser.login), {friends: currentUser.friends});
    }catch(e){}
    toast('Добавлено в друзья');
  }
  openChat(login);
}
function openChat(other){
  activeChat = other;
  if(unsubMessages){ unsubMessages(); unsubMessages = null; }
  renderChatList();
  document.getElementById('topbar').style.display='flex';

  let title, sub;
  if(other==='support'){ title = 'Поддержка'; sub = 'Администрация Script|Exsut'; }
  else {
    const u = usersCache[other];
    if(!u){ toast('Игрок не найден'); return; }
    title = (u.nickname||other) + (u.verified?' ✔':'');
    sub = '@'+other;
  }
  document.getElementById('topWho').innerHTML = `${escapeHtml(title)} <span style="color:#8a7d80;font-size:12px">${escapeHtml(sub)}</span>`;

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
    </div>` : '';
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

/* ЗВОНКИ */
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
  callState = {active:false,type:null,stream:null};
  document.getElementById('callModal').classList.remove('active');
}

/* ПРОФИЛЬ */
function renderProfile(){
  const u = currentUser;
  const area = document.getElementById('mainArea');
  const numbers = u.numbers && u.numbers.length
    ? u.numbers.map(n=>`<div style="color:#e8c65a">${escapeHtml(n)}</div>`).join('')
    : `<div style="color:#8a7d80">${escapeHtml(u.phone||'')}</div>`;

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
  r.onload = async ()=>{
    currentUser.avatar = r.result;
    try{ await updateDoc(doc(db,'users',currentUser.login), {avatar:r.result}); }catch(e){}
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
  if(nick) currentUser.nickname = nick;
  currentUser.bio = bio;
  try{ await updateDoc(doc(db,'users',currentUser.login), {nickname:currentUser.nickname, bio}); }catch(e){}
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
  r.onload = async ()=>{
    try{
      await addDoc(collection(db,'txs'), {
        login: currentUser.login, amount: LICENSE_PRICE,
        txNumber: num, photo: r.result,
        status:'pending', time: Date.now()
      });
      document.getElementById('txStatus').innerHTML = `<div style="color:#e8c65a;font-size:13px">Обновляем данные, ждём ответа администратора о одобрении лицензии…</div>`;
      toast('Транзакция отправлена');
    }catch(e){ toast('Ошибка: '+e.message); }
  };
  r.readAsDataURL(ph);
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
  try{ await updateDoc(doc(db,'users',currentUser.login), {canCall:currentUser.canCall, canWrite:currentUser.canWrite}); }catch(e){}
  toast('Настройки сохранены');
}

/* АДМИН */
function renderAdmin(){
  if(!currentUser.admin){ toast('Доступ только для администратора'); return; }
  const area = document.getElementById('mainArea');
  const pendingScripts = scriptsCache.filter(s=>!s.approved);
  const approvedScripts = scriptsCache.filter(s=>s.approved);
  const pendingTx = txsCache.filter(t=>t.status==='pending');
  const allUsers = Object.values(usersCache);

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
          <h4>@${escapeHtml(t.login)} — ${t.amount} ₽</h4>
          <div class="desc">Транзакция №${escapeHtml(t.txNumber)}</div>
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

/* ЭКСПОРТ ФУНКЦИЙ В WINDOW (для onclick в HTML) */
Object.assign(window, {
  toggleAuth, unlockAnon, applyAnon, doRegister, doLogin, logout,
  renderSearch, addFriend, openChat, sendMsg, editMsg, delMsg,
  attachPhoto, showImg, closeModal, toggleVoice, startCall, toggleMute, endCall,
  uploadAvatar, uploadBg, removeAvatar, removeBg, saveProfile, renderStories,
  addStory, removeStory, publishScript, copyScript, useScript, deleteOwnScript,
  renderBuyPanel, submitTx, saveSettings,
  adminLicense, adminUnlicense, adminVerify, adminBlock, adminDelete,
  approveScript, rejectScript, adminDeleteScript, approveTx, rejectTx,
  adminBroadcast, adminFind, adminExport, switchView
});

/* Автосоздание админа при загрузке */
ensureAdminExists();
