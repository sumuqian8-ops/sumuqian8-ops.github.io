/* ===== 修真江湖 · RPG 扩展（单机模拟） =====
   依赖 app.js 的全局：getBirth/saveBirth/getCult/setCult/newCult/applyRealmUp/
   REALMS/REALM_EXP/REALM_AT/compute/rootOf/cultSpeed/showToast/esc/mulberry32/hashStr/todayStr
*/
const K_RPG = "mingge_rpg";
const K_ENTERED = "mingge_entered";

function el(id){ return document.getElementById(id); }
function getRpg(){ try{ return JSON.parse(localStorage.getItem(K_RPG)); }catch(e){ return null; } }
function setRpg(o){ localStorage.setItem(K_RPG, JSON.stringify(o)); }
function ensureRpg(){
  const b=getBirth();
  let r=getRpg();
  if(!r || r.birth!==b){
    r = { birth:b, stones:30, lastStipend:0, welcomeGiven:false,
          invitedBy: r && r.invitedBy ? r.invitedBy : null,
          myCode: r && r.myCode ? r.myCode : null,
          cave:{ plots:[{seed:null,plantedAt:0},{seed:null,plantedAt:0},{seed:null,plantedAt:0}] },
          sect:{ id:null, contrib:0, master:null, lastTask:0 },
          mate:{ id:null, bond:0, lastBond:0 },
          pet:{ id:null, growth:0, inscriptions:[] },
          chat:[] };
    if(!r.myCode) r.myCode = (b ? hashStr(b).toString(36).toUpperCase().slice(0,6) : ("X"+Math.random().toString(36).slice(2,7).toUpperCase()));
    // 经邀请链接进入、但当时尚未推演生日者，待生日录入后补发迎新礼包（避免递归，直接改值）
    if(r.invitedBy && !r.welcomeGiven && b){ r.welcomeGiven=true; r.stones=(r.stones||0)+30; }
    setRpg(r);
  }
  return r;
}
function grantStones(n){
  const r=ensureRpg(); r.stones=Math.max(0, Math.round((r.stones||0)+n)); setRpg(r); renderStones();
  return r.stones;
}
function grantExp(n){
  const b=getBirth(); if(!b) return false;
  let st=getCult(); if(!st||st.birth!==b) st=newCult(b);
  const before=st.realmIdx; st.exp+=n; applyRealmUp(st); setCult(st);
  if(typeof renderCult==="function") renderCult();
  return st.realmIdx>before;
}
function realmIdx(){ const st=getCult(); return st?st.realmIdx:0; }
function renderStones(){
  const bar=el("stoneBar"); if(!bar) return;
  const r=getRpg(); bar.textContent = "灵石 " + (r? (r.stones||0) : 0);
}

/* ---------- 加成聚合（影响江湖养成产出） ---------- */
function rpgBonus(){
  const r=ensureRpg();
  const b={ speedPct:0, stonePct:0, dropPct:0, cpPct:0, defPct:0, petGrowthPct:0, stipendPct:0 };
  if(r.sect && r.sect.id){
    const s=SECTS.find(x=>x.id===r.sect.id); if(s&&s.bonus){ b[s.bonus.type+"Pct"]=(b[s.bonus.type+"Pct"]||0)+s.bonus.val*100; }
    if(r.sect.master) b.stonePct += 5; // 拜师额外灵石
  }
  if(r.mate && r.mate.id){ b.speedPct += Math.min(8, (r.mate.bond||0)*0.08); }
  if(r.pet && r.pet.id){
    b.petGrowthPct += 20;
    (r.pet.inscriptions||[]).forEach(iid=>{ const ins=INSCRIPTIONS.find(x=>x.id===iid); if(ins){ b[ins.effect.type+"Pct"]=(b[ins.effect.type+"Pct"]||0)+ins.effect.val*100; } });
  }
  return b;
}

