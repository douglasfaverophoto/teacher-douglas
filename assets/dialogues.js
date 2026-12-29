// Dialogues — put the lines of a restaurant dialogue in the right order.
// A page sets window.DIALOGUES, then loads Sortable (cdnjs), player.js and this file.
// DIALOGUES = {id, short, lang, kicker, title, sub, back:{href,label}, voices:[…], ui:{…},
//   roles:{w:{name, es}, g:{name, es}}, items:[{t, scene, lines:[[role, text, translation?]]}]}
// Optional: vocab:[{h, words:[[english, spanish, example?]]}] shows tap-to-hear word lists above the list,
//   and an item {t, quiz:[[question, help, [options…], rightIndex]], img?} is a multiple-choice check (img = HTML/SVG shown above).
// grammar:[{h, words:[[english, spanish, note?]]}] shows grammar patterns the same way, under its own heading.
// notes:[{h, html}] shows short explanations (in Spanish) above the grammar. A word list with tight:true uses narrow columns.
// A quiz question can also be an object: {q, h, opts, r, say?} or, for a typed answer, {q, h, type:[answer, other accepted answers…], say?}.
//   say = text the student hears but doesn't see (Listen / Slow buttons). The item can set its own label, tip and doneMsg.
// The lesson page shows the steps in groups (Learn, Dialogues, Practice). Explanations + grammar open at #learn, word lists at #words,
//   items at #1, #2… Study steps already opened are kept in <id>.seen; they don't count as progress or go to the Sheet.
// An item {t, card:{fields:[{k,q,ph,h?,s,no?}], …}} is a card about the student: s is the sentence (… = the answer), no = the sentence for "no".
//   What they write stays in this browser (<id>.card) and never goes to the Sheet.
// An item can set its own roles:{w:{…}, g:{…}} (e.g. Captain and New waiter); the colours stay waiter = w, guest = g.
(function(){
const D=window.DIALOGUES, IT=D.items;
const UI=Object.assign({
  howto:"<b>Cómo funciona:</b> Las líneas están en desorden. Arrastra una línea a su lugar, o toca dos líneas para cambiarlas de lugar. Luego toca <b>Revisar</b>.",
  name:"What is your name? ¿Cómo te llamas?", namePh:"Name / Nombre", nameNote:"Teacher Douglas ve tu nombre y tu progreso.",
  hello:"Hello", change:"Cambiar nombre", all:"← This lesson / Esta lección", dialog:"Dialogue",
  open:"Start", done:"Done ✓", lines:n=>`${n} lines · ${n} líneas`, qs:n=>`${n} questions · ${n} preguntas`,
  vocab:"Vocabulary · Vocabulario", grammar:"Grammar · Gramática", vocabTip:"Tap a word to hear it. / Toca una palabra para escucharla.", quiz:"Check", notes:"In Spanish · Explicación en español",
  hear:"▶ Listen / Escuchar", slow:"Slow / Lento", typePh:"Your answer / Tu respuesta", typeOk:"OK", showAns:"Show the answer / Ver la respuesta", noVoice:"Your browser has no voice. Read this: / Tu navegador no tiene voz. Lee esto:",
  quizTip:"Choose the right answer. / Escoge la respuesta correcta.", quizLeft:n=>`${n} to go · faltan ${n}`, quizRight:"All right! / ¡Todo bien!", quizMsg:"You know the words for this lesson. / Ya sabes las palabras de esta lección.",
  order:"Put the dialogue in order. / Pon el diálogo en orden.", orderTip:"Drag a line, or tap two lines to swap them. / Arrastra una línea, o toca dos para cambiarlas.",
  check:"Check / Revisar", again:n=>`${n} line${n===1?" is":"s are"} in the right place. Move the others. / ${n} en su lugar. Mueve las otras.`,
  right:"Perfect! / ¡Perfecto!", rightMsg:"Now listen and read it out loud with a partner. / Ahora escucha y léelo en voz alta con un compañero.",
  listen:"▶ Listen / Escuchar", pause:"❚❚ Pause / Pausa", resume:"▶ Continue / Seguir", restart:"⟲ From the start / Desde el inicio", speed:"Speed / Velocidad",
  showEs:"Ver en español", hideEs:"Ocultar español", next:"Next / Siguiente →", back:"This lesson / Esta lección", shuffle:"Mix again / Mezclar otra vez",
  reset:"Empezar de nuevo", sure:"¿Seguro? Toca otra vez",
  prev:"← Previous / Anterior", nextNav:"Next / Siguiente →", allShort:"Lesson / Lección",
  start:"Start / Empezar", cont:"Continue / Seguir", nextLesson:"Next lesson / Siguiente lección", allLessons:"All lessons / Todas las lecciones",
  lessonDone:"Lesson finished! / ¡Lección terminada!", steps:(a,b)=>`${a} of ${b} done · ${a} de ${b}`, how:"How does it work? / ¿Cómo funciona?",
  learnH:"Learn · Aprende", dialH:"Dialogues · Diálogos", pracH:"Practice · Practica",
  learnT:"Explanation", learnS:"Explicación en español y gramática", gramS:"Las frases que necesitas", wordsT:"Words", wordsS:n=>`${n} palabras y frases para escuchar`,
  cardS:"Tu propia presentación", look:"Open", seen:"Seen ✓"
}, D.ui||{});

const KEY=D.id+".v1", NKEY=D.id+".name";
const get=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch(e){return d}};
const put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
let done=get(KEY,[]); if(!Array.isArray(done)) done=[];
const SKEY=D.id+".seen"; let seen=get(SKEY,[]); if(!Array.isArray(seen)) seen=[];
put("teacherDouglas.last",location.pathname); // the class page offers "Continue" from here
// Every step of the lesson in order: the study screens, then the dialogues and exercises.
const SEQ=[...(D.notes||D.grammar?["learn"]:[]),...(D.vocab?["words"]:[]),...IT.map((_,i)=>i)];
const stepT=x=>x==="learn"?UI.learnT:x==="words"?UI.wordsT:IT[x].t;
const hashOf=x=>"#"+(typeof x==="number"?x+1:x);
// The next lesson opens on its own first page, so students see its words before its dialogues.
const NEXT=D.nextPage?{href:D.nextPage.href.replace(/#\d+$/,""),t:D.nextPage.t}:null;
const HUB=D.back.label.split(" · ").pop();
// Use the name the student already typed in another activity on this site, if there is one.
function otherName(){
  try{for(let k=0;k<localStorage.length;k++){const key=localStorage.key(k);
    if(key===NKEY||!/\.name$/.test(key)) continue;
    const raw=localStorage.getItem(key); let v=raw; try{v=JSON.parse(raw)}catch(e){}
    if(typeof v==="string"&&v.trim()) return v.trim()}}catch(e){}
  return "";
}
const getName=()=>get(NKEY,"")||"", setName=n=>put(NKEY,n);
if(!getName()){const o=otherName(); if(o) setName(o);}
const REPORT_URL="https://script.google.com/macros/s/AKfycby54Hv7HCzhWeUiL0yhU11jlFpb28bkARw6l4-va9QJ_IUizPSmzuDrFBncyb8FsY9Qcg/exec";
function report(i,event){
  try{fetch(REPORT_URL,{method:"POST",mode:"no-cors",headers:{"Content-Type":"text/plain;charset=utf-8"},
    body:JSON.stringify({name:getName()||"(sin nombre)",episode:i+1,title:D.short+" · "+IT[i].t,event,story:D.short})}).catch(()=>{})}catch(e){}
}
function restore(){
  const n=getName(); if(!n) return;
  try{fetch(REPORT_URL+"?story="+encodeURIComponent(D.short)+"&name="+encodeURIComponent(n)).then(r=>r.json()).then(d=>{
    if(!d||getName()!==n) return; let ch=false;
    (d.done||[]).forEach(x=>{const i=x-1;if(i>=0&&i<IT.length&&!done.includes(i)){done.push(i);ch=true}});
    if(ch){put(KEY,done);if(onHome)home()}}).catch(()=>{})}catch(e){}
}

const app=document.getElementById("app");
const esc=t=>String(t).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const canSpeak="speechSynthesis" in window;
let voice=null;
function pickVoice(){try{const base=D.lang.slice(0,2);const vs=speechSynthesis.getVoices().filter(v=>v.lang.replace("_","-").startsWith(base));
  const male=v=>(D.voices||[]).some(n=>v.name.toLowerCase().includes(n));
  voice=vs.find(v=>v.lang.replace("_","-")===D.lang&&male(v))||vs.find(male)||vs.find(v=>v.lang.replace("_","-")===D.lang)||vs[0]||null}catch(e){}}
if(canSpeak){pickVoice();try{speechSynthesis.onvoiceschanged=pickVoice}catch(e){}}

let onHome=false;
// Each screen has its own address, so the phone's Back button goes back one screen.
function go(h){if((location.hash||"")!==h) history.pushState(null,"",h||location.pathname+location.search); route()}
function route(){
  try{speechSynthesis.cancel()}catch(e){}
  const h=location.hash.slice(1), n=/^\d+$/.test(h)?+h-1:-1;
  if(SEQ.includes(h)) study(h); else if(n>=0&&n<IT.length) show(n); else home();
}
window.addEventListener("popstate",route);
const goHome=()=>go("");
// Top line of every screen (back to the lesson, small arrows) and the previous / next bar at the end.
function around(x){
  const k=SEQ.indexOf(x), P=k>0?{t:stepT(SEQ[k-1]),h:hashOf(SEQ[k-1])}:D.prevPage, N=k+1<SEQ.length?{t:stepT(SEQ[k+1]),h:hashOf(SEQ[k+1])}:NEXT;
  const btn=(o,cls,label)=>o?`<a class="dn ${cls}" href="${o.href||o.h}">${label}<small>${o.t}</small></a>`:`<span class="dn ${cls} off"></span>`;
  const arrow=(o,sign,label)=>o?`<a class="arrow" href="${o.href||o.h}" aria-label="${label}: ${esc(o.t)}">${sign}</a>`:`<span class="arrow off"></span>`;
  return {top:`<div class="topline"><button class="back" id="back">${UI.all}</button><span class="arrows">${arrow(P,"‹",UI.prev)}<span class="pos">${k+1} / ${SEQ.length}</span>${arrow(N,"›",UI.nextNav)}</span></div>`,
    nav:`<nav class="dnav" aria-label="Lesson steps">${btn(P,"p",UI.prev)}<button class="dn all" data-home>${UI.allShort}</button>${btn(N,"n",UI.nextNav)}</nav>`};
}
function wireAround(){
  document.getElementById("back").onclick=goHome;
  app.querySelectorAll("[data-home]").forEach(b=>b.onclick=goHome);
}
// Buttons after a finished dialogue or exercise: the next step, or the next lesson at the end.
function afterBtns(i){
  const last=i+1>=IT.length, to=last?(NEXT||{href:D.back.href}):{href:hashOf(i+1)};
  return `<div class="btns"><a class="primary" id="nx" href="${to.href}">${last?(NEXT?UI.nextLesson:UI.allLessons)+" →":UI.next}</a><button class="secondary" id="bk">${UI.back}</button></div>`;
}
function home(){
  onHome=true;
  const total=IT.length, n=done.filter(i=>i<total).length, all=n>=total;
  // Where to go now: the study screens first, then the first dialogue or exercise not done yet.
  const now=all?null:!n?SEQ.find(x=>typeof x==="number"||!seen.includes(x)):IT.findIndex((_,i)=>!done.includes(i));
  const main=all?`<a class="primary go" href="${NEXT?NEXT.href:D.back.href}"><span>${NEXT?UI.nextLesson:UI.allLessons}${NEXT?`<small>${NEXT.t}</small>`:""}</span><i>→</i></a>`:
    `<a class="primary go" href="${hashOf(now)}"><span>${n||seen.length?UI.cont:UI.start}<small>${stepT(now)}</small></span><i>→</i></a>`;
  const row=(x,mark,t,sub,ok,label)=>`<li><button class="ticket${x===now?" now":""}" ${typeof x==="number"?`data-i="${x}"`:""} data-h="${hashOf(x)}"${x===now?' aria-current="step"':""}>
    <span class="num${ok?" ok":""}">${ok?"✓":mark}</span><span class="t">${t}<span class="s">${sub}</span></span>
    <span class="state ${ok?"done":"open"}">${label}</span></button></li>`;
  const item=i=>row(i,i+1,IT[i].t,IT[i].quiz?UI.qs(IT[i].quiz.length):IT[i].card?UI.cardS:UI.lines(IT[i].lines.length),done.includes(i),done.includes(i)?UI.done:UI.open);
  const words=(D.vocab||[]).reduce((a,g)=>a+g.words.length,0);
  const studyRows=SEQ.filter(x=>typeof x!=="number").map(x=>row(x,x==="learn"?"i":"Aa",stepT(x),x==="learn"?(D.notes?UI.learnS:UI.gramS):UI.wordsS(words),seen.includes(x),seen.includes(x)?UI.seen:UI.look)).join("");
  const idx=IT.map((_,i)=>i), dial=idx.filter(i=>IT[i].lines).map(item).join(""), prac=idx.filter(i=>!IT[i].lines).map(item).join("");
  const group=(h,rows)=>rows?`<section class="step"><h2 class="sh">${h}</h2><ul class="tickets">${rows}</ul></section>`:"";
  app.innerHTML=`
  <header><nav class="crumbs"><a href="${D.back.href}">← ${HUB}</a></nav><span class="mono">${D.kicker.replace(/^Casa Jacaranda · (?=.* · )/,"")}</span><h1>${D.title}</h1><p class="sub">${D.sub}</p></header>
  ${getName()?"":`<form class="namecard" id="nameform"><label for="studentname"><b>${UI.name}</b></label>
   <div class="row"><input id="studentname" autocomplete="name" placeholder="${UI.namePh}" required maxlength="40"><button class="primary" type="submit">OK</button></div>
   <small>${UI.nameNote}</small></form>`}
  <div class="now-box">${all?`<p class="alldone">${UI.lessonDone}</p>`:""}${main}
   <div class="meter" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${n}" aria-label="${UI.steps(n,total)}"><i style="width:${100*n/total}%"></i></div><p class="tip">${UI.steps(n,total)}</p></div>
  ${group(UI.learnH,studyRows)}${group(UI.dialH,dial)}${group(UI.pracH,prac)}
  <details class="how"><summary>${UI.how}</summary><p>${UI.howto.replace(/^<b>Cómo funciona:<\/b>\s*/,"")}</p></details>
  ${getName()?`<p class="hello">${UI.hello}, <b>${esc(getName())}</b>! <button id="chname" class="link">${UI.change}</button></p>`:""}
  <footer><a href="${D.back.href}">${D.back.label}</a><button id="reset">${UI.reset}</button></footer>`;
  app.querySelectorAll(".ticket[data-h]").forEach(b=>b.onclick=()=>go(b.dataset.h));
  const nf=document.getElementById("nameform");
  if(nf) nf.onsubmit=ev=>{ev.preventDefault();const v=document.getElementById("studentname").value.trim();if(v){setName(v);home();restore()}};
  const cn=document.getElementById("chname"); if(cn) cn.onclick=()=>{setName("");home()};
  const r=document.getElementById("reset"); let armed=false;
  r.onclick=()=>{if(!armed){armed=true;r.textContent=UI.sure;return} done=[];seen=[];put(KEY,done);put(SKEY,seen);home()};
  window.scrollTo(0,0);
}
// Study screens: the explanation with the grammar, and the word lists.
function study(x){
  onHome=false; if(!seen.includes(x)){seen.push(x);put(SKEY,seen)}
  const A=around(x), nx=SEQ[SEQ.indexOf(x)+1];
  app.innerHTML=`${A.top}
  <article class="slip"><div class="sliphead"><span class="mono">${UI.learnH} · ${D.level}</span></div>
    <h2>${stepT(x)}</h2>${canSpeak?`<p class="tip">${UI.vocabTip}</p>`:""}
    ${x==="learn"?notesHTML()+groupHTML(D.grammar,UI.grammar,"gram"):groupHTML(D.vocab,UI.vocab,"")}
    <div class="btns"><a class="primary" href="${hashOf(nx)}">${UI.next}</a></div></article>`;
  wireAround();
  app.querySelectorAll(".word").forEach(b=>b.onclick=()=>say(b.dataset.say));
  window.scrollTo(0,0);
}

function say(t,rate){if(!canSpeak)return;try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);if(!voice)pickVoice();
  if(voice)u.voice=voice;u.lang=voice?voice.lang:D.lang;u.rate=rate||.8;speechSynthesis.speak(u)}catch(e){}}
function notesHTML(){
  if(!D.notes) return "";
  return `<section class="vocabset notes"><h3 class="vh">${UI.notes}</h3>${D.notes.map((n,i)=>`<details class="vgroup" name="notes" lang="es"${i===0?" open":""}><summary>${n.h}</summary><div class="notebody">${n.html}</div></details>`).join("")}</section>`;
}
function groupHTML(G,head,cls){
  if(!G) return "";
  return `<section class="vocabset ${cls}"><h3 class="vh">${head}</h3>
  ${G.map((g,gi)=>`<details class="vgroup" name="${cls||"words"}"${gi===0?" open":""}><summary>${g.h}</summary><ul class="words${g.tight?" tight":""}">
    ${g.words.map(([en,es,ex])=>`<li><button class="word" type="button" data-say="${esc(en+(ex?". "+ex:""))}"><b>${en}</b><span class="es">${es}</span>${ex?`<i>${ex}</i>`:""}</button></li>`).join("")}
  </ul></details>`).join("")}</section>`;
}
// Options in a new random order each time, so the right answer isn't always in the same place.
const mixOpts=n=>{const a=[...Array(n).keys()];for(let k=n-1;k>0;k--){const j=Math.floor(Math.random()*(k+1));[a[k],a[j]]=[a[j],a[k]]}return a};
const asQ=x=>Array.isArray(x)?{q:x[0],h:x[1],opts:x[2],r:x[3]}:x;
// Typed answers: ignore capitals, $, commas, hyphens, "and" and the word pesos, so "$1,150" = "1150 pesos" and "forty-five" = "Forty five".
const plain=t=>String(t).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[’‘]/g,"'").replace(/[$,.!?¿¡]/g,"").replace(/-/g," ").replace(/\b(pesos?|and)\b/g," ").replace(/\s+/g," ").trim();
function showQuiz(i){
  const d=IT[i], QS=d.quiz.map(asQ), solved=done.includes(i), got=new Set();
  const A=around(i);
  app.innerHTML=`${A.top}
  <article class="slip"><div class="sliphead"><span class="mono">${d.label||UI.quiz} · ${D.level}</span><span class="mono">${UI.qs(d.quiz.length)}</span></div>
    <h2>${d.t}</h2>${d.img?`<figure class="qimg">${d.img}</figure>`:""}<p class="order">${d.tip||UI.quizTip}</p>
    <div class="section">${QS.map(({q,h,opts,r,say:sy,type},qi)=>`<div class="q" data-q="${qi}"><p>${q}${h?`<small>${h}</small>`:""}</p>
      ${sy?(canSpeak?`<div class="hear"><button class="listen" type="button" data-rate=".8">${UI.hear}</button><button class="listen" type="button" data-rate=".5">${UI.slow}</button></div>`:`<p class="novoice">${UI.noVoice} <b>${esc(sy)}</b></p>`):""}
      ${type?`<form class="typed${solved?" right":""}"><input aria-label="${UI.typePh}" placeholder="${UI.typePh}" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="40"${/^[\d$,]+$/.test(type[0])?' inputmode="numeric"':""}${solved?` value="${esc(type[0])}" disabled`:""}><button class="secondary" type="submit"${solved?" disabled":""}>${UI.typeOk}</button></form>`:`<div class="opts">${mixOpts(opts.length).map(oi=>`<button class="opt${solved&&oi===r?" right":""}" type="button" data-o="${oi}"${solved?" disabled":""}>${opts[oi]}</button>`).join("")}</div>`}</div>`).join("")}</div>
    <p class="fb" id="fb" aria-live="polite"></p><div id="after"></div></article>${A.nav}`;
  wireAround();
  const fb=document.getElementById("fb");
  const finish=fresh=>{
    if(fresh&&!done.includes(i)){done.push(i);put(KEY,done);report(i,"Finished")}
    fb.textContent="";
    document.getElementById("after").innerHTML=`<section class="unlock" aria-live="polite"><h3>${UI.quizRight}</h3><p>${d.doneMsg||UI.quizMsg}</p>
      ${afterBtns(i)}</section>`;
    document.getElementById("bk").onclick=goHome;
    if(fresh) document.getElementById("after").scrollIntoView({behavior:"smooth",block:"nearest"});
  };
  app.querySelectorAll(".q").forEach(qd=>qd.querySelectorAll(".hear .listen").forEach(b=>b.onclick=()=>say(QS[+qd.dataset.q].say,+b.dataset.rate)));
  if(solved){finish(false);window.scrollTo(0,0);return}
  const gotOne=qi=>{got.add(qi);const left=QS.length-got.size; if(!left) finish(true); else{fb.textContent=UI.quizLeft(left);fb.className="fb ok"}};
  app.querySelectorAll(".q").forEach(qd=>{const qi=+qd.dataset.q, {r,type}=QS[qi];
    if(type){
      const f=qd.querySelector("form"), inp=f.querySelector("input"); let misses=0;
      const close=()=>{inp.value=type[0];inp.disabled=true;f.querySelector("button").disabled=true;f.classList.remove("wrong");
        const a=qd.querySelector(".showans"); if(a) a.remove(); gotOne(qi)};
      inp.oninput=()=>f.classList.remove("wrong");
      f.onsubmit=ev=>{ev.preventDefault(); if(!inp.value.trim()) return;
        if(type.some(x=>plain(x)===plain(inp.value))){f.classList.add("right");close();return}
        f.classList.add("wrong"); inp.select();
        if(++misses===2){const a=document.createElement("button");a.type="button";a.className="toggle showans";a.textContent=UI.showAns;a.onclick=close;qd.appendChild(a)}
      };
      return;
    }
    qd.querySelectorAll(".opt").forEach(b=>b.onclick=()=>{
      if(+b.dataset.o===r){qd.querySelectorAll(".opt").forEach(x=>x.disabled=true);b.classList.add("right");gotOne(qi)}
      else{b.classList.add("wrong");b.disabled=true}
    })});
  window.scrollTo(0,0);
}

