// Règles du jeu, statistiques et enregistrement.
const GOAL=200,FLIP=15,MAXR=171; // 171 = 12+11+10+9+8+7+6, x2, +30, +15
// Une saisie : {s:points, c:[cartes], m:["+4","x2"], f:Flip 7, b:sauté, t:saisi au total}
const cardScore=(c,m)=>{let n=c.reduce((a,b)=>a+b,0);if(m.includes('x2'))n*=2;for(const x of m)if(x!=='x2')n+=+x;return n+(c.length===7?FLIP:0)};
const totals=(g,cur=true)=>{const t={};for(const p of g.players)t[p]=g.rounds.reduce((a,r)=>a+(r[p]?.s||0),0)+(cur?g.cur?.[p]?.s||0:0);return t};
const ranking=(g,cur)=>{const t=totals(g,cur);return g.players.map(p=>({p,t:t[p],r:1+g.players.filter(q=>t[q]>t[p]).length})).sort((a,b)=>b.t-a.t)};
const stats=(p,games)=>{
  const o={games:0,wins:0,n:0,zero:0,flip:0,sum:0,best:0,bestGame:0,streak:0,rank:0,dist:[0,0,0,0,0]};
  for(const g of [...games].sort((a,b)=>a.at-b.at)){
    if(!g.players.includes(p)||!g.rounds.length)continue;
    const me=ranking(g,false).find(x=>x.p===p);let run=0;
    o.games++;o.rank+=me.r;if(me.r===1)o.wins++;o.bestGame=Math.max(o.bestGame,me.t);
    for(const r of g.rounds){const x=r[p];if(!x)continue;
      o.n++;o.sum+=x.s;o.best=Math.max(o.best,x.s);if(x.f)o.flip++;
      if(x.s===0){o.zero++;run=0}else o.streak=Math.max(o.streak,++run);
      o.dist[x.s===0?0:x.s<20?1:x.s<40?2:x.s<60?3:4]++}
  }
  const q=(a,b)=>b?a/b:0,ok=o.n-o.zero;
  return Object.assign(o,{avg:q(o.sum,o.n),zeroP:q(o.zero,o.n)*100,flipP:q(o.flip,o.n)*100,winP:q(o.wins,o.games)*100,avgOk:q(o.sum,ok),avgGame:q(o.sum,o.games),avgRank:q(o.rank,o.games)})
};
// Enregistrement : base de l'artefact, avec file d'attente locale si le réseau manque.
const LS={get(k,d){try{return JSON.parse(localStorage.getItem('cf7.'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('cf7.'+k,JSON.stringify(v))}catch{}}};
const Store=(()=>{
  const cache=LS.get('cache',null);
  const remote=cache||{players:{},games:{}},pend=LS.get('pend',{}),conf={},seen={};
  let db=null,busy=false,timer=0,warn='',onchange=()=>{},waited=false;
  const live=()=>seen.players&&seen.games;
  const map=k=>{const m={...remote[k]};for(const x in pend){const [c,id]=x.split('/');if(c===k){if(pend[x].del)delete m[id];else m[id]=pend[x]}}return m};
  const put=(k,o)=>{pend[k+'/'+o.id]=o;LS.set('pend',pend);onchange();flush()};
  async function flush(){
    if(!db||busy||!live())return;busy=true;clearTimeout(timer);
    try{for(let x;(x=Object.keys(pend)[0]);){
      const v=pend[x],[k,id]=x.split('/');
      if(v.del)await db.doc(x).delete();
      else if(!(conf[x]>=v.rev))await db.doc(x).set(v);
      if(pend[x]===v){if(v.del)delete remote[k][id];else if(!(conf[x]>=v.rev))remote[k][id]=v;delete pend[x];LS.set('pend',pend);LS.set('cache',remote)}
    }warn=''}
    catch(e){const hard=['invalid_argument','quota_exceeded','revoked','not_granted'].includes(e?.code);
      warn=hard?'Sauvegarde refusée : scores gardés sur cet appareil':'Scores gardés sur cet appareil, synchro en attente';
      if(!hard)timer=setTimeout(flush,8000)}
    busy=false;onchange()}
  async function start(cb){
    onchange=cb;
    if(window.PWA){waited=true;navigator.storage?.persist?.();onchange();return} // version écran d'accueil : tout reste sur le téléphone
    addEventListener('online',flush);
    setTimeout(()=>{if(!live()&&!waited){waited=true;warn='Sauvegarde en ligne injoignable : scores gardés sur cet appareil';onchange()}},10000);
    try{db=await window.claude?.use?.('db')}catch{}
    if(!db){waited=true;warn='Scores gardés uniquement sur cet appareil';onchange();return}
    for(const k of['players','games'])db.collection(k).onSnapshot(s=>{
      const m={};for(const d of s.docs){m[d.id]=d.data();if(!d.metadata.hasPendingWrites&&!s.metadata.fromCache)conf[k+'/'+d.id]=m[d.id].rev||0}
      if(s.metadata.fromCache&&!s.size)return;
      remote[k]=m;
      if(!s.metadata.fromCache){seen[k]=true;if(live()){if(!Object.keys(pend).length)warn='';LS.set('cache',remote);flush()}}
      onchange()},()=>{waited=true;warn='Connexion perdue : scores gardés sur cet appareil. Rouvre la page pour synchroniser.';onchange()});
  }
  return{start,ready:()=>!!cache||live()||waited||Object.keys(pend).length>0,warn:()=>warn,
    players:()=>map('players'),games:()=>Object.values(map('games')),
    save(k,o){put(k,JSON.parse(JSON.stringify({...o,rev:(o.rev||0)+1})))},
    del(k,id){put(k,{id,del:true})}}
})();
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