/* ============ 落地介绍页 ============ */
function parseInvite(){
  try{ const p=new URLSearchParams(location.search); return (p.get("invite")||"").trim().toUpperCase(); }catch(e){ return ""; }
}
function initLanding(){
  const entered = localStorage.getItem(K_ENTERED)==="1";
  const landing=el("landing");
  const invite = parseInvite();
  const r=ensureRpg();
  // 引荐处理
  if(invite && invite!==r.myCode && !r.welcomeGiven && getBirth()){
    r.invitedBy = invite; r.welcomeGiven = true; setRpg(r);
    grantStones(30);
    const iv=el("landInvite");
    if(iv){ iv.classList.remove("hidden"); iv.innerHTML = "🪷 由引荐码 <b>"+esc(invite)+"</b> 引你入道，获迎新礼包 <b>灵石 +30</b>。"; }
  }
  // 分享链接
  const myCode=r.myCode;
  const base = location.origin + location.pathname;
  const shareUrl = base + "?invite=" + myCode;
  const sl=el("landShareLink"); if(sl) sl.value=shareUrl;
  const meInv=el("meInvite"); if(meInv) renderMeInvite(shareUrl, myCode);
  // 进入
  const enter=()=>{ localStorage.setItem(K_ENTERED,"1"); if(landing) landing.style.display="none"; renderStones(); renderMeInvite(shareUrl, myCode); };
  const eb=el("landEnter"); if(eb) eb.addEventListener("click", enter);
  const lb=el("landLater"); if(lb) lb.addEventListener("click", enter);
  const cp=el("landCopy"); if(cp) cp.addEventListener("click", ()=>{ copyText(shareUrl); showToast("引荐帖已复制"); });
  // 功能卡跳转
  document.querySelectorAll(".land-feat").forEach(card=>{
    card.addEventListener("click", ()=>{
      enter();
      const go=card.dataset.go, sub=card.dataset.sub;
      if(typeof switchTab==="function") switchTab(go);
      if(sub && typeof switchRpgView==="function") switchRpgView(sub);
      window.scrollTo(0,0);
    });
  });
  if(entered && landing) landing.style.display="none";
}
function copyText(t){
  if(navigator.clipboard && navigator.clipboard.writeText){ navigator.clipboard.writeText(t).catch(()=>{}); }
  const ta=document.createElement("textarea"); ta.value=t; document.body.appendChild(ta); ta.select();
  try{ document.execCommand("copy"); }catch(e){} document.body.removeChild(ta);
}
function renderMeInvite(shareUrl, myCode){
  const meInv=el("meInvite"); if(!meInv) return;
  if(!shareUrl){ const r=ensureRpg(); const base=location.origin+location.pathname; shareUrl=base+"?invite="+r.myCode; myCode=r.myCode; }
  meInv.innerHTML =
    '<div class="field-label">我的引荐帖</div>'+
    '<p class="hint">把链接发到群里，有缘人点开即入道。纯前端无法跨设备追踪，但可凭此彰显你的道号。</p>'+
    '<div class="share-row"><input id="meShareLink" class="j-input" readonly value="'+esc(shareUrl)+'">'+
    '<button id="meCopy" class="btn-primary sm">复制</button></div>'+
    '<p class="hint">你的引荐码：<b>'+esc(myCode)+'</b></p>';
  const cp=el("meCopy"); if(cp) cp.addEventListener("click", ()=>{ copyText(shareUrl); showToast("引荐帖已复制"); });
}

/* ============ 修炼页 · 子导航 ============ */
let curView="daotu";
function switchRpgView(view){
  curView=view;
  const main=el("cultMain");
  document.querySelectorAll(".rpg-view").forEach(v=> v.classList.add("hidden"));
  document.querySelectorAll(".rpg-pill").forEach(p=> p.classList.toggle("active", p.dataset.view===view));
  if(view==="daotu"){ if(main) main.classList.remove("hidden"); }
  else {
    if(main) main.classList.add("hidden");
    const v=el("rpgView-"+view); if(v) v.classList.remove("hidden");
    if(view==="cave") renderCave();
    else if(view==="sect") renderSect();
    else if(view==="mate") renderMate();
    else if(view==="pet") renderPet();
    else if(view==="shen") renderShen();
  }
}
function renderRpgModules(){
  renderStones();
  renderMeInvite();
  switchRpgView("daotu");
}

