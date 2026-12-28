// Story de fin de partie : choisit les moments marquants, puis les fait défiler jusqu'au podium.
// Les phrases varient selon la partie, mais une même partie raconte toujours la même histoire.
const plu=(n,m)=>`${n} ${m}${n>1?'s':''}`;
function storySlides(g,name){
  const R=g.rounds.length,ps=g.players,N=ps.length,rk=ranking(g,false),win=rk.filter(x=>x.r===1);
  const pick=(k,a)=>{let h=7;for(const c of g.id+k)h=(h*31+c.charCodeAt(0))>>>0;return a[h%a.length]};
  const list=a=>a.length<2?a[0]:a.slice(0,-1).join(', ')+' et '+a.at(-1);
  const pts=(p)=>g.rounds.map(r=>r[p]?.s||0);
  // classement après chaque round
  const sum=Object.fromEntries(ps.map(p=>[p,0])),pos=Object.fromEntries(ps.map(p=>[p,[]]));
  for(const r of g.rounds){for(const p of ps)sum[p]+=r[p]?.s||0;for(const p of ps)pos[p].push(1+ps.filter(q=>sum[q]>sum[p]).length)}
  const isWin=p=>win.some(w=>w.p===p),C=[],add=(k,w,s)=>C.push({k,w,...s});

  let best={s:0};g.rounds.forEach((r,i)=>ps.forEach(p=>{const x=r[p];if(x&&x.s>best.s)best={p,s:x.s,i,x}}));
  if(best.p){const n=name(best.p),r=best.i+1;add('best',100,{c:'#ec7a26',av:[best.p],big:'+'+best.s,cards:best.x.c?.length?best.x.c:null,mods:best.x.c?.length?best.x.m:null,
    kick:pick('bk',['Le casse du siècle','Le round en or','Qui a ouvert le coffre ?']),
    txt:pick('bt',[`Au round ${r}, ${n} a braqué la pioche. La banque réclame un recomptage.`,`Round ${r} : ${n} encaisse. Les autres aussi, mais pas dans le même sens.`,`Au round ${r}, ${n} a pris Flip 7 pour une machine à sous. Et ça a marché.`])})}

  const z=ps.map(p=>[p,pts(p).filter(s=>!s).length]),mz=Math.max(...z.map(x=>x[1])),zs=z.filter(x=>x[1]===mz).map(x=>x[0]);
  if(mz&&zs.length<N&&zs.length<=3){const n=list(zs.map(name));add('zero',mz>1?95:55,{c:'#cc1650',av:zs,big:`${mz} × 0`,cards:Array(Math.min(mz,6)).fill(0),
    kick:pick('zk',['Le club des zéros','Abonnement premium au néant','Toujours une carte de trop']),
    txt:zs.length>1?`Égalité parfaite : ${n} finissent ${plu(mz,'round')} à 0. Une belle amitié est née.`:pick('zt',[`${n} a dit « encore une » ${mz} fois de trop.`,`${mz>1?`${mz} ronds parfaits`:'Un rond parfait'}. En dessin, ${n} aurait eu 20 sur 20.`,`« Stop ou encore ? » ${n} n’a jamais entendu le début de la question.`])})}

  const f=ps.map(p=>[p,g.rounds.flatMap((r,i)=>r[p]?.f?[i]:[])]).sort((a,b)=>b[1].length-a[1].length)[0];
  if(f[1].length&&!(f[1].length===1&&f[0]===best.p&&f[1][0]===best.i)){const [p,l]=f,n=name(p),x=g.rounds[l.at(-1)][p];add('flip',90,{c:'#48a5be',av:[p],big:l.length>1?`${l.length} Flip 7`:'Flip 7',cards:x.c||null,
    kick:pick('fk',['Alignement des planètes','Sept d’un coup','La main verte']),
    txt:l.length>1?pick('ft',[`${n} en a réussi ${l.length}. On vérifiera ses manches.`,`${l.length} fois sept cartes différentes. ${n} et le hasard sortent ensemble.`]):pick('ft',[`${n} l’a fait au round ${l[0]+1}. Et oui, on va en entendre parler longtemps.`,`Sept cartes différentes au round ${l[0]+1}. ${n} garde un air innocent, c’est suspect.`,`Round ${l[0]+1} : ${n} aligne sept cartes, et sept visages se ferment.`])})}

  let up={d:0};for(const p of ps)if(!isWin(p)){const w=Math.max(...pos[p]),i=pos[p].indexOf(w),d=w-pos[p][R-1];if(d>up.d)up={p,d,i,w}}
  if(up.d>=2){const n=name(up.p),e=pos[up.p][R-1];add('up',84,{c:'#36933a',av:[up.p],big:`${up.w}<sup>e</sup> → ${e}<sup>e</sup>`,
    kick:pick('uk',['La remontada','Retour d’outre-tombe','L’ascenseur est réparé']),
    txt:pick('ut',[`Au round ${up.i+1}, plus personne ne surveillait ${n}. Grave erreur.`,`${n} était au fond du classement au round ${up.i+1}. Le fond avait un trampoline.`])})}

  const led=ps.filter(p=>!isWin(p)).map(p=>[p,pos[p].slice(0,-1).filter(x=>x===1).length]).sort((a,b)=>b[1]-a[1])[0];
  if(led&&led[1]>=2&&led[1]>=R/3){const n=name(led[0]);add('led',78,{c:'#8ba5e3',av:[led[0]],big:plu(led[1],'round'),lab:'en tête… et puis non',
    kick:pick('lk',['Si près du but','Le lièvre de la fable','Prix spécial du milieu de partie']),
    txt:pick('lt',[`${n} menait largement le débat. Dommage, il fallait mener à la fin.`,`${n} avait déjà préparé son discours. Il servira une prochaine fois.`])})}

  const cr=g.rounds.map((r,i)=>[i,ps.filter(p=>!(r[p]?.s))]).sort((a,b)=>b[1].length-a[1].length)[0];
  if(cr[1].length>=2&&cr[1].length>=N/2)add('crash',cr[1].length===N?93:70,{c:'#8a2371',av:cr[1].slice(0,6),sad:true,big:`${cr[1].length} sur ${N}`,lab:`à 0 au round ${cr[0]+1}`,
    kick:pick('ck',['Hécatombe générale','Le round maudit','Une minute de silence']),
    txt:cr[1].length===N?'Personne n’a marqué. Même la pioche était gênée.':pick('ct',['La pioche n’a montré aucune pitié. Elle a même souri.','Un moment de communion rare autour de la table.','Beaucoup de courage, très peu de points.'])});

  const run=p=>{let b=0,c=0;for(const s of pts(p))b=Math.max(b,c=s?c+1:0);return b},st=ps.map(p=>[p,run(p)]).sort((a,b)=>b[1]-a[1]);
  if(st[0][1]>=4&&st[0][1]>(st[1]?.[1]||0)){const [p,k]=st[0],n=name(p);add('run',62,{c:'#8dc656',av:[p],big:plu(k,'round'),lab:'d’affilée sans un seul 0',
    kick:pick('rk',['La force tranquille','Assurance tous risques','Prudence est mère de points']),
    txt:pick('rt',[`${n} lit probablement les conditions générales en entier.`,`Pendant que les autres sautaient, ${n} regardait des deux côtés avant de piocher.`])})}

  let tiny={s:6};g.rounds.forEach((r,i)=>ps.forEach(p=>{const s=r[p]?.s;if(s>0&&s<tiny.s)tiny={p,s,i}}));
  if(tiny.p){const n=name(tiny.p);add('tiny',52,{c:'#c6ce1f',av:[tiny.p],big:'+'+tiny.s,lab:`au round ${tiny.i+1}`,
    kick:pick('tk',['Petit, mais honnête','L’économie de l’effort','Chaque point compte']),
    txt:pick('tt',[`C’est l’intention qui compte, ${n}. Enfin, d’habitude.`,`${n} a préféré ne pas brusquer le tableau des scores.`])})}

  const a=rk[0],b=rk[1],gap=a.t-b.t;
  if(gap>0&&gap<=12){const two=ps.filter(p=>p===a.p||p===b.p);add('gap',82,{c:'#f3a52f',av:two,big:plu(gap,'point'),lab:'d’écart à l’arrivée',
    kick:pick('gk',['Photo-finish','Au poil de carte près','Un cardiologue dans la salle ?']),
    txt:`Entre ${name(two[0])} et ${name(two[1])}, ça s’est joué à presque rien. ${pick('gt',['Quelqu’un veut recompter ?','Les ongles ont souffert.'])}`})}

  // 5 moments au plus, en évitant de parler toujours de la même personne
  const seen={},out=[];
  while(out.length<5&&C.length){const s=x=>x.w-(x.av.length>3?0:Math.max(...x.av.map(p=>seen[p]||0))*22);C.sort((x,y)=>s(y)-s(x));const x=C.shift();if(s(x)<30)break;out.push(x);if(x.av.length<=3)x.av.forEach(p=>seen[p]=(seen[p]||0)+1)}
  const O=['crash','tiny','zero','run','flip','best','up','led','gap'];out.sort((x,y)=>O.indexOf(x.k)-O.indexOf(y.k));

  const wn=list(win.map(w=>name(w.p))),wp=win[0].p,worst=Math.max(...pos[wp]),many=win.length>1;
  const wt=many?`${pick('wm',['Personne n’a voulu céder. C’est mignon.','La couronne sera coupée en parts égales.'])}`
    :worst>=3&&worst>=N/2+.5?`Dire que ${wn} pointait à la place ${worst} au round ${pos[wp].indexOf(worst)+1}. Hollywood a déjà appelé.`
    :gap<=12?`${plu(gap,'petit point')} d’avance seulement. Une victoire à célébrer comme si elle était écrasante.`.replace('petit points','petits points')
    :gap>=60?`${gap} points d’avance. ${wn} aurait pu finir la partie en faisant la vaisselle.`
    :pick('wt',['La modestie est attendue dans les prochaines minutes.','Prière d’applaudir, même à contrecœur.','Sa technique secrète ? Le hasard, mais avec assurance.']);
  return[{k:'intro',c:'#c81e5b',av:ps.slice(0,8),kick:pick('ik',['Le film de la partie','Retour sur les faits','Résumé pour les absents']),big:plu(R,'round'),
      txt:pick('it',[`${N} personnes autour de la table, une seule pioche, et beaucoup de mauvaise foi.`,`${N} destins, quelques cartes, zéro fair-play. Voici ce qu’il faut retenir.`,`Tout ce qui suit est vrai. ${N} témoins peuvent le confirmer.`])},
    ...out,
    {k:'win',c:'#f3a52f',av:win.map(w=>w.p),crown:true,kick:many?'La couronne revient à…':pick('wk',['Et la couronne revient à…','Roulement de tambour…','Et à la fin, c’est…']),big:wn,name:true,lab:`${win[0].t} points`,txt:wt},
    {k:'podium',c:'#c81e5b',rk,title:many?`${wn} à égalité`:`${wn} gagne !`}]}

