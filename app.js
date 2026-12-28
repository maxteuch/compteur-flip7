{
const $=s=>document.querySelector(s),main=$('#main'),dlg=$('#dlg');
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const clone=o=>JSON.parse(JSON.stringify(o));
const nf=(n,d=0)=>n.toLocaleString('fr-FR',{minimumFractionDigits:0,maximumFractionDigits:d});
const pc=n=>nf(n)+' %',pt=n=>nf(n)+(Math.abs(n)<2?' point':' points');
const svg=d=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const I={back:svg('M15 5l-7 7 7 7'),more:svg('M5 12h.01M12 12h.01M19 12h.01'),x:svg('M6 6l12 12M18 6L6 18')};
const TABS=[['play','Partie',svg('M4 7l9-3 5 14-9 3zM15 5h4v12')],['hist','Historique',svg('M12 7v5l4 2M3.500 12a8.500 8.500 0 1 0 3-6.500M3 4v4h4')],['stats','Stats',svg('M5 20v-8M12 20V4M19 20v-11')],['who','Joueurs',svg('M8 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM2 20q0-6 6-6t6 6M16 4.500a3.300 3.300 0 0 1 0 6.200M18 14.500q4 1 4 5.500')]];
let S={tab:'play',view:null,sel:null,metric:'winP',hi:null,d:null};
const P=()=>Store.players(),G=()=>Store.games();
const pl=id=>P()[id]||{id,name:'Joueur supprimé',av:'fantome'};
const actives=()=>Object.values(P()).filter(p=>!p.off).sort((a,b)=>a.at-b.at);
const liveG=()=>G().filter(g=>g.st==='live').sort((a,b)=>b.at-a.at)[0];
const done=()=>G().filter(g=>g.st==='done').sort((a,b)=>b.at-a.at);
const game=id=>G().find(g=>g.id===id);
const day=t=>new Date(t).toLocaleDateString('fr-FR',{weekday:'short',day:'numeric',month:'long',year:new Date(t).getFullYear()===new Date().getFullYear()?undefined:'numeric'})+', '+new Date(t).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});
const head=(t,sub='',l='',r='',more='')=>`<header><div><div class="top">${l}<div style="flex:1"><h1>${t}</h1>${sub?`<p>${sub}</p>`:''}</div>${r}</div>${more}</div></header>`;
const backB=`<button class="ico" data-a="back" aria-label="Retour">${I.back}</button>`;
const fan=()=>`<div class="fan" aria-hidden="true">${[12,3,8,5,10,1,7].map((n,i)=>`<i style="${cv(n)};transform:rotate(${(i-3)*11}deg)">${n}</i>`).join('')}</div>`;
// Couleurs relevées sur les cartes du jeu, de 0 à 12.
const COL=['#cc1650','#94786a','#c6ce1f','#cd2740','#48a5be','#36933a','#8a2371','#cc5a4b','#8dc656','#ec7a26','#d11f28','#8ba5e3','#8f7f78'];
const cv=n=>`--c:${COL[n]};--k:${[2,4,8,9,11].includes(n)?'#17181b':'#fff'}`; // chiffre foncé sur les couleurs claires
const listN=a=>a.length<2?a[0]:a.slice(0,-1).join(', ')+' et '+a.at(-1);

/* ---------- écrans ---------- */
function vNew(){
  const ps=actives();
  if(!S.sel){const last=G().sort((a,b)=>b.at-a.at)[0];S.sel=last?[...last.players]:[]}
  S.sel=S.sel.filter(i=>ps.some(p=>p.id===i));
  return head('Compteur Flip 7','','','',fan())+`<div class="wrap"><h2 style="margin-top:14px">Qui joue ?</h2><p class="note" style="margin:-6px 4px 12px">${ps.length?'Touche les joueurs dans l’ordre autour de la table.':'Ajoute tes joueurs une seule fois : ils restent enregistrés pour les prochaines parties.'}</p>
  <div class="pick">${ps.map(p=>{const i=S.sel.indexOf(p.id);return `<button data-a="sel" data-v="${p.id}" aria-pressed="${i>=0}">${avatar(p.av,60)}<span>${esc(p.name)}</span>${i>=0?`<b>${i+1}</b>`:''}</button>`}).join('')}
  <button data-a="newP"><i class="plus" style="font-style:normal">+</i><span>Ajouter</span></button></div>
  <div class="stick"><button class="big" data-a="start" ${S.sel.length<2?'disabled':''}>${S.sel.length<2?'Choisis au moins 2 joueurs':`Lancer la partie à ${S.sel.length}`}</button></div></div>`}