/* ============ 神庭日俸 ============ */
function dayKey(t){ const d=new Date(t); return d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate(); }
function renderShen(){
  const v=el("rpgView-shen"); if(!v) return;
  const b=getBirth();
  if(!b){ v.innerHTML='<div class="j-empty">先去「命格」页输入生日，登记道籍，方可领神庭日俸。</div>'; return; }
  const r=ensureRpg();
  const bon=rpgBonus();
  const stipend = Math.round((10 + realmIdx()*5) * (1 + (bon.stipendPct||0)/100));
  const claimed = dayKey(Date.now())===dayKey(r.lastStipend);
  v.innerHTML =
    '<div class="card-panel"><div class="field-label">神庭 · 外修日俸</div>'+
    '<p class="hint">登记即入神庭外修，每日可领日俸下品灵石。'+(bon.stipendPct?('（天机阁加成 +'+Math.round(bon.stipendPct)+'%）'):'')+'</p>'+
    '<div class="shen-row"><span>今日日俸</span><b>灵石 +'+stipend+'</b></div>'+
    (claimed
      ? '<button class="btn-primary" disabled>今日已领</button>'
      : '<button class="btn-gold" id="shenClaim">领取日俸</button>')+
    '</div>'+
    '<div class="card-panel"><div class="field-label">当前江湖加成</div><div class="bonus-list" id="bonusList"></div></div>';
  const bl=el("bonusList"); if(bl) bl.innerHTML = bonusHtml();
  const cb=el("shenClaim"); if(cb) cb.addEventListener("click", ()=>{
    const rr=ensureRpg(); rr.lastStipend=Date.now(); setRpg(rr);
    grantStones(stipend); showToast("领得神庭日俸 灵石 +"+stipend);
    renderShen(); renderStones();
  });
}
function bonusHtml(){
  const bon=rpgBonus();
  const rows=[];
  if(bon.speedPct) rows.push(["修炼速度", "+"+bon.speedPct.toFixed(1)+"%"]);
  if(bon.stonePct) rows.push(["灵石收益", "+"+bon.stonePct.toFixed(0)+"%"]);
  if(bon.dropPct) rows.push(["斗法掉落", "+"+bon.dropPct.toFixed(0)+"%"]);
  if(bon.cpPct) rows.push(["战力", "+"+bon.cpPct.toFixed(0)+"%"]);
  if(bon.defPct) rows.push(["防御", "+"+bon.defPct.toFixed(0)+"%"]);
  if(bon.petGrowthPct) rows.push(["灵宠成长", "+"+bon.petGrowthPct.toFixed(0)+"%"]);
  if(!rows.length) return '<p class="hint">尚未拜宗门、结道侣、收灵宠——去各模块经营，增益自现。</p>';
  return rows.map(r=>'<div class="bl-row"><span>'+r[0]+'</span><b>'+r[1]+'</b></div>').join("");
}

/* ============ 洞府灵田 ============ */
const CAVE_SEEDS = [
  {id:"lingcao", name:"灵草种", cost:0,  growMs:3*60*1000,       yield:{type:"bag", name:"灵草"}},
  {id:"linggu",  name:"灵谷种", cost:6,  growMs:5*60*1000,       yield:{type:"stone", val:12}},
  {id:"juling",  name:"聚灵花种", cost:15, growMs:8*60*1000,     yield:{type:"exp", val:35}}
];
function renderCave(){
  const v=el("rpgView-cave"); if(!v) return;
  const b=getBirth();
  if(!b){ v.innerHTML='<div class="j-empty">先去「命格」页输入生日，开启你的洞府灵田。</div>'; return; }
  const r=ensureRpg();
  let plotsHtml = r.cave.plots.map((p,i)=>{
    if(!p.seed){
      const opts=CAVE_SEEDS.map(s=> '<option value="'+s.id+'">'+s.name+(s.cost?('（灵石'+s.cost+'）'):'（免费）')+'</option>').join("");
      return '<div class="plot empty"><div class="plot-no">灵田 '+(i+1)+'</div>'+
        '<select class="plot-seed" data-i="'+i+'">'+opts+'</select>'+
        '<button class="btn-primary sm plot-plant" data-i="'+i+'">播种</button></div>';
    } else {
      const seed=CAVE_SEEDS.find(s=>s.id===p.seed);
      const remain = p.plantedAt + seed.growMs - Date.now();
      const pct = Math.max(0, Math.min(100, Math.floor((1 - remain/seed.growMs)*100)));
      const ready = remain<=0;
      const rushCost = ready?0:Math.max(1, Math.ceil((remain/seed.growMs)*seed.cost*1.5)+1);
      return '<div class="plot growing">'+
        '<div class="plot-no">灵田 '+(i+1)+' · '+esc(seed.name)+'</div>'+
        '<div class="xp-bar"><div class="xp-fill" style="width:'+pct+'%"></div></div>'+
        '<div class="plot-info">'+(ready?'已可采收':('生长中 · 约 '+Math.ceil(remain/1000)+' 秒'))+'</div>'+
        (ready
          ? '<button class="btn-gold sm plot-harvest" data-i="'+i+'">采收</button>'
          : '<button class="btn-primary sm plot-rush" data-i="'+i+'" data-cost="'+rushCost+'">催熟（灵石'+rushCost+'）</button>')+
        '</div>';
    }
  }).join("");
  v.innerHTML =
    '<div class="card-panel"><div class="field-label">洞府 · 灵田</div>'+
    '<p class="hint">辟一方洞府，播种灵草灵谷，闲时采收以补修为灵石。可花灵石催熟。</p>'+
    '<div class="plot-grid">'+plotsHtml+'</div></div>';
  v.querySelectorAll(".plot-plant").forEach(btn=> btn.addEventListener("click", ()=>{
    const i=+btn.dataset.i; const sel=v.querySelector('.plot-seed[data-i="'+i+'"]'); const sid=sel.value;
    const seed=CAVE_SEEDS.find(s=>s.id===sid); const rr=ensureRpg();
    if((rr.stones||0) < seed.cost){ showToast("灵石不足，需 "+seed.cost); return; }
    grantStones(-seed.cost); rr.cave.plots[i]={seed:sid, plantedAt:Date.now()}; setRpg(rr);
    showToast("已播下 "+seed.name); renderCave(); renderStones();
  }));
  v.querySelectorAll(".plot-harvest").forEach(btn=> btn.addEventListener("click", ()=>{
    const i=+btn.dataset.i; const rr=ensureRpg(); const p=rr.cave.plots[i]; const seed=CAVE_SEEDS.find(s=>s.id===p.seed);
    const y=seed.yield;
    if(y.type==="bag"){ const st=getCult()||newCult(getBirth()); if(!st.bag.includes(y.name)) st.bag.push(y.name); setCult(st); if(typeof renderCult==="function") renderCult(); showToast("采收得 "+y.name); }
    else if(y.type==="stone"){ grantStones(y.val); showToast("采收得 灵石 +"+y.val); }
    else if(y.type==="exp"){ const up=grantExp(y.val); showToast("采收得 修为 +"+y.val+(up?" ｜ 破境！":"")); }
    rr.cave.plots[i]={seed:null, plantedAt:0}; setRpg(rr); renderCave(); renderStones();
  }));
  v.querySelectorAll(".plot-rush").forEach(btn=> btn.addEventListener("click", ()=>{
    const i=+btn.dataset.i; const cost=+btn.dataset.cost; const rr=ensureRpg();
    if((rr.stones||0) < cost){ showToast("灵石不足，需 "+cost); return; }
    grantStones(-cost); rr.cave.plots[i].plantedAt = Date.now() - CAVE_SEEDS.find(s=>s.id===rr.cave.plots[i].seed).growMs; setRpg(rr);
    showToast("催熟成功"); renderCave(); renderStones();
  }));
}