const Story=(()=>{
  const TIME=6000,el=document.createElement('dialog');el.id='story';el.setAttribute('aria-label','Story de la partie');document.body.append(el);
  let sl=[],i=0,t=0,last=0,raf=0,held=false,o={},down=null,late=0;
  const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
  const cards=(c,m)=>c?`<div class="scards">${[...c.map(n=>`<i style="${o.card(n)}">${n}</i>`),...(m||[]).map(x=>`<i style="--c:#f3a52f;--k:#17181b" class="m">${x}</i>`)].map((x,n,a)=>x.replace('style="',`style="--r:${(n-(a.length-1)/2)*(a.length>8?4:7)}deg;--d:${.25+n*.07}s;`)).join('')}</div>`:'';
  const body=s=>s.k==='podium'?podium(s):`<div class="sbody"><p class="kick">${s.kick}</p>
    <div class="savs n${Math.min(s.av.length,4)} ${s.sad?'sad':''}">${s.av.map((p,n)=>`<span style="--d:${.12+n*.08}s">${s.crown?'<svg class="crown" viewBox="0 0 60 40" aria-hidden="true"><path d="M4 36L2 8 17 20 30 2 43 20 58 8 56 36z" fill="#ffd12e" stroke="#17181b" stroke-width="2.5" stroke-linejoin="round"/></svg>':''}${o.avatar(p,120)}</span>`).join('')}</div>
    <p class="sbig ${s.name?'sname':''}">${s.big}</p>${s.lab?`<p class="slab">${s.lab}</p>`:''}${cards(s.cards,s.mods)}<p class="stxt">${s.txt}</p></div>`;
  const podium=s=>{const top=s.rk.slice(0,3),ord=top.length>2?[top[1],top[0],top[2]]:[top[0],top[1]];
    return `<canvas id="conf" aria-hidden="true"></canvas><div class="sbody"><p class="kick">Le podium</p><p class="sbig sname">${s.title}</p>
    <div class="pod">${ord.map(x=>`<div class="r${Math.min(x.r,3)}" style="--d:${[.75,.45,.15][Math.min(x.r,3)-1]}s"><span>${o.avatar(x.p,x.r===1?92:68)}</span><b>${o.name(x.p)}</b><div class="step"><strong>${x.r}</strong><small>${x.t} pts</small></div></div>`).join('')}</div>
    ${s.rk.length>3?`<p class="srest">${s.rk.slice(3).map(x=>`<span>${x.r}. ${o.name(x.p)} ${x.t}</span>`).join('')}</p>`:''}</div>
    <button class="big sgo" data-a="storyStats" disabled>Voir les statistiques détaillées</button>`};
  function show(n){
    i=Math.max(0,Math.min(sl.length-1,n));t=0;clearTimeout(late);const s=sl[i];
    el.style.setProperty('--g',s.c);
    el.innerHTML=`<div class="sglow"></div><div class="sbars" aria-hidden="true">${sl.map((_,k)=>`<i><b style="transform:scaleX(${k<i?1:0})"></b></i>`).join('')}</div>
      <button class="ico sx" data-a="storyX" aria-label="Fermer la story"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button><div class="sslide" aria-live="polite">${body(s)}</div>`;
    if(s.k==='podium'){bar(1);late=setTimeout(()=>{const b=el.querySelector('.sgo');if(b){b.disabled=false;b.classList.add('on')}},1000);if(!calm())rain()}}
  const bar=v=>{const b=el.querySelectorAll('.sbars b')[i];if(b)b.style.transform=`scaleX(${v})`};
  const tick=n=>{raf=requestAnimationFrame(tick);const d=Math.min(n-last,100);last=n;if(held||document.hidden||sl[i]?.k==='podium')return;t+=d;bar(Math.min(1,t/TIME));if(t>=TIME)show(i+1)};
  function rain(){
    const c=el.querySelector('#conf'),x=c.getContext('2d'),D=Math.min(devicePixelRatio||1,2),W=el.clientWidth,H=el.clientHeight;c.width=W*D;c.height=H*D;x.scale(D,D);
    const mk=y=>({x:Math.random()*W,y,w:6+Math.random()*6,h:8+Math.random()*8,v:90+Math.random()*130,a:Math.random()*6,s:(Math.random()-.5)*7,k:Math.random()*6,c:o.colors[Math.floor(Math.random()*o.colors.length)]});
    const P=Array.from({length:110},()=>mk(-Math.random()*H*1.2));let l=performance.now();
    const f=n=>{if(!c.isConnected||!el.open)return;const d=Math.min((n-l)/1000,.05);l=n;x.clearRect(0,0,W,H);
      for(const q of P){q.y+=q.v*d;q.a+=q.s*d;q.x+=Math.sin(q.y/45+q.k)*26*d;if(q.y>H+20)Object.assign(q,mk(-20));x.save();x.translate(q.x,q.y);x.rotate(q.a);x.scale(1,Math.cos(q.a*1.7));x.fillStyle=q.c;x.fillRect(-q.w/2,-q.h/2,q.w,q.h);x.restore()}
      requestAnimationFrame(f)};requestAnimationFrame(f)}
  const go=back=>back?show(t>1500&&sl[i].k!=='podium'?i:i-1):sl[i].k!=='podium'&&show(i+1);
  const hold=v=>{held=v;el.classList.toggle('held',v)};
  el.addEventListener('pointerdown',e=>{if(e.target.closest('button')||!e.isPrimary||e.button)return;down={x:e.clientX,at:performance.now()};held=true;down.h=setTimeout(()=>hold(true),220)});
  const up=(e,ok)=>{if(!down)return;clearTimeout(down.h);const q=performance.now()-down.at<300&&ok&&Math.abs(e.clientX-down.x)<30,x=down.x;down=null;hold(false);if(q)go(x<el.clientWidth*.33)};
  addEventListener('pointerup',e=>up(e,true));addEventListener('pointercancel',e=>up(e,false));
  el.addEventListener('contextmenu',e=>e.preventDefault());
  el.addEventListener('keydown',e=>{if(e.key==='ArrowRight')go(false);else if(e.key==='ArrowLeft')go(true);else if(e.key===' '&&!e.target.closest('button')){e.preventDefault();hold(!held)}});
  el.addEventListener('close',()=>{cancelAnimationFrame(raf);clearTimeout(late);if(down)clearTimeout(down.h);down=null;hold(false);el.innerHTML='';o.done?.()});
  return{open(g,opt){o=opt;sl=storySlides(g,o.name);if(!el.open)el.showModal();hold(false);show(0);last=performance.now();cancelAnimationFrame(raf);raf=requestAnimationFrame(tick)},close(){if(el.open)el.close()}}
})();