function vLive(g){
  const rk=ranking(g,true),by=Object.fromEntries(rk.map(x=>[x.p,x])),cur=g.cur||{},left=g.players.filter(p=>!cur[p]);
  const base=ranking(g,false),over=left.length===g.players.length&&base[0].t>=GOAL,tie=base.filter(x=>x.r===1);
  return head('Round '+(g.rounds.length+1),rk[0].t?`${esc(listN(rk.filter(x=>x.r===1).map(x=>pl(x.p).name)))} en tête, objectif 200`:'Objectif 200 points','',`<button class="ico" data-a="menu" data-v="${g.id}" aria-label="Options de la partie">${I.more}</button>`)+`<div class="wrap">
  ${over?`<div class="panel" style="margin-bottom:14px"><p style="font-weight:600">${tie.length>1?`${esc(listN(tie.map(x=>pl(x.p).name)))} à égalité à ${tie[0].t}. Jouez un round de plus pour vous départager.`:`${esc(pl(tie[0].p).name)} a atteint ${tie[0].t} points.`}</p><button class="sec" style="margin-top:10px;width:100%" data-a="end" data-v="${g.id}">${tie.length>1?'Terminer à égalité':'Terminer la partie'}</button></div>`:''}
  <div class="list">${g.players.map(p=>{const x=by[p],c=cur[p],o=pl(p);return `<button class="row ${x.t&&x.r===1?'ld':''}" data-a="entry" data-v="${p}"><span class="pos">${avatar(o.av,54)}${x.t?`<b class="${x.r===1?'one':''}">${x.r}</b>`:''}</span><span><span class="nm" style="display:block">${esc(o.name)}</span><span class="bar" style="display:block"><i style="width:${Math.min(100,x.t/GOAL*100)}%"></i></span></span><span class="tot">${x.t}<small class="${c?'ok':''}">${c?(c.f?'Flip 7 ':'')+(c.b?'sauté':'+'+c.s):'Saisir'}</small></span></button>`}).join('')}</div>
  <div class="stick">${left.length?`<button class="big ${left.length===g.players.length?'calm':''}" data-a="${left.length===g.players.length?'askZ':'zero'}" data-v="${g.id}">Finir le round : 0 pour ${left.length===1?esc(pl(left[0]).name):left.length===g.players.length?'tous':`les ${left.length} autres`}</button>`:`<button class="big" data-a="valid" data-v="${g.id}">Valider le round ${g.rounds.length+1}</button>`}</div>
  ${g.rounds.length?detail(g):''}</div>`}
const leader=g=>ranking(g,false)[0].p;
function detail(g){
  const rk=ranking(g,false),ps=rk.map(x=>x.p),st=ps.map(p=>[p,stats(p,[g])]),hi=g.players.includes(S.hi)?S.hi:leader(g);
  return `<h2>Course aux 200</h2><div class="panel"><svg id="ch" role="img" aria-label="Score cumulé de chaque joueur, round par round"></svg><p class="note">${esc(pl(hi).name)} en framboise. Touche un avatar pour suivre un autre joueur.</p></div>
  <h2>Points par round</h2><div class="panel scroll"><table class="grid"><thead><tr><th><span class="note">R.</span></th>${g.players.map(p=>`<th aria-label="${esc(pl(p).name)}">${avatar(pl(p).av,34)}</th>`).join('')}</tr></thead><tbody>${g.rounds.map((r,i)=>`<tr><th>${i+1}</th>${g.players.map(p=>`<td><button data-a="fix" data-v="${g.id}|${i}|${p}" class="${r[p]?.f?'f':r[p]?.s===0?'z':''}" aria-label="${esc(pl(p).name)}, round ${i+1} : ${r[p]?.s??0}. Corriger">${r[p]?.s??0}</button></td>`).join('')}</tr>`).join('')}<tr class="sum"><th>Tot.</th>${g.players.map(p=>`<td>${rk.find(x=>x.p===p).t}</td>`).join('')}</tr></tbody></table></div><p class="note">Touche un score pour le corriger. Fond framboise : Flip 7.</p>
  <h2>Stats de la partie</h2><div class="panel"><table class="cmp"><thead><tr><th></th><th>Points / round</th><th>Rounds à 0</th><th>Meilleur round</th><th>Flip 7</th></tr></thead><tbody>${st.map(([p,s])=>`<tr><td><div class="who">${avatar(pl(p).av,30)}<span>${esc(pl(p).name)}</span></div></td><td>${nf(s.avg,1)}</td><td>${pc(s.zeroP)}</td><td>${s.best}</td><td>${s.flip}</td></tr>`).join('')}</tbody></table></div>`}