// Two very common slips are fixed on the card: "waiter" → "a waiter", and "I like to cooking" → "I like cooking".
const JOBS=/^(waiter|waitress|cook|chef|bartender|dishwasher|manager|host|hostess|cashier|teacher|student|nurse|doctor|driver|taxi driver|artist|engineer|lawyer|farmer|musician|guide|tour guide|photographer)$/i;
function sentence(f,x){
  if(f.k==="job"&&JOBS.test(x)) x=(/^[aeiou]/i.test(x)?"an ":"a ")+x;
  const s=f.k==="like"&&/^[a-z]{2,}ing\b/i.test(x)&&!/^(sing|bring)\b/i.test(x)?f.s.replace("like to","like"):f.s;
  return s.replace("…",()=>x);
}
// The student's own card: a short form, then their introduction to read and hear.
function showCard(i){
  const d=IT[i], C=d.card, CKEY=D.id+".card", A=around(i); let v=get(CKEY,{})||{};
  app.innerHTML=`${A.top}<article class="slip"><div class="sliphead"><span class="mono">${d.label} · ${D.level}</span></div><h2>${d.t}</h2><div id="card"></div></article>${A.nav}`;
  wireAround();
  const box=document.getElementById("card");
  const form=()=>{
    box.innerHTML=`<form class="aboutform"><p class="order">${C.tip}</p>${C.fields.map(f=>`<label>${f.q}${f.h?`<small>${f.h}</small>`:""}<input name="${f.k}" maxlength="80" autocomplete="off" placeholder="${f.ph}" value="${esc(v[f.k]||(f.k==="name"?getName():""))}"></label>`).join("")}
      <div class="btns"><button class="primary" type="submit">${C.make}</button></div><p class="tip">${C.note}</p></form>`;
    box.firstChild.onsubmit=ev=>{ev.preventDefault();const n={};C.fields.forEach(f=>{const x=ev.target.elements[f.k].value.trim().replace(/[.!]+$/,"");if(x)n[f.k]=x});
      if(!Object.keys(n).length){ev.target.elements[0].focus();return}
      v=n;put(CKEY,v);if(!done.includes(i)){done.push(i);put(KEY,done);report(i,"Finished")}card()};
  };
  const card=()=>{
    const says=C.fields.filter(f=>v[f.k]).map(f=>f.no&&/^(no|none|zero|0)$/i.test(v[f.k])?f.no:sentence(f,v[f.k]));
    box.innerHTML=`<div class="mycard"><h3>${C.title}</h3>${says.concat(C.end).map(x=>`<p>${esc(x)}</p>`).join("")}</div>
      ${canSpeak?`<button class="listen" id="listen">${UI.listen}</button>`:""}<p>${UI.rightMsg}</p>${afterBtns(i)}<button class="toggle" type="button" id="edit">${C.edit}</button>`;
    const L=document.getElementById("listen");
    if(L&&window.StoryPlayer) StoryPlayer({mount:L,paras:[...box.querySelectorAll(".mycard p")],lang:D.lang,base:.8,getVoice:()=>{if(!voice)pickVoice();return voice},labels:UI});
    document.getElementById("bk").onclick=goHome;
    document.getElementById("edit").onclick=()=>{try{speechSynthesis.cancel()}catch(e){}form()};
    window.scrollTo(0,0);
  };
  Object.keys(v).length?card():form();
  window.scrollTo(0,0);
}