/* ============ 宗门师徒 ============ */
const SECTS = [
  {id:"jiuxiao", name:"九霄宗", desc:"正道魁首，修炼体系最全。", bonus:{type:"speed", val:0.05, txt:"修炼速度 +5%"}},
  {id:"danding", name:"丹鼎阁", desc:"丹道圣地，灵草充裕。",   bonus:{type:"drop",  val:0.10, txt:"斗法掉落 +10%"}},
  {id:"qishen",  name:"器神宗", desc:"炼器无双，法器锋锐。",   bonus:{type:"cp",    val:0.10, txt:"战力 +10%"}},
  {id:"yushou",  name:"御兽谷", desc:"灵宠之乡，万兽来朝。",   bonus:{type:"pet",   val:0.20, txt:"灵宠成长 +20%"}},
  {id:"tianji",  name:"天机阁", desc:"算尽天机，富甲一方。",   bonus:{type:"stipend",val:0.30, txt:"神庭日俸 +30%"}}
];
const ELDERS = ["玄机真人","清虚长老","赤霞仙子","墨尘子"];
function renderSect(){
  const v=el("rpgView-sect"); if(!v) return;
  const b=getBirth();
  if(!b){ v.innerHTML='<div class="j-empty">先去「命格」页输入生日，方可拜入宗门。</div>'; return; }
  const r=ensureRpg();
  const cards = SECTS.map(s=>{
    const joined = r.sect.id===s.id;
    return '<div class="sect-card'+(joined?' joined':'')+'"><b>'+s.name+'</b><span>'+s.desc+'</span>'+
      '<i class="sect-bonus">'+s.bonus.txt+'</i>'+
      (joined?'<span class="sect-on">已入门</span>':'<button class="btn-primary sm sect-join" data-id="'+s.id+'">拜入</button>')+'</div>';
  }).join("");
  const taskReady = dayKey(Date.now())!==dayKey(r.sect.lastTask);
  const taskReward = 10 + realmIdx()*3 + (r.sect.master?5:0);
  const masterName = r.sect.master ? ELDERS[ELDERS.indexOf(r.sect.master)] : null;
  v.innerHTML =
    '<div class="card-panel"><div class="field-label">宗门</div>'+
    '<p class="hint">拜入宗门得专属加成；完成宗门任务积贡献，可向宗门兑换；亦可拜长老为师，得额外灵石。</p>'+
    '<div class="sect-grid">'+cards+'</div></div>'+
    '<div class="card-panel"><div class="field-label">宗门任务 · 贡献 '+r.sect.contrib+'</div>'+
    '<p class="hint">贡献可用于兑换灵石、功法残卷或修为。</p>'+
    (taskReady
      ? '<button class="btn-gold" id="sectTask">完成宗门任务（贡献 +'+ (8+realmIdx()*2) +' · 灵石 +'+taskReward+'）</button>'
      : '<button class="btn-primary" disabled>今日任务已完成</button>')+
    '<div class="sect-ex"><button class="btn-primary sm" id="exStone">贡献 20 → 灵石 30</button>'+
    '<button class="btn-primary sm" id="exExp">贡献 30 → 修为 50</button>'+
    '<button class="btn-primary sm" id="exJuan">贡献 40 → 功法残卷</button></div></div>'+
    '<div class="card-panel"><div class="field-label">师徒</div>'+
    (masterName
      ? '<p>已拜 <b>'+esc(masterName)+'</b> 为师，完成任务额外得灵石。</p><button class="btn-danger sm" id="masterLeave">逐出师门</button>'
      : '<p class="hint">尚未拜师。拜师可得长老庇佑，任务灵石 +5。</p><button class="btn-gold sm" id="masterJoin">拜入长老门下</button>')+
    '</div>';
  v.querySelectorAll(".sect-join").forEach(btn=> btn.addEventListener("click", ()=>{
    const rr=ensureRpg(); rr.sect.id=btn.dataset.id; setRpg(rr); showToast("已拜入 "+SECTS.find(s=>s.id===btn.dataset.id).name); renderSect();
  }));
  const tb=el("sectTask"); if(tb) tb.addEventListener("click", ()=>{
    const rr=ensureRpg(); rr.sect.lastTask=Date.now(); rr.sect.contrib += 8+realmIdx()*2; setRpg(rr);
    grantStones(taskReward); showToast("宗门任务完成，贡献 +"+(8+realmIdx()*2)+" 灵石 +"+taskReward); renderSect(); renderStones();
  });
  const es=el("exStone"); if(es) es.addEventListener("click", ()=>{ const rr=ensureRpg(); if(rr.sect.contrib<20){showToast("贡献不足 20");return;} rr.sect.contrib-=20; setRpg(rr); grantStones(30); showToast("兑换 灵石 +30"); renderSect(); renderStones(); });
  const ee=el("exExp"); if(ee) ee.addEventListener("click", ()=>{ const rr=ensureRpg(); if(rr.sect.contrib<30){showToast("贡献不足 30");return;} rr.sect.contrib-=30; setRpg(rr); const up=grantExp(50); showToast("兑换 修为 +50"+(up?" ｜ 破境！":"")); renderSect(); });
  const ej=el("exJuan"); if(ej) ej.addEventListener("click", ()=>{ const rr=ensureRpg(); if(rr.sect.contrib<40){showToast("贡献不足 40");return;} rr.sect.contrib-=40; setRpg(rr); const st=getCult()||newCult(getBirth()); const name="「玄天诀」残卷"; if(!st.bag.includes(name)) st.bag.push(name); setCult(st); if(typeof renderCult==="function") renderCult(); showToast("兑换 "+name); renderSect(); });
  const mj=el("masterJoin"); if(mj) mj.addEventListener("click", ()=>{ const rr=ensureRpg(); rr.sect.master=ELDERS[Math.floor(Math.random()*ELDERS.length)]; setRpg(rr); showToast("已拜 "+ELDERS[ELDERS.indexOf(rr.sect.master)]+" 为师"); renderSect(); });
  const ml=el("masterLeave"); if(ml) ml.addEventListener("click", ()=>{ const rr=ensureRpg(); rr.sect.master=null; setRpg(rr); showToast("已离开师门"); renderSect(); });
}