function vGame(g){
  const rk=ranking(g,false),w=rk.filter(x=>x.r===1),n=w.map(x=>esc(pl(x.p).name));
  const t=w.length>1?`${listN(n)} à égalité`:`${n[0]} gagne`;
  return `<header><div><div class="top">${backB}<p style="flex:1;text-align:center">${day(g.at)}</p><button class="ico" data-a="menu" data-v="${g.id}" aria-label="Options de la partie">${I.more}</button></div><div class="win"><div class="duo">${w.map(x=>avatar(pl(x.p).av,w.length>2?70:104)).join('')}</div><h1>${t}</h1><p>${pt(w[0].t)} en ${g.rounds.length} round${g.rounds.length>1?'s':''}</p></div></div></header>
  <div class="wrap"><div class="list">${rk.map(x=>`<div class="row"><span class="pos">${avatar(pl(x.p).av,44)}<b class="${x.r===1?'one':''}">${x.r}</b></span><span class="nm">${esc(pl(x.p).name)}</span><span class="tot">${x.t}</span></div>`).join('')}</div>
  <button class="sec" style="width:100%;margin-bottom:10px" data-a="story" data-v="${g.id}">Revoir la story</button>
  ${liveG()?'':`<button class="big" data-a="again" data-v="${g.id}">Rejouer avec les mêmes</button>`}${detail(g)}</div>`}
function vHist(){
  const gs=done();
  return head('Historique',gs.length?`${gs.length} partie${gs.length>1?'s':''} terminée${gs.length>1?'s':''}`:'')+`<div class="wrap">${gs.length?'<div class="list">'+gs.map(g=>{const w=ranking(g,false),f=w.filter(x=>x.r===1);return `<button class="row" data-a="open" data-v="${g.id}">${avatar(pl(f[0].p).av,54)}<span><span class="nm" style="display:block">${esc(listN(f.map(x=>pl(x.p).name)))}</span><span class="dim" style="display:block;font-size:14px">${day(g.at)}</span><span class="stack" style="margin-top:6px">${w.filter(x=>x.r>1).slice(0,8).map(x=>avatar(pl(x.p).av,26)).join('')}</span></span><span class="tot">${f[0].t}<small class="ok">${g.rounds.length} round${g.rounds.length>1?'s':''}</small></span></button>`}).join('')+'</div>':empty('Aucune partie terminée','Tes parties arrivent ici dès que quelqu’un atteint 200 points.')}</div>`}
const empty=(t,s)=>`<div class="empty"><div class="stack">${['renard','robot','grenouille','pirate','licorne'].map(a=>avatar(a,58)).join('')}</div><h2>${t}</h2><p class="dim">${s}</p></div>`;
const MET=[['winP','Victoires',s=>`${s.wins} · ${pc(s.winP)}`],['avg','Points par round',s=>nf(s.avg,1)],['zeroP','Rounds à 0',s=>pc(s.zeroP)],['flip','Flip 7',s=>`${s.flip} · ${pc(s.flipP)}`],['best','Meilleur round',s=>s.best],['avgGame','Score final moyen',s=>nf(s.avgGame)],['bestGame','Meilleure partie',s=>s.bestGame]];
function vStats(){
  const gs=done(),m=MET.find(x=>x[0]===S.metric)||MET[0];
  const L=Object.values(P()).map(p=>[p,stats(p.id,gs)]).filter(x=>x[1].games).sort((a,b)=>b[1][m[0]]-a[1][m[0]]);
  const mx=m[0].endsWith('P')?100:Math.max(1,...L.map(x=>x[1][m[0]]));
  return head('Stats',L.length?`Sur ${gs.length} partie${gs.length>1?'s':''} terminée${gs.length>1?'s':''}`:'')+`<div class="wrap">${L.length?`<div class="chips">${MET.map(x=>`<button data-a="metric" data-v="${x[0]}" aria-pressed="${x===m}">${x[1]}</button>`).join('')}</div>
  <div class="list">${L.map(([p,s],i)=>`<button class="row rk ${i?'':'ld'}" data-a="who" data-v="${p.id}">${avatar(p.av,48)}<span><span class="nm" style="display:block">${esc(p.name)}</span><span class="bar" style="display:block"><i style="width:${s[m[0]]/mx*100}%"></i></span></span><span class="val">${m[2](s)}</span></button>`).join('')}</div><p class="note">Touche un joueur pour voir toutes ses stats.</p>`:empty('Pas encore de stats','Termine une première partie pour comparer les joueurs.')}</div>`}