// Shuffle so that no line stays in its place when possible (and never the same order as the answer).
function mix(n){
  const a=[...Array(n).keys()];
  for(let tries=0;tries<50;tries++){
    for(let i=n-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
    if(a.every((v,i)=>v!==i)) return a;
  }
  return a.reverse();
}

function show(i){
  onHome=false;
  if(IT[i].quiz) return showQuiz(i);
  if(IT[i].card) return showCard(i);
  const d=IT[i], R=d.roles||D.roles, solved=done.includes(i);
  const bar=(k)=>{const [role,text,tr]=d.lines[k];
    return `<li class="bar ${role}" data-k="${k}"><span class="who">${R[role].name}<small>${R[role].es}</small></span>
      <span class="txt">${text}</span>${tr?`<span class="tr" hidden>${tr}</span>`:""}<span class="mark" aria-hidden="true"></span></li>`};
  const order=solved?d.lines.map((_,k)=>k):mix(d.lines.length);
  const A=around(i);
  app.innerHTML=`
  ${A.top}
  <article class="slip">
    <div class="sliphead"><span class="mono">${UI.dialog} ${i+1} · ${D.level}</span><span class="mono">${UI.lines(d.lines.length)}</span></div>
    <h2>${d.t}</h2>
    ${d.scene?`<p class="scene">${d.scene}</p>`:""}
    <p class="legend"><span class="chip w">${R.w.name} · ${R.w.es}</span><span class="chip g">${R.g.name} · ${R.g.es}</span></p>
    <p class="order" id="order">${UI.order}<small>${UI.orderTip}</small></p>
    <ol class="bars ${solved?"solved":""}" id="bars">${order.map(bar).join("")}</ol>
    <p class="fb" id="fb" aria-live="polite"></p>
    <div class="btns" id="btns">${solved?"":`<button class="primary" id="check">${UI.check}</button><button class="secondary" id="mix">${UI.shuffle}</button>`}</div>
    <div id="after"></div>
  </article>
  ${A.nav}`;
  wireAround();
  const ol=document.getElementById("bars"), fb=document.getElementById("fb");
  let sortable=null;
  if(!solved&&window.Sortable){
    sortable=Sortable.create(ol,{animation:160,delay:120,delayOnTouchOnly:true,touchStartThreshold:4,ghostClass:"ghost",chosenClass:"chosen",
      onStart:()=>{unpick();ol.querySelectorAll(".bar").forEach(b=>b.classList.remove("ok","no"));fb.textContent=""}});
  }
  // Tap to swap: tap one line, then another, and they change places (easier than dragging on a small phone).
  let picked=null;
  const unpick=()=>{if(picked){picked.classList.remove("picked");picked=null}};
  if(!solved) ol.addEventListener("click",ev=>{
    const b=ev.target.closest(".bar"); if(!b||ol.classList.contains("solved")) return;
    ol.querySelectorAll(".bar").forEach(x=>x.classList.remove("ok","no")); fb.textContent="";
    if(!picked){picked=b;b.classList.add("picked");return}
    if(picked===b){unpick();return}
    const a=picked, aNext=a.nextSibling; // swap a and b
    if(aNext===b) ol.insertBefore(b,a);
    else{ol.insertBefore(a,b); ol.insertBefore(b,aNext)}
    unpick();
  });
  const finish=(fresh)=>{
    unpick();
    if(sortable){try{sortable.destroy()}catch(e){} sortable=null}
    ol.classList.add("solved"); ol.querySelectorAll(".bar").forEach(b=>{b.classList.remove("no");b.classList.add("ok")});
    document.getElementById("order").hidden=true;
    document.getElementById("btns").innerHTML="";
    fb.textContent=""; fb.className="fb";
    if(fresh&&!done.includes(i)){done.push(i);put(KEY,done);report(i,"Finished")}
    const hasTr=d.lines.some(l=>l[2]);
    document.getElementById("after").innerHTML=`<section class="unlock" aria-live="polite"><h3>${UI.right}</h3><p>${UI.rightMsg}</p>
      ${canSpeak?`<button class="listen" id="listen">${UI.listen}</button>`:""}
      ${hasTr?`<button class="toggle" id="es">${UI.showEs}</button>`:""}
      ${afterBtns(i)}</section>`;
    const L=document.getElementById("listen");
    if(L&&window.StoryPlayer) StoryPlayer({mount:L,paras:[...ol.querySelectorAll(".txt")],lang:D.lang,base:.8,getVoice:()=>{if(!voice)pickVoice();return voice},labels:UI});
    const es=document.getElementById("es");
    if(es) es.onclick=()=>{const on=es.textContent===UI.showEs;es.textContent=on?UI.hideEs:UI.showEs;ol.querySelectorAll(".tr").forEach(t=>t.hidden=!on)};
    document.getElementById("bk").onclick=goHome;
    if(fresh) document.getElementById("after").scrollIntoView({behavior:"smooth",block:"nearest"});
  };
  if(solved){finish(false);window.scrollTo(0,0);return}
  document.getElementById("check").onclick=()=>{
    const bars=[...ol.querySelectorAll(".bar")]; let good=0;
    bars.forEach((b,pos)=>{const ok=+b.dataset.k===pos||d.lines[+b.dataset.k][1]===d.lines[pos][1];b.classList.toggle("ok",ok);b.classList.toggle("no",!ok);if(ok)good++});
    if(good===bars.length) finish(true);
    else{fb.textContent=UI.again(good);fb.className="fb no"}
  };
  document.getElementById("mix").onclick=()=>show(i);
  window.scrollTo(0,0);
}
route();
restore();
})();
