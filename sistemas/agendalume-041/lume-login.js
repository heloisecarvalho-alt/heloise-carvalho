import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import { getAuth, setPersistence, inMemoryPersistence, onAuthStateChanged, signInWithEmailAndPassword, signOut, sendPasswordResetEmail } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import { initializeFirestore, memoryLocalCache, doc, getDocFromServer, runTransaction, onSnapshot } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";
const config = {
  apiKey: "AIzaSyDXoTP9lCVxLxP2io8l58zug7l1Hu-nlg0",
  authDomain: "agenda-lume---clientes.firebaseapp.com",
  projectId: "agenda-lume---clientes",
  storageBucket: "agenda-lume---clientes.firebasestorage.app",
  messagingSenderId: "78299597674",
  appId: "1:78299597674:web:995aabd64c2a4917b5b313"
};
const tenant = "041";
const firebase = initializeApp(config);
const auth = getAuth(firebase); auth.languageCode = "pt-BR";
const db = initializeFirestore(firebase, {localCache: memoryLocalCache()});
let ready = false, raw = null, revision = 0, owner = null, unsub = null, launched = false, generation = 0;
const app = document.getElementById("app");
const status = document.createElement("div");
status.setAttribute("role","status");
status.id="lume-status";
status.style.cssText="position:fixed;z-index:2147483647;bottom:1rem;left:50%;transform:translateX(-50%);background:#3f2433;color:white;border-radius:10px;padding:.75rem 1rem;box-shadow:0 4px 20px #0003";
status.hidden=true; document.body.appendChild(status);
function notify(text) { status.textContent=text; status.hidden=!text; }
function element(tag,text,props={}) { const e=document.createElement(tag); if(text)e.textContent=text; Object.assign(e,props); return e; }
function clear() {
  ready=false; raw=null; revision=0; owner=null; generation++;
  if(unsub){unsub();unsub=null}
  document.querySelectorAll("dialog").forEach(x=>x.remove());
  document.body.inert=false; app.inert=false; app.replaceChildren(); notify("");
  if(window.ZB) delete window.ZB;
}
async function endSession(message) {
  clear(); if(message) app.replaceChildren(element("p",message));
  try { await signOut(auth); } finally { location.reload(); }
}
function screen(message="") {
  app.replaceChildren();
  const card=element("section","",{className:"lume-login"});
  const title=element("h1","Agenda Lume");
  const sub=element("p","Sua agenda, em qualquer dispositivo.");
  const form=element("form");
  const email=element("input","",{type:"email",name:"email",placeholder:"Seu e-mail",required:true,autocomplete:"username"});
  email.setAttribute("aria-label","E-mail");
  const password=element("input","",{type:"password",name:"password",placeholder:"Sua senha",required:true,autocomplete:"current-password"});
  password.setAttribute("aria-label","Senha");
  const enter=element("button","Entrar",{type:"submit",className:"btn primario"});
  const reset=element("button","Esqueci minha senha",{type:"button",className:"btn"});
  const msg=element("p",message,{className:"lume-mensagem"}); msg.setAttribute("role","status");
  form.append(email,password,enter,reset,msg);
  card.append(title,sub,form,element("small","Acesso exclusivo para clientes autorizados."));
  app.append(card);
  form.addEventListener("submit",async ev=>{
    ev.preventDefault(); enter.disabled=true; msg.textContent="Conferindo seu acesso…";
    try { await signInWithEmailAndPassword(auth,email.value.trim(),password.value); password.value=""; }
    catch(e) {msg.textContent="Não foi possível entrar. Confira o e-mail e a senha.";}
    finally{enter.disabled=false}
  });
  reset.addEventListener("click",async ()=>{
    if(!email.value||!email.checkValidity()) {msg.textContent="Digite seu e-mail para recuperar a senha.";return}
    try {await sendPasswordResetEmail(auth,email.value.trim())} catch(e){}
    msg.textContent="Se seu e-mail estiver cadastrado, você receberá as orientações de recuperação.";
  });
}
function authorized(snap) {
  return snap.exists() && snap.data().active===true && snap.data().tenant===tenant;
}
function decode(snap) {
  if(!snap.exists()) return {raw:null,revision:0};
  const x=snap.data();
  if(typeof x.raw!=="string"||!Number.isSafeInteger(x.revision)||x.revision<1)throw Error("INVALIDO");
  const a=JSON.parse(x.raw);
  if(!a || a.v!==1 || !a.dados || !a.seq || !a.marca || !a.prefs || !Array.isArray(a.hist))throw Error("INVALIDO");
  return x;
}
window.LUME_CLOUD = {
  get ready(){return ready},
  get raw(){return raw},
  busy(value){ document.body.inert=value; notify(value?"Salvando na nuvem…":""); },
  async logout(){ await endSession(""); },
  async save(text){
    if(!ready||!owner||!auth.currentUser||auth.currentUser.uid!==owner||!navigator.onLine)throw Error("ACESSO");
    if(text.length>200000||new TextEncoder().encode(text).length>500000)throw Error("LIMITE");
    const current=revision, uid=owner, epoch=generation;
    const ref=doc(db,"instances",tenant,"data","state");
    const member=doc(db,"memberships",uid);
    await runTransaction(db,async tx=>{
      const m=await tx.get(member);
      if(!authorized(m)||!ready||generation!==epoch)throw Error("ACESSO");
      const actual=decode(await tx.get(ref));
      if(actual.revision!==current)throw Error("CONFLITO");
      tx.set(ref,{raw:text,revision:current+1});
    },{maxAttempts:1});
    if(!ready||generation!==epoch)throw Error("ACESSO");
    raw=text; revision=current+1;
  }
};
await setPersistence(auth,inMemoryPersistence);
onAuthStateChanged(auth,async user=>{
  if(!user){ if(launched){clear(); location.reload();return;} clear();screen();return; }
  const token=++generation;
  try {
    const member=doc(db,"memberships",user.uid);
    const membership=await getDocFromServer(member);
    if(!authorized(membership)) {
      await signOut(auth);
      if(!launched)screen("Esta conta não possui acesso à agenda 041. Fale com o suporte.");
      return;
    }
    const saved=decode(await getDocFromServer(doc(db,"instances",tenant,"data","state")));
    if(generation!==token||auth.currentUser?.uid!==user.uid)return;
    raw=saved.raw; revision=saved.revision; owner=user.uid; ready=true;
    unsub=onSnapshot(member,{includeMetadataChanges:true},s=>{
      if(!s.metadata.fromCache&&!authorized(s))endSession("Acesso suspenso.");
    },()=>endSession("Não foi possível confirmar seu acesso."));
    if(launched){location.reload();return}
    launched=true;
    await import("./app.js?v=2");
    if(!ready||generation!==token)throw Error("ACESSO");
    if(!window.ZB)throw Error("INICIO");
  } catch(err) {
    clear();
    try {await signOut(auth)}catch(e){}
    if(launched){location.reload();return}
    screen("Não foi possível carregar a agenda. Confira a conexão ou fale com o suporte.");
  }
});