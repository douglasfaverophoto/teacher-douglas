// Class pages: show each student's own progress (from this browser's storage).
// Simple pages (Italian, French) use .card[data-progress]. Restaurant English uses numbered units (details.unit) of .lesson rows
// with one Start / Continue button (#go): the lesson they had open last, or else the next one not finished.
(function(){
  const get=k=>{try{return localStorage.getItem(k)}catch(e){return null}}, put=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
  const val=k=>{const r=get(k);try{return JSON.parse(r)}catch(e){return r}};
  const count=el=>{const v=val(el.dataset.progress);return Array.isArray(v)?Math.min(v.length,+el.dataset.total):0};
  document.querySelectorAll(".card[data-progress]").forEach(card=>{
    const n=count(card), total=+card.dataset.total, tag=card.querySelector(".tag");
    if(!tag||!n) return;
    tag.textContent=n>=total?"Done ✓":`${n} / ${total}`;
    tag.classList.add(n>=total?"done":"going");
  });

  const goBtn=document.getElementById("go"); if(!goBtn) return;
  const LAST="teacherDouglas.last", NAME="teacherDouglas.name";
  const units=[...document.querySelectorAll("details.unit")], lessons=[...document.querySelectorAll(".lesson")];
  const path=lessons.filter(l=>!l.closest("#stories"));
  const n=count, full=l=>n(l)>=+(l.dataset.enough||l.dataset.total), href=l=>l.getAttribute("href");
  lessons.forEach(l=>l.addEventListener("click",()=>put(LAST,JSON.stringify(href(l)))));

  function next(){
    const last=lessons.find(l=>href(l)===val(LAST));
    if(last&&!full(last)) return last;
    if(last&&path.includes(last)){const after=path.slice(path.indexOf(last)+1).find(l=>!full(l)); if(after) return after}
    return path.find(l=>n(l)&&!full(l))||path.find(l=>!full(l))||lessons.find(l=>!full(l))||null;
  }
  let current=null;
  function paint(){
    current=next();
    lessons.forEach(l=>{const k=n(l), ok=full(l), dot=l.querySelector(".dot");
      if(!dot.dataset.n) dot.dataset.n=dot.textContent;
      dot.textContent=ok?"✓":dot.dataset.n; l.classList.toggle("ok",ok); l.classList.toggle("now",l===current);
      l.querySelector(".st").textContent=ok?(k<+l.dataset.total?`${k} / ${l.dataset.total}`:"Done"):k?`${k} / ${l.dataset.total}`:"";});
    units.forEach(u=>{const ls=[...u.querySelectorAll(".lesson")], d=ls.filter(full).length, c=u.querySelector(".count");
      if(!c.dataset.w) c.dataset.w=c.textContent;
      c.textContent=d===ls.length?"Done ✓":d||ls.some(n)?`${d} of ${ls.length}`:c.dataset.w; u.classList.toggle("ok",d===ls.length);});
    const started=lessons.some(n)||!!val(LAST);
    if(current){
      goBtn.href=href(current);
      document.getElementById("go-k").textContent=!started?"Start here / Empieza aquí":n(current)?"Continue / Seguir":"Next lesson / Siguiente lección";
      document.getElementById("go-t").textContent=current.querySelector("b").textContent;
    }else{
      goBtn.href=href(lessons[0]);
      document.getElementById("go-k").textContent="All done! / ¡Terminaste todo!"; document.getElementById("go-t").textContent="Practice again: "+lessons[0].querySelector("b").textContent;
    }
    who();
  }
  // Only one unit open: the one in the address (#mezcal), or the one the student is working on.
  function openUnit(){
    const h=units.find(u=>"#"+u.id===location.hash), u=h||(current||lessons[0]).closest("details");
    units.forEach(x=>x.open=x===u);
    if(h) h.scrollIntoView({block:"start"});
  }
  // The name is asked once here and shared with every lesson and story, so nobody types it again.
  const esc=t=>String(t).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const keyOf=l=>l.dataset.progress.replace(/\.v1$/,".name");
  function myName(){for(const k of [NAME,...lessons.map(keyOf)]){const v=val(k); if(typeof v==="string"&&v.trim()) return v.trim()} return ""}
  // Table Seven keeps its name as plain text; everything else as JSON.
  function saveName(v,all){put(NAME,JSON.stringify(v)); lessons.forEach(l=>{const k=keyOf(l); if(all||!val(k)) put(k,k==="tableSeven.name"?v:JSON.stringify(v))})}
  function who(edit){
    let box=document.getElementById("who"); if(!box){box=document.createElement("div");box.id="who";document.getElementById("resume").prepend(box)}
    const nm=myName();
    if(nm&&!edit){
      saveName(nm);
      box.innerHTML=`<p class="hi">Hello, <b>${esc(nm)}</b> <button type="button">Cambiar nombre</button></p>`;
      box.querySelector("button").onclick=()=>who(true); return;
    }
    box.innerHTML=`<form><label for="nm">What is your name? <span>¿Cómo te llamas?</span></label><div><input id="nm" autocomplete="name" maxlength="40" required placeholder="Name / Nombre" value="${esc(nm)}"><button type="submit">OK</button></div><small>Teacher Douglas ve tu nombre y tu progreso.</small></form>`;
    box.querySelector("form").onsubmit=ev=>{ev.preventDefault();const v=box.querySelector("input").value.trim(); if(v){saveName(v,true);who()}};
    if(edit) box.querySelector("input").focus();
  }
  paint(); openUnit();
  window.addEventListener("hashchange",openUnit);
  window.addEventListener("pageshow",ev=>{if(ev.persisted){paint();if(!location.hash)openUnit()}}); // coming back with the Back button
})();