/* ============ 道侣同修 ============ */
const MATES = [
  {id:"qingluan", name:"青鸾仙子", desc:"冰心玉骨，剑修奇才。", bonus:"修炼速度随羁绊提升"},
  {id:"baixian",  name:"白仙",     desc:"温润如玉，丹道大家。", bonus:"双修回春，修为更丰"},
  {id:"moyun",    name:"墨云",     desc:"潇洒不羁，符箓宗师。", bonus:"同修赐灵石"}
];
function renderMate(){
  const v=el("rpgView-mate"); if(!v) return;
  const b=getBirth();
  if(!b){ v.innerHTML='<div class="j-empty">先去「命格」页输入生日，方可结交道侣。</div>'; return; }
  const r=ensureRpg();
  if(!r.mate.id){
    const cards=MATES.map(m=>'<div class="mate-card"><b>'+m.name+'</b><span>'+m.desc+'</span><i>'+m.bonus+'</i><button class="btn-gold sm mate-pick" data-id="'+m.id+'">结为道侣</button></div>').join("");
    v.innerHTML='<div class="card-panel"><div class="field-label">道侣</div><p class="hint">择一人与你同修，羁绊愈深，彼此增益愈厚。</p><div class="mate-grid">'+cards+'</div></div>';
    v.querySelectorAll(".mate-pick").forEach(btn=> btn.addEventListener("click", ()=>{ const rr=ensureRpg(); rr.mate.id=btn.dataset.id; rr.mate.bond=10; setRpg(rr); showToast("与 "+MATES.find(m=>m.id===btn.dataset.id).name+" 结为道侣"); renderMate(); }));
    return;
  }
  const m=MATES.find(x=>x.id===r.mate.id);
  const bond=r.mate.bond||0;
  const cd = Date.now()-r.mate.lastBond < 60000;
  const speed=Math.min(8, bond*0.08).toFixed(1);
  v.innerHTML =
    '<div class="card-panel"><div class="field-label">道侣 · '+esc(m.name)+'</div>'+
    '<p class="hint">'+m.desc+'</p>'+
    '<div class="mate-bond">羁绊 <b>'+bond+'</b> / 100 · 修炼速度 +'+speed+'%</div>'+
    '<div class="xp-bar"><div class="xp-fill" style="width:'+bond+'%"></div></div>'+
    (cd?'<button class="btn-primary" disabled>双修冷却中…</button>':'<button class="btn-gold" id="mateBond">双修（耗 10 灵石，羁绊 +6，修为 +20）</button>')+
    '<button class="btn-danger sm" id="mateLeave">解除道侣</button></div>';
  const bb=el("mateBond"); if(bb) bb.addEventListener("click", ()=>{ const rr=ensureRpg(); if((rr.stones||0)<10){showToast("灵石不足 10");return;} grantStones(-10); rr.mate.lastBond=Date.now(); rr.mate.bond=Math.min(100, (rr.mate.bond||0)+6); setRpg(rr); const up=grantExp(20); showToast("双修愉悦，羁绊 +6 修为 +20"+(up?" ｜ 破境！":"")); renderMate(); renderStones(); });
  const bl=el("mateLeave"); if(bl) bl.addEventListener("click", ()=>{ const rr=ensureRpg(); rr.mate={id:null,bond:0,lastBond:0}; setRpg(rr); showToast("已解除道侣"); renderMate(); });
}