function vWho(id){
  const p=pl(id),gs=done().filter(g=>g.players.includes(id)),s=stats(id,gs);
  const T=[[pc(s.winP),`Victoires (${s.wins} sur ${s.games})`,1],[nf(s.avg,1),'Points par round'],[pc(s.zeroP),`Rounds à 0 (${s.zero} sur ${s.n})`],[nf(s.avgOk,1),'Points par round réussi'],[s.best,'Meilleur round'],[s.flip,`Flip 7 (${nf(s.flipP,1)} % des rounds)`],[nf(s.avgGame),'Score final moyen'],[s.bestGame,'Meilleure partie'],[s.streak,'Rounds d’affilée sans 0'],[nf(s.avgRank,1),'Place moyenne']];
  const mx=Math.max(1,...s.dist);
  return `<header><div><div class="top">${backB}${avatar(p.av,64)}<h1 style="flex:1;overflow-wrap:anywhere">${esc(p.name)}</h1></div></div></header><div class="wrap">${s.games?`<div class="tiles">${T.map(t=>`<div class="${t[2]?'hot':''}"><b>${t[0]}</b><span>${t[1]}</span></div>`).join('')}</div>
  <h2>Ses points par round</h2><div class="panel dist">${['0','1 à 19','20 à 39','40 à 59','60 et +'].map((l,i)=>`<div><span>${l}</span><span class="bar"><i style="width:${s.dist[i]/mx*100}%"></i></span><span>${pc(s.dist[i]/s.n*100)}</span></div>`).join('')}</div>
  <h2>Ses parties</h2><div class="list">${gs.map(g=>{const x=ranking(g,false).find(x=>x.p===id),q=stats(id,[g]);return `<button class="row" data-a="open" data-v="${g.id}"><span class="pos" style="width:34px;height:34px"><b class="${x.r===1?'one':''}" style="inset:0;height:34px;border-radius:17px;font-size:18px;line-height:34px">${x.r}</b></span><span><span style="display:block;font-weight:600">${day(g.at)}</span><span class="dim" style="font-size:14px">${nf(q.avg,1)} par round, ${pc(q.zeroP)} à 0</span></span><span class="tot">${x.t}</span></button>`}).join('')}</div>`:empty('Pas encore de stats','Ce joueur n’a terminé aucune partie.')}</div>`}
function vPlayers(){
  const ps=actives(),gs=done();
  return head('Joueurs')+`<div class="wrap">${ps.length?'<div class="list">'+ps.map(p=>{const s=stats(p.id,gs);return `<button class="row" data-a="editP" data-v="${p.id}">${avatar(p.av,54)}<span><span class="nm" style="display:block">${esc(p.name)}</span><span class="dim" style="font-size:14px">${s.games?`${s.games} partie${s.games>1?'s':''}, ${s.wins} victoire${s.wins>1?'s':''}`:'Aucune partie terminée'}</span></span><span style="color:var(--link);font-weight:600">Modifier</span></button>`}).join('')+'</div>':empty('Aucun joueur','Donne un pseudo et un avatar à chacun.')}<button class="big" data-a="newP">Ajouter un joueur</button>
  <h2>Sauvegarde</h2><p class="dim" style="margin-bottom:12px">Copie tes joueurs et tes parties pour les garder ailleurs ou les transférer dans une autre version de l’app.</p><div class="two"><button class="sec" data-a="copy">Copier</button><button class="sec" data-a="askIn">Restaurer</button></div></div>`}

let shown='';
function render(){
  $('#sync').textContent=Store.warn();
  $('nav').innerHTML=TABS.map(t=>`<button data-a="tab" data-v="${t[0]}" ${S.tab===t[0]?'aria-current="page"':''}>${t[2]}${t[1]}</button>`).join('');
  if(!Store.ready())return;
  let h,v=S.view;const g=v?.k==='g'&&game(v.id);
  if(v?.k==='g'&&!g)v=S.view=null;
  if(g)h=g.st==='live'?vLive(g):vGame(g);
  else if(v?.k==='p')h=vWho(v.id);
  else if(S.tab==='play'){const l=liveG();h=l?vLive(l):vNew()}
  else h={hist:vHist,stats:vStats,who:vPlayers}[S.tab]();
  const key=S.tab+JSON.stringify(v),top=key===shown?main.scrollTop:0,cx=main.querySelector('.chips')?.scrollLeft,gx=main.querySelector('.grid')?.parentNode.scrollLeft;
  keep(main,()=>main.innerHTML=h);main.scrollTop=top;
  if(key===shown){if(cx)main.querySelector('.chips')?.scrollTo(cx,0);if(gx)main.querySelector('.grid')?.parentNode.scrollTo(gx,0)}
  shown=key;draw()}