/* ============ 灵宠铭文 ============ */
const PETS = [
  {id:"baihu",   name:"雪团（白虎幼崽）", elem:"金", desc:"肃杀之姿，越战越强。"},
  {id:"qinglong",name:"小青龙",           elem:"木", desc:"生生不息，回春有方。"},
  {id:"zhuque",  name:"丹羽（朱雀雏）",   elem:"火", desc:"炽羽焚天，爆发无双。"}
];
const INSCRIPTIONS = [
  {id:"atk", name:"攻伐铭文", cost:20, effect:{type:"cp",   val:0.08}},
  {id:"def", name:"守护铭文", cost:20, effect:{type:"def",  val:0.08}},
  {id:"spd", name:"疾风铭文", cost:25, effect:{type:"speed",val:0.06}},
  {id:"ling",name:"聚灵铭文", cost:30, effect:{type:"stone",val:0.10}}
];
function renderPet(){
  const v=el("rpgView-pet"); if(!v) return;
  const b=getBirth();
  if(!b){ v.innerHTML='<div class="j-empty">先去「命格」页输入生日，方可收灵宠。</div>'; return; }
  const r=ensureRpg();
  if(!r.pet.id){
    const cards=PETS.map(p=>'<div class="pet-card"><b>'+p.name+'</b><span>'+p.elem+'系 · '+p.desc+'</span><button class="btn-gold sm pet-pick" data-id="'+p.id+'">收为灵宠</button></div>').join("");
    v.innerHTML='<div class="card-panel"><div class="field-label">灵宠</div><p class="hint">收一只灵宠相伴，随你修为成长；铭文铸灵可添攻防速灵之益。</p><div class="pet-grid">'+cards+'</div></div>';
    v.querySelectorAll(".pet-pick").forEach(btn=> btn.addEventListener("click", ()=>{ const rr=ensureRpg(); rr.pet.id=btn.dataset.id; rr.pet.growth=0; rr.pet.inscriptions=[]; setRpg(rr); showToast("收得 "+PETS.find(p=>p.id===btn.dataset.id).name); renderPet(); }));
    return;
  }
  const p=PETS.find(x=>x.id===r.pet.id);
  const growth=r.pet.growth||0;
  const ins=r.pet.inscriptions||[];
  const avail=INSCRIPTIONS.filter(i=>!ins.includes(i.id));
  const insHtml = ins.map(iid=>{ const i=INSCRIPTIONS.find(x=>x.id===iid); return '<span class="ins-chip">'+i.name+'（'+(i.effect.type==="speed"?"修炼速度":i.effect.type==="cp"?"战力":i.effect.type==="def"?"防御":"灵石")+' +'+(i.effect.val*100)+'%）</span>'; }).join("") || '<span class="hint">尚未铭文</span>';
  v.innerHTML =
    '<div class="card-panel"><div class="field-label">灵宠 · '+esc(p.name)+'</div>'+
    '<p class="hint">'+p.elem+'系 · '+p.desc+'</p>'+
    '<div class="pet-grow">成长 <b>'+growth+'</b> · 御兽谷加成下成长更快</div>'+
    '<div class="xp-bar"><div class="xp-fill" style="width:'+Math.min(100,growth)+'%"></div></div>'+
    '<button class="btn-gold sm" id="petFeed">饲喂（耗 8 灵石，成长 +5）</button>'+
    '<button class="btn-danger sm" id="petLeave">放归山林</button></div>'+
    '<div class="card-panel"><div class="field-label">铭文铸灵</div><div class="ins-list">'+insHtml+'</div>'+
    (avail.length?('<div class="ins-shop">'+avail.map(i=>'<button class="btn-primary sm ins-buy" data-id="'+i.id+'">'+i.name+'（灵石'+i.cost+'）</button>').join("")+'</div>'):'<p class="hint">铭文已铸满。</p>')+
    '</div>';
  const fb=el("petFeed"); if(fb) fb.addEventListener("click", ()=>{ const rr=ensureRpg(); if((rr.stones||0)<8){showToast("灵石不足 8");return;} grantStones(-8); rr.pet.growth=Math.min(100,(rr.pet.growth||0)+5); setRpg(rr); showToast("灵宠成长 +5"); renderPet(); renderStones(); });
  const lb=el("petLeave"); if(lb) lb.addEventListener("click", ()=>{ const rr=ensureRpg(); rr.pet={id:null,growth:0,inscriptions:[]}; setRpg(rr); showToast("灵宠已放归"); renderPet(); });
  v.querySelectorAll(".ins-buy").forEach(btn=> btn.addEventListener("click", ()=>{ const rr=ensureRpg(); const i=INSCRIPTIONS.find(x=>x.id===btn.dataset.id); if((rr.stones||0)<i.cost){showToast("灵石不足 "+i.cost);return;} if((rr.pet.inscriptions||[]).includes(i.id)) return; grantStones(-i.cost); rr.pet.inscriptions=rr.pet.inscriptions||[]; rr.pet.inscriptions.push(i.id); setRpg(rr); showToast("铭文「"+i.name+"」铸成"); renderPet(); renderStones(); }));
}