const keep=(root,fn)=>{const f=root.contains(document.activeElement)&&document.activeElement.dataset;const q=f&&f.a&&`[data-a="${f.a}"]${f.v!==undefined?`[data-v="${CSS.escape(f.v)}"]`:''}`;fn();if(q)root.querySelector(q)?.focus({preventScroll:true})};
function draw(){
  const el=$('#ch');if(!el)return;
  const g=(S.view?.k==='g'&&game(S.view.id))||liveG();if(!g)return;
  const W=el.clientWidth,n=g.rounds.length,ps=g.players,hi=ps.includes(S.hi)?S.hi:leader(g);
  const cum={};for(const p of ps){let a=0;cum[p]=[0,...g.rounds.map(r=>a+=r[p]?.s||0)]}
  const H=Math.max(220,ps.length*31+30),mx=Math.max(GOAL,...ps.map(p=>cum[p][n])),L=32,R=W-50,X=i=>L+(R-L)*i/n,Y=v=>H-24-(H-44)*v/mx;
  const ends=ps.map(p=>({p,y:Y(cum[p][n])})).sort((a,b)=>a.y-b.y);
  ends.forEach((e,i)=>{e.y=Math.max(e.y,i?ends[i-1].y+31:15)});
  for(let i=ends.length-1,b=H-15;i>=0;i--){ends[i].y=Math.min(ends[i].y,b);b=ends[i].y-31}
  const line=(p,s)=>`<path d="M${cum[p].map((v,i)=>X(i).toFixed(1)+' '+Y(v).toFixed(1)).join('L')}" fill="none" stroke-linejoin="round" stroke-linecap="round" ${s}/>`;
  const step=Math.ceil(n/8);
  el.setAttribute('height',H);el.setAttribute('viewBox',`0 0 ${W} ${H}`);
  el.innerHTML=[0,100,200].map(v=>`<path d="M${L} ${Y(v)}H${R}" stroke="var(--${v===200?'link':'soft'})" ${v===200?'stroke-dasharray="4 5"':''} stroke-width="1.5"/><text x="${L-6}" y="${Y(v)+4}" text-anchor="end">${v}</text>`).join('')
   +g.rounds.map((_,i)=>(i+1)%step?'':`<text x="${X(i+1)}" y="${H-5}" text-anchor="middle">${i+1}</text>`).join('')
   +ps.filter(p=>p!==hi).map(p=>line(p,'stroke="var(--line)" stroke-width="2"')).join('')+line(hi,'stroke="var(--link)" stroke-width="4"')
   +ends.map(({p,y})=>`<g data-a="hi" data-v="${p}" role="button" aria-label="Suivre ${esc(pl(p).name)}" style="cursor:pointer"><path d="M${R+3} ${Y(cum[p][n])}L${R+15} ${y}" stroke="var(--line)" stroke-width="1.5"/><circle cx="${R+31}" cy="${y}" r="${p===hi?17:15}" fill="var(--${p===hi?'link':'panel'})"/><svg x="${R+17}" y="${y-14}" width="28" height="28" viewBox="0 0 100 100"><clipPath id="k${p}"><circle cx="50" cy="50" r="50"/></clipPath><g clip-path="url(#k${p})"><rect width="100" height="100" fill="${(AV[pl(p).av]||AV.robot)[1]}"/>${(AV[pl(p).av]||AV.robot)[2]}</g></svg></g>`).join('')}

/* ---------- fenêtre du bas ---------- */
const open=d=>{S.d=d;dr();if(!dlg.open)dlg.showModal();dlg.scrollTop=0};
const close=()=>{S.d=null;if(dlg.open)dlg.close()};
const X=`<button class="ico" data-a="close" aria-label="Fermer">${I.x}</button>`;
const val=d=>d.b?0:d.mode==='cards'?cardScore(d.c,d.m):+d.t||0;
function dr(){const d=S.d;if(!d)return;keep(dlg,()=>dlg.innerHTML='<div class="sh">'+({entry:dEntry,player:dPlayer,menu:dMenu,ask:dAsk,imp:dImp})[d.k](d)+'</div>')}
function dEntry(d){
  const o=pl(d.p),s=val(d),f=d.c.length===7,bad=d.mode==='total'&&!d.b&&s>MAXR,none=!d.b&&(d.mode==='cards'?!d.c.length&&!d.m.length:d.t==='');
  const sum=d.c.reduce((a,b)=>a+b,0),x2=d.m.includes('x2'),plus=d.m.filter(x=>x!=='x2');
  const how=d.b?'A sauté : aucun point ce round.':d.mode==='cards'?(none?'Touche les cartes posées devant ce joueur.':`${sum}${x2?' × 2':''}${plus.map(x=>' + '+x.slice(1)).join('')}${f?' + 15 de Flip 7':''}`):bad?`Le maximum possible en un round est ${MAXR}.`:d.f?'Flip 7 noté. Les 15 points doivent déjà être dans le total.':'Tape le total du round, bonus compris.';
  return `<div class="top">${avatar(o.av,48)}<div style="flex:1"><h2 class="nm">${esc(o.name)}</h2><p class="dim" style="font-size:14px">Round ${d.i+1}</p></div>${X}</div>
  <div class="seg"><button data-a="mode" data-v="cards" aria-pressed="${d.mode==='cards'}">Cartes</button><button data-a="mode" data-v="total" aria-pressed="${d.mode==='total'}">Total</button></div>
  <div class="calc" aria-live="polite"><strong>${none?'–':s}</strong><p>${how}</p></div>
  ${d.mode==='cards'?`<div class="cards">${[...Array(13).keys()].map(n=>`<button style="${cv(n)}" data-a="card" data-v="${n}" aria-pressed="${d.c.includes(n)}" ${f&&!d.c.includes(n)?'disabled':''}>${n}</button>`).join('')}</div>
  <div class="mods">${['+2','+4','+6','+8','+10','x2'].map(m=>`<button data-a="mod" data-v="${m}" aria-pressed="${d.m.includes(m)}">${m}</button>`).join('')}</div>`
  :`<div class="pad">${[1,2,3,4,5,6,7,8,9].map(n=>`<button data-a="dig" data-v="${n}">${n}</button>`).join('')}<button data-a="dig" data-v="C" style="font-size:18px">Effacer</button><button data-a="dig" data-v="0">0</button><button data-a="dig" data-v="B" aria-label="Supprimer le dernier chiffre">←</button></div><button class="tog" data-a="flip" aria-pressed="${d.f}">Flip 7 réalisé</button>`}
  <button class="tog bust" data-a="bust" aria-pressed="${d.b}">A sauté : 0 point</button>
  <div class="foot"><button class="big" data-a="saveE" ${none||bad?'disabled':''}>${none?'Aucune saisie':bad?'Total impossible':`Enregistrer ${pt(s)}`}</button></div>`}
function dPlayer(d){
  const used=new Set(actives().filter(p=>p.id!==d.id).map(p=>p.av)),all=used.size>=Object.keys(AV).length;
  return `<div class="top"><h2>${d.id?'Modifier le joueur':'Nouveau joueur'}</h2>${X}</div>
  <label for="pseudo">Pseudo</label><input id="pseudo" maxlength="14" autocomplete="off" autocapitalize="words" enterkeyhint="done" value="${esc(d.name)}"><p class="note" id="perr" role="alert"></p>
  <label>Avatar : ${AV[d.av][0]}</label><div class="avs">${Object.keys(AV).map(k=>`<button data-a="pickAv" data-v="${k}" aria-label="${AV[k][0]}" aria-pressed="${k===d.av}" ${used.has(k)&&!all?'disabled':''}>${avatar(k,54)}</button>`).join('')}</div>
  <div class="foot"><button class="big" data-a="saveP">Enregistrer</button></div>${d.id?`<button class="sec" style="width:100%" data-a="offP" data-v="${d.id}">Retirer ce joueur</button>`:''}`}
function dMenu(d){const g=game(d.id),L=g.st==='live';
  return `<div class="top"><h2>Options de la partie</h2>${X}</div><div class="menu">
  ${L&&g.rounds.length?`<button class="sec" data-a="undo" data-v="${g.id}">Annuler la validation du round ${g.rounds.length}</button><button class="sec" data-a="askEnd" data-v="${g.id}">Terminer maintenant</button>`:''}
  ${!L&&!liveG()?`<button class="sec" data-a="reopen" data-v="${g.id}">Reprendre cette partie</button>`:''}
  <button class="sec" data-a="askDel" data-v="${g.id}">Supprimer cette partie</button></div>`}
const dImp=d=>`<div class="top"><h2>Restaurer</h2>${X}</div><label for="bak">Colle ici la sauvegarde copiée</label><textarea id="bak" rows="6" autocomplete="off" autocapitalize="off" spellcheck="false">${esc(d.t||'')}</textarea><p class="note" id="berr" role="alert">Rien n’est effacé : les joueurs et parties s’ajoutent à ceux déjà présents.</p><div class="foot"><button class="big" data-a="import">Restaurer</button></div>`;
const backup=()=>JSON.stringify({app:'compteur-flip7',v:1,players:Object.values(P()),games:G()});
// Relit une sauvegarde collée en ne gardant que des valeurs attendues.
function readBackup(t){
  const o=JSON.parse(t);if(o.app!=='compteur-flip7'||!Array.isArray(o.players)||!Array.isArray(o.games))throw 0;
  const id=x=>{if(!/^[a-z0-9]{3,40}$/i.test(x))throw 0;return x},num=x=>Number.isFinite(+x)?+x:0;
  const ent=x=>{const e={s:Math.max(0,Math.min(MAXR,Math.round(num(x?.s))))};
    if(Array.isArray(x?.c))e.c=[...new Set(x.c.filter(n=>Number.isInteger(n)&&n>=0&&n<=12))].slice(0,7);
    if(Array.isArray(x?.m))e.m=['+2','+4','+6','+8','+10','x2'].filter(m=>x.m.includes(m));
    for(const k of['b','f','t'])if(x?.[k])e[k]=true;return e};
  const rnd=(r,ps)=>Object.fromEntries(ps.filter(p=>r?.[p]).map(p=>[p,ent(r[p])]));
  return{players:o.players.map(p=>({id:id(p.id),at:num(p.at),rev:num(p.rev),name:String(p.name).slice(0,14),av:Object.hasOwn(AV,p.av)?p.av:'robot',...(p.off?{off:true}:{})})),
    games:o.games.map(g=>{const ps=g.players.map(id);if(ps.length<2)throw 0;return{id:id(g.id),at:num(g.at),rev:num(g.rev),st:g.st==='live'?'live':'done',players:ps,rounds:g.rounds.map(r=>rnd(r,ps)),cur:rnd(g.cur,ps),...(g.end?{end:num(g.end)}:{})}}).filter(g=>g.st==='live'||g.rounds.length)}}