/* ============ 坊市 ============ */
const MARKET_ITEMS = [
  {id:"lingcao", name:"灵草",   base:8},
  {id:"huichun",name:"回春丹", base:18},
  {id:"ruijin",  name:"锐金戈", base:30},
  {id:"xuanjia", name:"玄甲符", base:26},
  {id:"canjuan", name:"功法残卷", base:40}
];
function marketBuyCost(it){ return Math.round(it.base*(1+realmIdx()*0.15)); }
function marketSellPrice(name){ const it=MARKET_ITEMS.find(x=>x.name===name); const base=it?it.base:6; return Math.max(1, Math.round(base*0.8*(1+realmIdx()*0.1))); }
function renderMarket(){
  const w=el("marketWrap"); if(!w) return;
  const b=getBirth();
  if(!b){ w.innerHTML='<div class="j-empty">先去「命格」页输入生日，方能交易灵材。</div>'; return; }
  const r=ensureRpg();
  const buy = MARKET_ITEMS.map(it=>{ const c=marketBuyCost(it); return '<div class="mk-item"><b>'+it.name+'</b><span>灵石 '+c+'</span><button class="btn-primary sm mk-buy" data-id="'+it.id+'">收购</button></div>'; }).join("");
  const st=getCult()||newCult(b); const bag=st.bag||[];
  const sell = bag.length ? bag.map((nm,i)=>'<div class="mk-item"><b>'+esc(nm)+'</b><span>售 灵石 '+marketSellPrice(nm)+'</span><button class="btn-gold sm mk-sell" data-i="'+i+'">摆摊</button></div>').join("") : '<p class="hint">行囊空空，先去斗妖兽或洞府采收吧。</p>';
  w.innerHTML =
    '<div class="card-panel"><div class="field-label">行商 · 收购</div><div class="mk-list">'+buy+'</div></div>'+
    '<div class="card-panel"><div class="field-label">你的摊铺 · 行囊出售</div><div class="mk-list">'+sell+'</div></div>'+
    '<p class="hint">收购所得灵材入你行囊；摆摊即被路过的修士买走，灵石落袋。价随境界浮动。</p>';
  w.querySelectorAll(".mk-buy").forEach(btn=> btn.addEventListener("click", ()=>{ const it=MARKET_ITEMS.find(x=>x.id===btn.dataset.id); const c=marketBuyCost(it); const rr=ensureRpg(); if((rr.stones||0)<c){showToast("灵石不足 "+c);return;} grantStones(-c); const s=getCult()||newCult(b); if(!s.bag.includes(it.name)) s.bag.push(it.name); setCult(s); if(typeof renderCult==="function") renderCult(); showToast("购入 "+it.name); renderMarket(); renderStones(); }));
  w.querySelectorAll(".mk-sell").forEach(btn=> btn.addEventListener("click", ()=>{ const i=+btn.dataset.i; const s=getCult()||newCult(b); const nm=s.bag[i]; if(!nm) return; const price=marketSellPrice(nm); s.bag.splice(i,1); setCult(s); grantStones(price); if(typeof renderCult==="function") renderCult(); showToast("售出 "+nm+" 得 灵石 +"+price); renderMarket(); renderStones(); }));
}