const dAsk=d=>`<div class="top"><h2>${d.t}</h2>${X}</div><p style="margin:12px 0 18px">${d.s}</p><div class="two"><button class="sec" data-a="close">Annuler</button><button class="big" data-a="${d.a}" data-v="${d.v}">${d.y}</button></div>`;
let tt;const toast=(m,un)=>{const t=$('#toast');t.firstChild.textContent=m;t.classList.toggle('un',!!un);t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),un?7000:2600)};
let before=null; // saisies du round juste avant « 0 pour les autres »

/* ---------- actions ---------- */
const editE=(gid,i,p,x)=>{const m=x?(x.t?'total':'cards'):LS.get('mode','cards');open({k:'entry',g:gid,i,p,mode:m,c:x?.c||[],m:x?.m||[],b:!!x?.b,f:!!(x?.t&&x.f),t:x?.t&&!x.b?String(x.s):''})};
const startG=ids=>{const g={id:'g'+uid(),at:Date.now(),st:'live',players:ids,rounds:[],cur:{}};S.sel=null;S.view=null;S.tab='play';S.hi=null;Store.save('games',g)};
const finish=g=>{g.st='done';g.end=Date.now();g.cur={};S.hi=null;S.view={k:'g',id:g.id};Store.save('games',g);story(g.id)};
let late=null; // message « Annuler » à montrer après la story
const story=id=>{const g=game(id);if(g?.rounds.length)Story.open(g,{name:p=>esc(pl(p).name),avatar:(p,s)=>avatar(pl(p).av,s),card:cv,colors:COL,done(){if(late){toast(late,true);late=null}}})};
const A={
  tab(v){S.tab=v;S.view=null;S.hi=null;shown='';render()},
  back(){S.view=S.view?.from||null;S.hi=null;render()},
  open(v){S.view={k:'g',id:v,from:S.view};S.hi=null;render()},
  who(v){S.view={k:'p',id:v};render()},
  metric(v){S.metric=v;render()},hi(v){S.hi=v;render()},
  sel(v){const i=S.sel.indexOf(v);i<0?S.sel.push(v):S.sel.splice(i,1);render()},
  start(){if(S.sel.length>1&&!liveG())startG([...S.sel])},
  again(v){startG([...game(v).players].filter(p=>P()[p]&&!P()[p].off))},
  entry(p){const g=liveG();editE(g.id,g.rounds.length,p,g.cur?.[p])},
  fix(v){const [id,i,p]=v.split('|');editE(id,+i,p,game(id).rounds[i][p])},
  mode(v){S.d.mode=v;LS.set('mode',v);dr()},
  card(v){const d=S.d,n=+v,i=d.c.indexOf(n);d.b=false;i<0?d.c.length<7&&d.c.push(n):d.c.splice(i,1);dr()},
  mod(v){const d=S.d,i=d.m.indexOf(v);d.b=false;i<0?d.m.push(v):d.m.splice(i,1);dr()},
  dig(v){const d=S.d;d.b=false;d.t=v==='C'?'':v==='B'?d.t.slice(0,-1):(d.t==='0'?'':d.t).concat(v).slice(0,3);dr()},
  flip(){S.d.f=!S.d.f;S.d.b=false;dr()},
  bust(){S.d.b=!S.d.b;dr()},
  saveE(){const d=S.d,g=clone(game(d.g)),e={s:val(d)};
    if(d.b)e.b=true;else if(d.mode==='cards'){e.c=d.c.sort((a,b)=>a-b);e.m=d.m;if(d.c.length===7)e.f=true}else{e.t=true;if(d.f)e.f=true}
    if(d.mode==='total')e.t=true;
    if(d.i<g.rounds.length)g.rounds[d.i][d.p]=e;else(g.cur||={})[d.p]=e;
    close();Store.save('games',g)},
  valid(v){const g=clone(game(v));if(g.st!=='live'||g.players.some(p=>!g.cur[p]))return;
    g.rounds.push(g.cur);g.cur={};const r=ranking(g,false);
    if(r[0].t>=GOAL&&r[1].t<r[0].t)finish(g);else{Store.save('games',g);toast(`Round ${g.rounds.length} enregistré`)}
    main.scrollTop=0},
  askZ(v){open({k:'ask',t:'0 pour tout le monde ?',s:'Aucun score n’est saisi pour ce round. Tous les joueurs auront 0.',a:'zero',v,y:'Mettre 0'})},
  zero(v){close();const g=clone(game(v)),cur=g.cur||{},n=g.players.filter(p=>!cur[p]);if(g.st!=='live'||!n.length)return;
    before={id:v,cur:clone(cur),n:g.rounds.length+1};g.cur=cur;for(const p of n)cur[p]={s:0,b:true};
    Store.save('games',g);A.valid(v);const m=`0 pour ${listN(n.map(p=>pl(p).name))}`;if(game(v).st==='done')late=m;else toast(m,true)},
  story(v){story(v)},
  storyX(){Story.close()},
  storyStats(){Story.close();main.querySelector('.wrap h2')?.scrollIntoView({behavior:'smooth',block:'start'})},
  undoZ(){$('#toast').classList.remove('on');const g=before&&game(before.id);if(!g||g.rounds.length!==before.n)return;
    const o=clone(g);o.rounds.pop();o.cur=before.cur;o.st='live';delete o.end;before=null;S.tab='play';S.view=null;Store.save('games',o)},
  end(v){close();finish(clone(game(v)));main.scrollTop=0},
  menu(v){open({k:'menu',id:v})},
  undo(v){const g=clone(game(v));g.cur=g.rounds.pop();close();Store.save('games',g);toast('Round rouvert')},
  reopen(v){const g=clone(game(v));g.st='live';g.cur={};close();S.tab='play';S.view=null;Store.save('games',g)},
  askEnd(v){open({k:'ask',t:'Terminer maintenant ?',s:'La partie s’arrête sur les rounds déjà validés et compte dans les stats.',a:'end',v,y:'Terminer'})},
  askDel(v){open({k:'ask',t:'Supprimer cette partie ?',s:'Ses scores disparaissent de l’historique et des stats. C’est définitif.',a:'delG',v,y:'Supprimer'})},
  delG(v){close();S.view=null;Store.del('games',v);toast('Partie supprimée')},
  newP(){const u=new Set(actives().map(p=>p.av)),k=Object.keys(AV),f=k.filter(a=>!u.has(a));open({k:'player',name:'',av:(f.length?f:k)[Math.floor(Math.random()*(f.length||k.length))]});$('#pseudo').focus()},
  editP(v){const p=pl(v);open({k:'player',id:v,name:p.name,av:p.av})},
  pickAv(v){S.d.av=v;dr()},
  saveP(){const d=S.d,n=d.name.trim();
    const same=actives().some(p=>p.id!==d.id&&p.name.toLowerCase()===n.toLowerCase());
    if(!n||same){$('#perr').textContent=n?'Ce pseudo est déjà pris.':'Écris un pseudo.';$('#pseudo').focus();return}
    const id=d.id||'p'+uid(),o=d.id?clone(pl(id)):{id,at:Date.now()};close();
    if(!d.id&&S.sel)S.sel.push(id);
    Store.save('players',{...o,name:n,av:d.av})},
  offP(v){if(liveG()?.players.includes(v)){$('#perr').textContent='Ce joueur est dans la partie en cours.';dlg.scrollTop=0;return}
    open({k:'ask',t:'Retirer ce joueur ?',s:'Il ne sera plus proposé, mais ses parties et ses stats sont conservées.',a:'offOk',v,y:'Retirer'})},
  offOk(v){close();Store.save('players',{...clone(pl(v)),off:true})},
  async copy(){const t=backup();try{await navigator.clipboard.writeText(t);toast('Sauvegarde copiée')}catch{open({k:'imp',t});$('#bak').select();$('#berr').textContent='Copie automatique refusée : copie ce texte à la main.'}},
  askIn(){open({k:'imp'})},
  import(){let o;try{o=readBackup($('#bak').value.trim())}catch{$('#berr').textContent='Ce texte n’est pas une sauvegarde complète de l’app. Recopie-la en entier.';return}
    const old={players:P(),games:Object.fromEntries(G().map(g=>[g.id,g]))},busy=liveG();let n=0,skip=0;
    for(const k of['players','games'])for(const x of o[k]){const h=old[k][x.id];if(h&&(h.rev||0)>=x.rev)continue;if(k==='games'&&x.st==='live'&&busy&&busy.id!==x.id){skip++;continue}Store.save(k,x);if(k==='games')n++}
    S.sel=null;close();render();toast(skip?'Restauré, sauf la partie en cours':n?`${n} partie${n>1?'s':''} restaurée${n>1?'s':''}`:'Sauvegarde restaurée')},
  close
};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b&&!b.disabled)A[b.dataset.a]?.(b.dataset.v);else if(e.target===dlg)close()});
dlg.addEventListener('close',()=>{S.d=null});
dlg.addEventListener('input',e=>{if(e.target.id==='pseudo'){S.d.name=e.target.value;$('#perr').textContent=''}if(e.target.id==='bak')S.d.t=e.target.value});
dlg.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='pseudo'){e.preventDefault();A.saveP()}});
const ro=new ResizeObserver(draw);ro.observe(main);
const hot=window.claude?.hot;hot?.snapshot?.(()=>({S}));
const boot=d=>{if(d?.S)S={...S,...d.S};Store.start(render);render();if(S.d)open(S.d)};
hot?.ready?hot.ready(boot):boot(hot?.data);
}