/* ============ 世界论道（单机模拟） ============ */
const CHAT_NPC = ["青云散人","落霞仙子","北荒老樵","九霄说书人","丹房小学徒"];
const CHAT_SEED = [
  {who:"九霄说书人", txt:"听闻近日灵渊余烬又动了，青云镇外的妖患怕是多了几分。"},
  {who:"丹房小学徒", txt:"新炼的回春丹火候总差一线，求教各位前辈。"},
  {who:"北荒老樵", txt:"北荒苦寒，却最养剑心。少年人，莫惜远征。"},
  {who:"落霞仙子", txt:"今日落霞崖的晚霞，倒是适宜打坐吐纳。"}
];
const ELDER_REPLIES = [
  "道法自然，循序渐进便是。欲速则不达。",
  "灵根既定，道途自开；勤修不辍，何愁不成？",
  "放下执念，方见本来。你所求者，或许已在眼前。",
  "修行一道，贵在诚与恒。今日的你，已胜昨日。"
];
function renderChat(){
  const w=el("chatWrap"); if(!w) return;
  const r=ensureRpg();
  if(!r.chat || !r.chat.length){
    r.chat = CHAT_SEED.map((c,i)=>({who:c.who, txt:c.txt, t:Date.now()-(CHAT_SEED.length-i)*60000, me:false}));
    setRpg(r);
  }
  const list = r.chat.map(m=> '<div class="chat-line'+(m.me?' me':'')+'"><span class="chat-who">'+(m.me?'我':esc(m.who))+'</span><span class="chat-txt">'+esc(m.txt)+'</span></div>').join("");
  w.innerHTML =
    '<div class="chat-box" id="chatBox">'+list+'</div>'+
    '<div class="chat-input"><input id="chatMsg" class="j-input" placeholder="说点什么…（仅存本机）" maxlength="60">'+
    '<button class="btn-primary sm" id="chatSend">发言</button></div>'+
    '<button class="btn-gold sm" id="chatAsk">向长老问道</button>'+
    '<p class="hint">本聊天为单机模拟，NPC 言论皆为脚本，仅供氛围。你的发言只存在这台设备。</p>';
  const box=el("chatBox"); if(box) box.scrollTop=box.scrollHeight;
  const send=()=>{ const inp=el("chatMsg"); const t=inp.value.trim(); if(!t) return; const rr=ensureRpg(); rr.chat.push({who:"我", txt:t, t:Date.now(), me:true}); setRpg(rr); inp.value=""; renderChat(); };
  const sb=el("chatSend"); if(sb) sb.addEventListener("click", send);
  const inp=el("chatMsg"); if(inp) inp.addEventListener("keydown", e=>{ if(e.key==="Enter") send(); });
  const ab=el("chatAsk"); if(ab) ab.addEventListener("click", ()=>{ const rr=ensureRpg(); const elder=ELDERS[Math.floor(Math.random()*ELDERS.length)]; rr.chat.push({who:elder, txt:ELDER_REPLIES[Math.floor(Math.random()*ELDER_REPLIES.length)], t:Date.now(), me:false}); setRpg(rr); renderChat(); });
}

/* ============ 初始化接线 ============ */
document.addEventListener("DOMContentLoaded", ()=>{
  initLanding();
  const nav=el("rpgNav"); if(nav) nav.querySelectorAll(".rpg-pill").forEach(p=> p.addEventListener("click", ()=> switchRpgView(p.dataset.view)));
  // 顶部标签：修炼/坊市/论道 渲染对应模块
  document.querySelectorAll('.tab[data-tab="cult"]').forEach(t=> t.addEventListener("click", ()=> setTimeout(renderRpgModules,0)));
  document.querySelectorAll('.tab[data-tab="market"]').forEach(t=> t.addEventListener("click", ()=> setTimeout(renderMarket,0)));
  document.querySelectorAll('.tab[data-tab="chat"]').forEach(t=> t.addEventListener("click", ()=> setTimeout(renderChat,0)));
  renderStones();
});
