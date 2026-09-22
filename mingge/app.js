/* ===== 命格簿 · 生辰灵根 统一站 ===== */
const GAN = ["甲","乙","丙","丁","戊","己","庚","辛","壬","癸"];
const ZHI = ["子","丑","寅","卯","辰","巳","午","未","申","酉","戌","亥"];
const SHENGXIAO = ["鼠","牛","虎","兔","龙","蛇","马","羊","猴","鸡","狗","猪"];
const YANG_XIAO = new Set(["鼠","虎","龙","马","猴","狗"]);
const WUXING_GAN = {0:"木",1:"木",2:"火",3:"火",4:"土",5:"土",6:"金",7:"金",8:"水",9:"水"};
const WUXING_COLOR = {木:"#3fb6a8",火:"#e0473e",土:"#d4af37",金:"#cfd6dd",水:"#5b7fd4"};
const BEAST = {木:"青龙",火:"朱雀",土:"麒麟",金:"白虎",水:"玄武"};
const SHENG = {木:"火",火:"土",土:"金",金:"水",水:"木"}; // 我生
const KE = {木:"土",土:"水",水:"火",火:"金",金:"木"};       // 我克

const ELEMENT_CHAR = {木:"木",火:"火",土:"土",金:"金",水:"水"};
const ELEMENT_TRAIT = {
  木:"木属生发条达，主疗愈、束缚与生长之术",
  火:"火属炽烈焚天，主爆发、炼化与焚敌之炎",
  土:"土属厚重载物，主防御、丹道与镇封之能",
  金:"金属锋锐肃杀，主剑罡、破甲与斩伐之利",
  水:"水属柔润通玄，主神识、变化与玄冥之渊"
};
const PINJIE = {
  "阳":{short:"天", name:"天灵根", desc:"单属性纯净无杂，百年难遇的修行苗子，引气入体快人一步，同辈中往往是天骄之资。"},
  "阴":{short:"隐", name:"隐灵根", desc:"灵气深藏不露，初年进境迟缓，却根基极深、后劲惊人，是典型的「大器晚成」命格。"}
};
const VARIANT = {
  "实刚":{short:"剑煞", desc:"金戈肃杀，天生杀伐之资，剑修、战修的本命灵根，越战越强。"},
  "实柔":{short:"厚德", desc:"厚土载物，宜丹道、体修、守护之术，能扛能养，团队之盾。"},
  "虚刚":{short:"雷幻", desc:"虚中藏爆，善雷法、风术、幻阵，术法天才，一击千里。"},
  "虚柔":{short:"玄冥", desc:"虚柔生慧，主神识、魂修、辅控，感知通玄，谋定后动。"}
};
const ROAD = {
  "方":{name:"道门正传", desc:"精于阵法、符箓、丹鼎，守序而稳进，最得大宗门青睐。"},
  "圆":{name:"逍遥散修", desc:"长于身法、御兽、旁门左道，自在变通，不喜拘束。"}
};

/* 传统多灵根体系（生辰→灵根天赋） */
const ROOTS = {
  "天灵根":{speed:1.5,  short:"天", desc:"五行归一、纯净无瑕，万中无一的修行真种。引气如鲸吞，进境远超同辈；然根纯者不宜过早涉猎旁门，生活技艺平平。"},
  "单灵根":{speed:1.2,  short:"单", desc:"单一属性精纯，进境顺畅、根基扎实，是宗门争抢的好苗子，于本属功法上颇有天分。"},
  "双灵根":{speed:1.0,  short:"双", desc:"主辅双属性相生，路子宽、兼容强，攻守兼备，却需分心二用，进境中庸。"},
  "伪灵根":{speed:0.8,  short:"伪", desc:"属性相冲，修行滞涩，却因祸得福——于丹、器、阵、符等旁门天赋异禀，越难修越有巧宗。"},
  "杂灵根":{speed:0.75, short:"杂", desc:"五行驳杂，修行最是艰难，却博闻强识，诸般生活技艺皆能上手，是典型的「勤能补拙」。"}
};
const LIFE_TALENT = {
  "实刚":"炼器", "实柔":"炼丹", "虚刚":"阵法", "虚柔":"符箓",
  "方":"御兽", "圆":"灵植"
};
function lifeTalentOf(r, rootType){
  if(rootType==="天灵根") return [];
  const a = LIFE_TALENT[r.season+r.gangRou];
  const b = LIFE_TALENT[r.fangYuan];
  if(rootType==="单灵根" || rootType==="双灵根") return [a];
  if(rootType==="伪灵根") return [a, b];
  return ["炼丹","炼器","阵法","符箓","御兽"]; // 杂灵根：全能
}
const LIFE_CRAFT = {
  "炼丹":{item:"回春丹",   cost:30, succ:0.90, buff:{kind:"heal",   val:0.25, label:"下战每回合回血 +25%"}},
  "炼器":{item:"锐金戈",   cost:30, succ:0.85, buff:{kind:"atk",    val:8,    label:"下战攻击 +8"}},
  "阵法":{item:"困妖阵盘", cost:30, succ:0.85, buff:{kind:"weaken", val:0.22, label:"下战敌攻 -22%"}},
  "符箓":{item:"玄甲符",   cost:30, succ:0.90, buff:{kind:"shield", val:0.20, label:"下战受击减伤 20%"}},
  "御兽":{item:"灵兽之契", cost:30, succ:0.80, buff:{kind:"bonus",  val:0.18, label:"下战伤害 +18%"}},
  "灵植":{item:"凝灵果",   cost:30, succ:0.90, buff:{kind:"heal",   val:0.18, label:"下战每回合回血 +18%"}}
};
function craftLife(key){
  const b=getBirth(); if(!b) return;
  const st=getCult()||newCult(b);
  const [y,m,d]=b.split("-").map(Number); const r=compute(y,m,d);
  const owned=lifeTalentOf(r, r.rootType);
  if(!owned.includes(key)){ showToast("你未习得「"+key+"」技艺"); return; }
  const def=LIFE_CRAFT[key];
  if(st.exp < def.cost){ showToast("修为不足，需 "+def.cost+" 修为方可施为"); return; }
  st.exp -= def.cost; applyRealmUp(st);
  if(Math.random() < def.succ){
    st.bag.push(def.item);
    st.nextLifeBuff = {kind:def.buff.kind, val:def.buff.val, label:def.buff.label, item:def.item};
    showToast("炼成「"+def.item+"」！"+def.buff.label);
  } else {
    showToast(key+" 失手了，材料尽毁……（修为已耗）");
  }
  setCult(st); renderCult();
}
function renderLife(){
  const b=getBirth(); const el=document.getElementById("cultLife"); if(!el) return;
  if(!b){ el.innerHTML=""; return; }
  const [y,m,d]=b.split("-").map(Number); const r=compute(y,m,d);
  const owned=lifeTalentOf(r, r.rootType);
  const st=getCult()||newCult(b);
  if(owned.length===0){
    el.innerHTML='<p class="hint">你是<b style="color:var(--jin)">天灵根</b>，天生道体、修 fastest，不谙生活技艺——专心修炼与斗妖兽便是。其余灵根各有生活天赋，可在此炼制增益。</p>';
    return;
  }
  let html='<div class="life-list">';
  owned.forEach(k=>{
    const def=LIFE_CRAFT[k];
    html+=`<div class="life-item"><div class="li-info"><b>${k}</b><span class="li-sub">耗 ${def.cost} 修为 · 成则得「${def.item}」</span></div>`+
      `<button class="li-craft" data-key="${k}">炼制</button></div>`;
  });
  html+='</div>';
  if(st.nextLifeBuff){
    html+='<div class="life-buff">已备「'+esc(st.nextLifeBuff.item)+'」：'+st.nextLifeBuff.label+'（下战生效，战后消失）</div>';
  }
  el.innerHTML=html;
  el.querySelectorAll(".li-craft").forEach(btn=> btn.addEventListener("click",()=> craftLife(btn.dataset.key)));
}
const TYPES = {
  "阳实刚方":{b:"镇岳",v:"如山岳镇守，言出法随，最可靠的主心骨。",t:"务实果断、说到做到、抗压极强、天生让人安心。",p:"太硬易折，听不进软话；嫌弃拖泥带水。",m:"与「阴虚柔圆·梦泽」互补，刚柔相济。"},
  "阳实刚圆":{b:"破阵",v:"锋芒随身而动，善打硬仗，乱局里最醒目的那把刀。",t:"行动派、临场应变、不怕冲突、带头冲。",p:"易冲动、细节粗、输了不服。",m:"配「阴实柔方·厚土」兜底最稳。"},
  "阳实柔方":{b:"怀璧",v:"外表棱角分明，内里温润藏锋，是靠谱的守护者。",t:"重情义、护短、原则里留人情、值得托付。",p:"容易被熟人消耗、不擅拒绝。",m:"与「阴虚刚方·渊默」彼此懂分寸。"},
  "阳实柔圆":{b:"春风",v:"暖意随行，落地又能黏人，团队里的黏合剂。",t:"实干且亲切、善协调、让人舒服。",p:"太想照顾人而忽略自己、易被当老好人。",m:"配「阳虚刚方·凌霄」一落地一追高。"},
  "阳虚刚方":{b:"凌霄",v:"志在云霄，思虑深远，是仰望星图的人。",t:"有远见、独立、心里有大局、不随波。",p:"易显孤高、落地弱、不耐琐事。",m:"与「阳实柔圆·春风」互补最妙。"},
  "阳虚刚圆":{b:"流火",v:"明动不居，灵光乱闪，烧到哪里亮哪里。",t:"点子王、自由、不羁、反应快。",p:"三分钟热度、难收尾、嫌规矩。",m:"配「阴实刚方·敛锋」收束锋芒。"},
  "阳虚柔方":{b:"听涛",v:"静立岸边听风浪，不争不抢却自有主张。",t:"通透、共情、守边界、慢热但坚定。",p:"太过旁观、易被动、难主动争取。",m:"与「阳实刚圆·破阵」一动一静。"},
  "阳虚柔圆":{b:"游云",v:"自在无拘如云，心思轻盈，最懂顺势而为。",t:"灵活、幽默、不较劲、人缘好。",p:"易飘、缺定力、回避责任。",m:"配「阴实柔方·厚土」当根。"},
  "阴实刚方":{b:"敛锋",v:"藏器于身，不鸣则已，一出手便定乾坤。",t:"沉稳、严密、关键时刻靠得住、自律。",p:"闷、不善表达、对自己太狠。",m:"与「阳虚刚圆·流火」收放自如。"},
  "阴实刚圆":{b:"凿冰",v:"冷澈利落，破开混沌，是效率本身。",t:"犀利、果决、去伪存真、执行力爆表。",p:"嫌人慢、显得冷、易伤人于无形。",m:"配「阳实柔方·怀璧」柔化棱角。"},
  "阴实柔方":{b:"厚土",v:"包容载物，默默承重，是所有人最后的靠山。",t:"踏实、宽厚、靠谱、能扛事。",p:"过度隐忍、不懂示弱、积压成疾。",m:"与「阳实刚圆·破阵」刚柔并济。"},
  "阴实柔圆":{b:"温玉",v:"温润不显，久处生暖，是低调的珍宝。",t:"细腻、温和、润物无声、长情。",p:"存在感弱、易被忽视、委屈自己。",m:"配「阳虚柔圆·游云」一起松弛。"},
  "阴虚刚方":{b:"渊默",v:"深渊静默，潜而有威，不怒自威的那类。",t:"内秀、有城府、思辨强、关键时刻镇场。",p:"太深难懂、易孤、不轻易信人。",m:"与「阳实柔方·怀璧」彼此懂得分寸。"},
  "阴虚刚圆":{b:"夜航",v:"暗处亦明行，独自掌灯，是把黑夜走成路的人。",t:"独立、机敏、抗压、夜里最清醒。",p:"习惯性独行、难求援、心事自己吞。",m:"配「阳实柔圆·春风」被照见。"},
  "阴虚柔方":{b:"止水",v:"静柔含光，波澜不惊，照见万物而不逐。",t:"安静、敏锐、共情而不陷、定力深。",p:"太收敛、易被推着走、少主见外露。",m:"与「阳虚刚方·凌霄」一静一高。"},
  "阴虚柔圆":{b:"梦泽",v:"虚静生慧，如雾中泽国，藏着最深的灵气。",t:"想象丰沛、直觉强、温柔、有艺术家魂。",p:"易沉溺内世界、落地难、被现实呛到。",m:"与「阳实刚方·镇岳」刚柔相济。"}
};

/* 皮肤 */
const SKINS = {
  zhque:{name:"朱雀红", bg1:"#15121f", bg2:"#0e0c16", line:"rgba(212,175,55,.55)", accent:"#d4af37", sub:"#e0473e", title:"#d4af37", text:"#e9e3d6", glow:"element"},
  qinglong:{name:"青龙青", bg1:"#0c1a1a", bg2:"#08120f", line:"rgba(63,182,168,.55)", accent:"#5fe0cf", sub:"#3fb6a8", title:"#5fe0cf", text:"#dff5f1", glow:"element"},
  shuimo:{name:"水墨", bg1:"#1a1a1a", bg2:"#0a0a0a", line:"rgba(207,214,221,.5)", accent:"#e8edf2", sub:"#9aa3ad", title:"#e8edf2", text:"#d6dadd", glow:"#9aa3ad"},
  saibo:{name:"赛博国风", bg1:"#160a2a", bg2:"#0a0618", line:"rgba(176,107,255,.55)", accent:"#c98bff", sub:"#ff5bd0", title:"#c98bff", text:"#eadcff", glow:"#ff5bd0"}
};
let currentSkin = "zhque";

/* 宜忌 / 灵签 */
const YI_JI = {
  木:{yi:["种善因","结新朋","学新知","出门远行"], ji:["固执己见","拖延不决","与人争强"]},
  火:{yi:["亮出锋芒","公开表达","点燃热情","速战速决"], ji:["优柔寡断","藏锋不发","冷战较劲"]},
  土:{yi:["稳守根基","助人成事","修缮整理","厚积薄发"], ji:["冒进贪功","朝三暮四","口舌之争"]},
  金:{yi:["立规矩","断舍离","精准出击","守住边界"], ji:["拖泥带水","心软迁就","锋芒过露"]},
  水:{yi:["以柔克刚","暗中布局","灵活转圜","独处蓄力"], ji:["硬碰硬","随波逐流","情绪泛滥"]}
};
const FORTUNE_POEMS = [
  ["云开见月，灵根大通，今日宜乘势而上。","天地同频，所求皆应，贵人已在途中。"],
  ["微风送暖，小有所成，宜主动出击。","灵光偶现，顺势而为，自有回响。"],
  ["水静无波，按部就班，守正即可。","不疾不徐，今日宜蓄力，莫急于求成。"],
  ["雾锁前路，宜静不宜动，退一步海阔。","锋芒暂敛，多有磕碰，今日且守心。"]
];

/* ===== 历法推算 ===== */
function getJDN(y,m,d){
  if(m<=2){y-=1; m+=12;}
  const A=Math.floor(y/100);
  const B=2-A+Math.floor(A/4);
  return Math.floor(365.25*(y+4716)) + Math.floor(30.6001*(m+1)) + d + B - 1524;
}
function compute(y,m,d){
  let stemIdx = ((y-4)%10+10)%10;
  let branchIdx = ((y-4)%12+12)%12;
  const gan = GAN[stemIdx];
  const zhi = ZHI[branchIdx];
  const sx = SHENGXIAO[branchIdx];
  const yearWx = WUXING_GAN[stemIdx];
  const jdn = getJDN(y,m,d);
  const cycle = ((jdn+49)%60+60)%60;
  const dayStemIdx = cycle%10;
  const dayGan = GAN[dayStemIdx];
  const dayWx = WUXING_GAN[dayStemIdx];
  const yinYang = YANG_XIAO.has(sx) ? "阳" : "阴";
  const season = (m>=3 && m<=8) ? "虚" : "实";
  const gangRou = (dayStemIdx%2===0) ? "刚" : "柔";
  const fangYuan = (d%2===1) ? "方" : "圆";
  const code = yinYang + season + gangRou + fangYuan;
  const rootType = (dayWx===yearWx)
    ? (yinYang==="阳" ? "天灵根" : "单灵根")
    : ((SHENG[dayWx]===yearWx || SHENG[yearWx]===dayWx)
        ? "双灵根"
        : (season==="虚" ? "杂灵根" : "伪灵根"));
  const auxWx = (dayWx===yearWx) ? null : yearWx;
  return {gan,zhi,sx,yearWx,dayGan,dayWx,dayStemIdx,code,yinYang,season,gangRou,fangYuan,rootType,auxWx};
}
function rootOf(r){
  return ELEMENT_CHAR[r.dayWx] + "系" + r.rootType;
}

/* ===== 八字引擎（真实历法推算 + 趣味旺衰喜忌） ===== */
const ZHI_WX = ["水","土","木","木","土","火","火","土","金","金","土","水"]; // 地支本气五行（子丑寅卯辰巳午未申酉戌亥）
const SHENG_INV = {火:"木",土:"火",金:"土",水:"金",木:"水"}; // x 使得 SHENG[x]=目标 → 生我者（印）
const KE_INV    = {土:"木",水:"土",木:"金",火:"水",金:"火"}; // x 使得 KE[x]=目标 → 克我者（官杀）
// 月柱：节气阈值（公历 月/日），月支自「寅」起；立春校正年柱
const SOLAR_TERM = [
  {m:1,d:6, b:1},   // 小寒→丑
  {m:2,d:4, b:2},   // 立春→寅
  {m:3,d:6, b:3},   // 惊蛰→卯
  {m:4,d:5, b:4},   // 清明→辰
  {m:5,d:6, b:5},   // 立夏→巳
  {m:6,d:6, b:6},   // 芒种→午
  {m:7,d:7, b:7},   // 小暑→未
  {m:8,d:8, b:8},   // 立秋→申
  {m:9,d:8, b:9},   // 白露→酉
  {m:10,d:8,b:10},  // 寒露→戌
  {m:11,d:7,b:11},  // 立冬→亥
  {m:12,d:7,b:0}    // 大雪→子
];
const HOUR_LABEL = ["子时","丑时","寅时","卯时","辰时","巳时","午时","未时","申时","酉时","戌时","亥时"];
const WX_NAME = {木:"木",火:"火",土:"土",金:"金",水:"水"};
const PERSONA = {
  "甲":{name:"甲木",img:"参天大树",trait:"上进积极、正直刚强、天生的领导苗子；耿直不屈，却也偶有固执、不善变通。",tone:"如青松立于山巅，是让人安心的主心骨。"},
  "乙":{name:"乙木",img:"兰草花卉",trait:"温柔含蓄、坚韧礼让、心思细腻、审美出众；缺点是易依赖、优柔寡断、怕被管束。",tone:"如春风中的劲草，柔中带刚。"},
  "丙":{name:"丙火",img:"太阳之火",trait:"光明磊落、热情豪爽、乐观进取、正义守礼；缺点是虚荣急躁、易冲动、缺乏恒毅。",tone:"如正午骄阳，照亮也灼人。"},
  "丁":{name:"丁火",img:"灯烛之火",trait:"温文尔雅、沉静细腻、友善关怀、灵感丰沛；缺点是易孤立阴郁、遇挫心烦。",tone:"如深夜一盏灯，温柔而有力量。"},
  "戊":{name:"戊土",img:"山石厚土",trait:"敦厚朴实、重信讲义、宽大包容、乐于助人；缺点是反应偏慢、略显固执、不懂变通。",tone:"如大地承载万物，稳得让人踏实。"},
  "己":{name:"己土",img:"田园之土",trait:"温厚重谊、坚忍务实、善理事物、随和融通；缺点是多疑善妒、犹豫拖沓。",tone:"如沃土育物，润物细无声。"},
  "庚":{name:"庚金",img:"刀剑之金",trait:"勇敢果决、义理分明、精明能干、爽朗刚烈、社交高手；缺点是逞强好胜、喜出风头。",tone:"如出鞘利剑，锋芒毕露。"},
  "辛":{name:"辛金",img:"精金饰物",trait:"刚中有柔、外柔内刚、有气质与忍耐力、重感情、善分析；缺点是太爱面子、易生不平。",tone:"如精雕之美玉，温润藏锋。"},
  "壬":{name:"壬水",img:"汪洋之水",trait:"融通变通、度量非凡、慈悲宽厚、聪慧外向、责任心重；缺点是任性善变、计划性弱。",tone:"如江海奔流，包容而自在。"},
  "癸":{name:"癸水",img:"雨露之水",trait:"勤勉正直、柔和内向、深思钻研、记忆力强、逆境不馁；缺点是缺乏胆量、易多思。",tone:"如晨露润物，细腻而持久。"}
};
const ADVICE = {
  木:{dir:"东方",color:"青色、绿色",career:"教育、文化、出版、医疗、农林、园林、服装",season:"春季",note:"宜向东发展，多近草木绿意，文职与生发之长最合你。"},
  火:{dir:"南方",color:"红色、紫色、粉色",career:"餐饮、能源、电子、演艺、美容、互联网、化工",season:"夏季",note:"宜向南发展，居处多光，亮烈行业能扬你之长。"},
  土:{dir:"中原 / 本地",color:"黄色、棕色、咖啡色",career:"房地产、建筑、土建、农业、畜牧、古董、中介",season:"换季之时",note:"宜守本土发展，厚土载物，稳健务实之业最宜。"},
  金:{dir:"西方",color:"白色、金色、银色",career:"金融、机械、汽车、珠宝、法律、军警、五金",season:"秋季",note:"宜向西发展，近金白之物，果决锋锐之业助你。"},
  水:{dir:"北方",color:"黑色、蓝色、灰色",career:"水利、水产、物流、贸易、旅游、IT、策划",season:"冬季",note:"宜向北发展，近水而居，流动变通之业最利。"}
};
function yearPillar(y,m,d){
  const yp = (m<2 || (m===2 && d<4)) ? y-1 : y; // 立春校正
  const off = ((yp-4)%60+60)%60;
  return {stem:GAN[off%10], branch:ZHI[off%12], stemIdx:off%10, branchIdx:off%12};
}
function monthPillar(y,m,d){
  // 月支：取最后一个 <= (m,d) 的节气
  let b=0; // 默认子（大雪→小寒之间）
  for(const t of SOLAR_TERM){ if((m>t.m)||(m===t.m&&d>=t.d)) b=t.b; }
  const yp = (m<2 || (m===2 && d<4)) ? y-1 : y;
  const yStem = ((yp-4)%10+10)%10;
  const yueGan = ((yStem*2+2)%10 + (b-2+12)%12)%10; // 五虎遁
  return {stem:GAN[yueGan], branch:ZHI[b], stemIdx:yueGan, branchIdx:b};
}
function dayPillar(y,m,d){
  const jdn=getJDN(y,m,d);
  const c=((jdn+49)%60+60)%60;
  return {stem:GAN[c%10], branch:ZHI[c%12], stemIdx:c%10, branchIdx:c%12};
}
function hourPillar(dayStemIdx, hourIdx){
  if(hourIdx<0||hourIdx>11) return null;
  const hGan=((dayStemIdx*2)%10 + hourIdx)%10; // 五鼠遁
  return {stem:GAN[hGan], branch:ZHI[hourIdx], stemIdx:hGan, branchIdx:hourIdx};
}
function baziOf(y,m,d,hourIdx){
  const yP=yearPillar(y,m,d), mP=monthPillar(y,m,d), dP=dayPillar(y,m,d);
  const hP=hourPillar(dP.stemIdx, hourIdx);
  const pillars=[yP,mP,dP]; if(hP) pillars.push(hP);
  const dayWx=WUXING_GAN[dP.stemIdx];
  const dayStemIdx=dP.stemIdx;
  // 五行分布（天干 + 地支本气）
  const els={木:0,火:0,土:0,金:0,水:0};
  pillars.forEach(p=>{ els[WUXING_GAN[p.stemIdx]]++; els[ZHI_WX[p.branchIdx]]++; });
  // 旺衰：得令 + 生扶(印/比) − 克泄耗(官杀/食伤/财)
  const monthWx=ZHI_WX[mP.branchIdx];
  const deLing = (monthWx===dayWx) ? 3 : (SHENG[monthWx]===dayWx ? 1 : 0);
  let shengFu=0, keXieHao=0;
  pillars.forEach(p=>{
    const gw=WUXING_GAN[p.stemIdx], dw=ZHI_WX[p.branchIdx];
    [gw,dw].forEach(w=>{
      if(w===dayWx) shengFu++;                       // 比劫
      else if(SHENG_INV[w]===dayWx) shengFu++;        // 印（生我）
      else if(KE[w]===dayWx) keXieHao++;              // 官杀（克我）
      else if(SHENG[dayWx]===w) keXieHao++;           // 食伤（我生）
      else if(KE[dayWx]===w) keXieHao++;              // 财（我克）
    });
  });
  let strength;
  if(deLing>=3 && shengFu>=keXieHao) strength="身强";
  else if(deLing===0 && keXieHao>shengFu) strength="身弱";
  else strength="中和";
  // 喜用神 / 忌神
  let favorable=[], unfavorable=[];
  if(strength==="身强"){
    favorable=[SHENG[dayWx], KE[dayWx], KE_INV[dayWx]]; // 食伤、财、官杀
    unfavorable=[SHENG_INV[dayWx], dayWx];             // 印、比劫
  } else if(strength==="身弱"){
    favorable=[SHENG_INV[dayWx], dayWx];               // 印、比劫
    unfavorable=[SHENG[dayWx], KE[dayWx], KE_INV[dayWx]];
  } else {
    // 中和：补缺、抑多
    let minW="木",maxW="木";
    for(const w of ["火","土","金","水"]){ if(els[w]<els[minW]) minW=w; if(els[w]>els[maxW]) maxW=w; }
    favorable=[minW]; unfavorable=[maxW];
  }
  const persona=PERSONA[GAN[dayStemIdx]];
  const advice=ADVICE[favorable[0]];
  return {
    year:yP, month:mP, day:dP, hour:hP,
    hasHour:!!hP,
    dayStem:GAN[dayStemIdx], dayWx,
    els, strength, favorable, unfavorable,
    persona, advice
  };
}

/* ===== 推演按钮（带反馈） ===== */
function onDeduce(){
  const val = document.getElementById("birth").value;
  const err = document.getElementById("birthErr");
  if(!val){
    if(err){ err.textContent = "↑ 请先选择你的公历生日"; err.classList.remove("hidden"); }
    const input = document.getElementById("birth");
    if(input) input.focus();
    return;
  }
  if(err) err.classList.add("hidden");
  const btn = document.getElementById("go");
  const prev = btn.textContent;
  const hourSel = document.getElementById("hour");
  const hv = hourSel ? hourSel.value : "";
  saveHour(hv);
  btn.disabled = true; btn.textContent = "推演中…";
  setTimeout(()=>{
    renderResult();
    btn.disabled = false; btn.textContent = prev;
    const res = document.getElementById("result");
    if(res && !res.classList.contains("hidden")) res.scrollIntoView({behavior:"smooth", block:"start"});
  }, 160);
}

/* ===== 渲染结果 ===== */
function renderResult(){
  const val = document.getElementById("birth").value;
  if(!val) return;
  const err = document.getElementById("birthErr");
  if(err) err.classList.add("hidden");
  const [y,m,d] = val.split("-").map(Number);
  const r = compute(y,m,d);
  const t = TYPES[r.code];
  const beast = BEAST[r.dayWx];
  const color = WUXING_COLOR[r.dayWx];

  document.getElementById("beast").textContent = beast;
  document.getElementById("beast").style.color = color;
  document.getElementById("titleCn").textContent = beast + " · " + r.code;
  document.getElementById("typeName").textContent = "别号 · " + t.b;
  document.getElementById("verdict").textContent = t.v;

  const chars = r.code.split("");
  document.getElementById("codebox").innerHTML = chars.map(c=>`<div class="seal">${c}</div>`).join("");

  document.getElementById("meta").innerHTML =
    `<span class="chip">生肖 <b>${r.sx}</b></span>`+
    `<span class="chip">年干支 <b>${r.gan}${r.zhi}</b></span>`+
    `<span class="chip"><span class="dot" style="background:${WUXING_COLOR[r.yearWx]}"></span>年五行 <b>${r.yearWx}</b></span>`+
    `<span class="chip">日主 <b>${r.dayGan}（${r.dayWx}）</b></span>`;

  const axisDefs = [
    {k:"阴阳 · 能量朝向", v:chars[0], d: chars[0]==="阳" ? "外向、主动、易被看见，能量向外释放。" : "内向、静守、能量向内沉淀，慢热而深。"},
    {k:"虚实 · 认知偏好", v:chars[1], d: chars[1]==="虚" ? "重想象与大局，爱可能性，思路飘逸。" : "重事实与落地，信手感，讲究实在。"},
    {k:"刚柔 · 决策风格", v:chars[2], d: chars[2]==="刚" ? "讲原则、重逻辑、决断快，不怕硬。" : "重人情、善共情、懂变通，以和为贵。"},
    {k:"方圆 · 生活节奏", v:chars[3], d: chars[3]==="方" ? "有计划、立规矩、喜确定，凡事有谱。" : "随势转、灵活通变、嫌束缚，自在为上。"}
  ];
  document.getElementById("axes").innerHTML = axisDefs.map(a=>
    `<div class="axis"><div class="k">${a.k}</div><div class="v">${a.v}</div><div class="d">${a.d}</div></div>`).join("");

  document.getElementById("traits").textContent = t.t;
  document.getElementById("pits").textContent = t.p;
  document.getElementById("match").textContent = t.m;

  // 灵根（传统多灵根体系）
  const rt = ROOTS[r.rootType];
  const life = lifeTalentOf(r, r.rootType);
  const rootName = rootOf(r);
  document.getElementById("rootName").textContent = rootName;
  document.getElementById("rootName").style.color = color;
  const auxHtml = r.auxWx ? `<span class="chip">辅灵根 <b>${ELEMENT_CHAR[r.auxWx]}系</b></span>` : "";
  const relTxt = r.auxWx ? (SHENG[r.dayWx]===r.auxWx ? "相生" : "相克") : "同气归一";
  document.getElementById("rootMeta").innerHTML =
    `<span class="chip">灵根品阶 <b>${r.rootType}</b></span>`+
    `<span class="chip"><span class="dot" style="background:${color}"></span>主灵根 <b>${ELEMENT_CHAR[r.dayWx]}系</b></span>`+
    auxHtml +
    `<span class="chip">修炼速度 <b>×${rt.speed}</b></span>`;
  document.getElementById("rootPinjie").textContent = rt.desc;
  document.getElementById("rootTrait").textContent = ELEMENT_TRAIT[r.dayWx] + (r.auxWx ? `；与辅灵根「${ELEMENT_CHAR[r.auxWx]}系」${relTxt}` : "；单一属性，纯净无杂");
  const lifeHtml = life.length
    ? life.map(x=>`<span class="talent">${x}</span>`).join("")
    : '<span class="talent talent-none">暂无生活天赋（专注修炼之道）</span>';
  document.getElementById("rootRoad").innerHTML = "生活天赋：" + lifeHtml;
  document.getElementById("rootFate").textContent =
    `灵根由生辰推演：日主${r.dayGan}（${r.dayWx}）定主灵根属性，年干${r.gan}（${r.yearWx}）与日主「${r.dayWx===r.yearWx?"同气归一":relTxt}」，再佐生肖阴阳与月令虚实，定下「${r.rootType}」之资质。天灵根万中无一、进境最快；其余虽修得慢，却多在丹、器、阵、符等生活技艺上别有天赋。`;

  document.getElementById("result").classList.remove("hidden");

  // 八字命盘
  renderBazi(y,m,d);

  // 存本地 + 画卡
  saveBirth(val);
  drawCard({r,t,beast,color,rootName,rt,life});
  updateMeSummary({r,rootName,rt,life});
}

/* ===== 八字命盘图（AI 背景 + 叠字） ===== */
const BG_BY_WX = {木:"bg-wood.png",火:"bg-fire.png",土:"bg-earth.png",金:"bg-metal.png",水:"bg-water.png"};
function wxBars(els){
  const max=Math.max(1,...Object.values(els));
  return Object.keys(els).map(w=>{
    const pct=Math.round(els[w]/max*100);
    return `<div class="wx-row"><span class="wx-name" style="color:${WUXING_COLOR[w]}">${w}</span>`+
      `<span class="wx-track"><span class="wx-fill" style="width:${pct}%;background:${WUXING_COLOR[w]}"></span></span>`+
      `<span class="wx-num">${els[w]}</span></div>`;
  }).join("");
}
function pillarHtml(p, label){
  return `<div class="pil"><div class="pil-lab">${label}</div><div class="pil-zhu">${p.stem}${p.branch}</div>`+
    `<div class="pil-wx" style="color:${WUXING_COLOR[WUXING_GAN[p.stemIdx]]}">${WUXING_GAN[p.stemIdx]}</div></div>`;
}
function renderBazi(y,m,d){
  const el=document.getElementById("baziCard"); if(!el) return;
  const hour=getHour();
  const bz=baziOf(y,m,d,hour);
  const bg=BG_BY_WX[bz.dayWx];
  const fav=bz.favorable.map(w=>`<span class="tag fav" style="border-color:${WUXING_COLOR[w]};color:${WUXING_COLOR[w]}">${w}</span>`).join("");
  const unf=bz.unfavorable.map(w=>`<span class="tag unf">${w}</span>`).join("");
  const zhuHtml = pillarHtml(bz.year,"年柱")+pillarHtml(bz.month,"月柱")+pillarHtml(bz.day,"日柱")+(bz.hasHour?pillarHtml(bz.hour,"时柱"):"");
  el.style.backgroundImage = `linear-gradient(180deg, rgba(12,12,16,.30) 0%, rgba(12,12,16,.30) 52%, rgba(12,12,16,.86) 100%), url('${bg}')`;
  el.innerHTML = `
    <div class="bz-head">
      <div class="bz-title">八字命盘</div>
      <div class="bz-sub">${bz.hasHour?"四柱 · 八字齐全":"三柱 · 未填时辰"} ｜ 日主 ${bz.dayStem}（${bz.dayWx}）</div>
    </div>
    <div class="bz-zhu">${zhuHtml}</div>
    <div class="bz-wx">${wxBars(bz.els)}</div>
    <div class="bz-line"><span class="bz-k">日主性格</span><span class="bz-strength ${bz.strength==='身强'?'s-q':'s-r'}">${bz.strength}</span></div>
    <div class="bz-persona">${bz.persona.img}之象 · ${bz.persona.trait}</div>
    <div class="bz-xi">
      <div class="bz-xi-row"><span class="bz-k">喜用神</span><span class="bz-tags">${fav}</span></div>
      <div class="bz-xi-row"><span class="bz-k">忌神</span><span class="bz-tags">${unf}</span></div>
    </div>
    <div class="bz-advice">
      <div class="bz-ad-title">人生喜忌 · 依喜用神「${bz.favorable[0]}」</div>
      <div class="bz-ad-grid">
        <div><b>宜往</b>${bz.advice.dir}</div>
        <div><b>宜色</b>${bz.advice.color}</div>
        <div><b>宜业</b>${bz.advice.career}</div>
        <div><b>当令</b>${bz.advice.season}</div>
      </div>
      <div class="bz-ad-note">${bz.advice.note}</div>
    </div>
    <button id="dlBazi" class="btn-gold bz-dl">保存命盘图（PNG）</button>`;
  document.getElementById("dlBazi").addEventListener("click", ()=> downloadBaziCard(bz, bg));
}
function downloadBaziCard(bz, bg){
  const cv=document.createElement("canvas"); cv.width=1080; cv.height=1620;
  const ctx=cv.getContext("2d");
  const draw=()=>{
    // 背景（cover）
    let sx=0,sy=0,sw=img.width,sh=img.height;
    const cr=cv.width/cv.height, ir=img.width/img.height;
    if(ir>cr){ sw=img.height*cr; sx=(img.width-sw)/2; } else { sh=img.width/cr; sy=(img.height-sh)/2; }
    ctx.drawImage(img, sx,sy,sw,sh, 0,0, cv.width,cv.height);
    // 底渐变压暗
    const g=ctx.createLinearGradient(0,0,0,cv.height);
    g.addColorStop(0,"rgba(12,12,16,.28)"); g.addColorStop(.55,"rgba(12,12,16,.42)"); g.addColorStop(1,"rgba(12,12,16,.90)");
    ctx.fillStyle=g; ctx.fillRect(0,0,cv.width,cv.height);
    ctx.textAlign="center"; ctx.fillStyle="#f3efe6";
    ctx.font="bold 70px 'Songti SC','SimSun',serif";
    ctx.fillText("八 字 命 盘", cv.width/2, 150);
    ctx.font="30px 'Songti SC','SimSun',serif"; ctx.fillStyle="#cdbf9a";
    ctx.fillText((bz.hasHour?"四柱 · 八字齐全":"三柱 · 未填时辰")+" ｜ 日主 "+bz.dayStem+"（"+bz.dayWx+"）", cv.width/2, 200);
    // 四柱
    const zhus=[["年柱",bz.year],["月柱",bz.month],["日柱",bz.day]]; if(bz.hasHour) zhus.push(["时柱",bz.hour]);
    ctx.font="bold 58px 'Songti SC','SimSun',serif"; ctx.fillStyle="#f6f1e6";
    const zy=300, gap=cv.width/zhus.length;
    zhus.forEach((z,i)=>{ const cx=gap*i+gap/2; ctx.font="26px 'Songti SC',serif"; ctx.fillStyle="#bcae8c"; ctx.fillText(z[0], cx, zy-50); ctx.font="bold 56px 'Songti SC','SimSun',serif"; ctx.fillStyle="#f6f1e6"; ctx.fillText(z[1].stem+z[1].branch, cx, zy); });
    // 五行
    let yy=420; ctx.textAlign="left"; ctx.font="28px 'Songti SC',serif";
    Object.keys(bz.els).forEach(w=>{ ctx.fillStyle=WUXING_COLOR[w]; ctx.fillText(w+"  "+bz.els[w], 120, yy); yy+=46; });
    ctx.textAlign="center"; ctx.font="bold 34px 'Songti SC',serif"; ctx.fillStyle="#f3efe6";
    ctx.fillText("日主性格 · "+bz.persona.img+"（"+bz.strength+"）", cv.width/2, 700);
    ctx.font="26px 'Songti SC',serif"; ctx.fillStyle="#e7e0d2";
    wrapText(ctx, bz.persona.trait, cv.width/2, 745, cv.width-180, 38);
    ctx.font="bold 34px 'Songti SC',serif"; ctx.fillStyle="#f3efe6";
    ctx.fillText("人生喜忌 · 喜「"+bz.favorable[0]+"」", cv.width/2, 950);
    ctx.font="26px 'Songti SC',serif"; ctx.fillStyle="#e7e0d2";
    ctx.fillText("宜往 "+bz.advice.dir+" ｜ 宜色 "+bz.advice.color, cv.width/2, 1000);
    ctx.fillText("宜业 "+bz.advice.career, cv.width/2, 1042);
    ctx.fillText("当令 "+bz.advice.season, cv.width/2, 1084);
    ctx.font="22px 'Songti SC',serif"; ctx.fillStyle="#bcae8c";
    wrapText(ctx, bz.advice.note, cv.width/2, 1130, cv.width-180, 32);
    ctx.font="22px 'Songti SC',serif"; ctx.fillStyle="#9a937f";
    ctx.fillText("命格簿 · 仅供娱乐", cv.width/2, 1560);
    cv.toBlob(b=>{ const a=document.createElement("a"); a.href=URL.createObjectURL(b); a.download="八字命盘_"+(getBirth()||"mingge")+".png"; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),2000); });
  };
  const img=new Image();
  img.crossOrigin="anonymous";
  img.onload=draw;
  img.onerror=()=>{ // 背景加载失败也出文字版
    const g2=ctx.createLinearGradient(0,0,0,cv.height); g2.addColorStop(0,"#1a1a22"); g2.addColorStop(1,"#07070b");
    ctx.fillStyle=g2; ctx.fillRect(0,0,cv.width,cv.height); draw();
  };
  img.src=bg;
}
function wrapText(ctx, text, x, y, maxW, lh){
  const chars=text.split(""); let line="", yy=y;
  for(const c of chars){
    if(ctx.measureText(line+c).width>maxW){ ctx.fillText(line,x,yy); line=c; yy+=lh; }
    else line+=c;
  }
  if(line) ctx.fillText(line,x,yy);
}

/* ===== 灵根卡 canvas ===== */
async function drawCard(data, skinKey){
  const cv = document.getElementById("cardCanvas");
  const ctx = cv.getContext("2d");
  const W=1080, H=1620, M=64;
  const sk = SKINS[skinKey||currentSkin];
  try{ await document.fonts.ready; }catch(e){}
  ctx.clearRect(0,0,W,H);

  const bg = ctx.createLinearGradient(0,0,0,H);
  bg.addColorStop(0,sk.bg1); bg.addColorStop(1,sk.bg2);
  ctx.fillStyle=bg; ctx.fillRect(0,0,W,H);

  const glowColor = sk.glow==="element" ? data.color : sk.glow;
  const glow = ctx.createRadialGradient(W*0.5,420,40, W*0.5,420,560);
  glow.addColorStop(0, hexA(glowColor,0.24)); glow.addColorStop(1,"rgba(0,0,0,0)");
  ctx.fillStyle=glow; ctx.fillRect(0,0,W,H);

  ctx.strokeStyle=sk.line; ctx.lineWidth=3;
  roundRect(ctx, M-8, M-8, W-2*(M-8), H-2*(M-8), 22); ctx.stroke();
  ctx.strokeStyle=hexA(sk.accent,0.4); ctx.lineWidth=1;
  roundRect(ctx, M, M, W-2*M, H-2*M, 16); ctx.stroke();

  ctx.textAlign="center"; ctx.fillStyle=sk.title;
  ctx.font='600 30px "Songti SC","SimSun",serif';
  ctx.fillText("生辰命格 · 修真灵根簿", W/2, 128);

  ctx.fillStyle=sk.glow==="element" ? data.color : glowColor;
  ctx.font='120px "KaiTi","STKaiti",cursive';
  ctx.fillText(data.beast, W/2, 320);

  const seals = data.r.code.split("");
  const sw=120, gap=34, totalW=sw*4+gap*3, sx0=(W-totalW)/2, sy=392;
  seals.forEach((c,i)=>{
    const x=sx0+i*(sw+gap);
    ctx.strokeStyle=hexA(sk.accent,0.5); ctx.lineWidth=2;
    roundRect(ctx,x,sy,sw,sw,16); ctx.stroke();
    const g=ctx.createRadialGradient(x+sw*0.3,sy+sw*0.25,8,x+sw/2,sy+sw/2,sw);
    g.addColorStop(0,"rgba(255,255,255,.06)"); g.addColorStop(1,"rgba(0,0,0,.25)");
    ctx.fillStyle=g; roundRect(ctx,x,sy,sw,sw,16); ctx.fill();
    ctx.fillStyle=sk.text; ctx.font='700 60px "Songti SC","SimSun",serif';
    ctx.fillText(c, x+sw/2, sy+sw/2+22);
  });

  ctx.fillStyle=sk.text; ctx.font='34px "KaiTi","STKaiti",cursive';
  ctx.fillText(data.beast+" · "+data.r.code, W/2, 590);
  ctx.fillStyle=sk.title; ctx.font='30px "Songti SC","SimSun",serif';
  ctx.fillText("别号 · "+data.t.b, W/2, 640);

  ctx.fillStyle=sk.glow==="element" ? data.color : glowColor; ctx.font='84px "KaiTi","STKaiti",cursive';
  ctx.fillText(data.rootName, W/2, 748);

  const chips=[
    "生肖 "+data.r.sx, "年干支 "+data.r.gan+data.r.zhi,
    "年五行 "+data.r.yearWx, "日主 "+data.r.dayGan
  ];
  const cw=228, ch=58, cg=24, ctW=cw*4+cg*3, cx0=(W-ctW)/2, cy=812;
  chips.forEach((t,i)=>{
    const x=cx0+i*(cw+cg);
    ctx.strokeStyle=hexA(sk.accent,0.5); ctx.lineWidth=1.5;
    roundRect(ctx,x,cy,cw,ch,29); ctx.stroke();
    ctx.fillStyle=sk.text; ctx.font='26px "Songti SC","SimSun",serif';
    ctx.fillText(t, x+cw/2, cy+ch/2+9);
  });

  const lifeTxt = data.life && data.life.length ? data.life.join("、") : "暂无（专注修炼）";
  const cols=[
    {h:"灵根品阶", p:data.r.rootType, d:data.rt?data.rt.desc:""},
    {h:"主灵根", p:ELEMENT_CHAR[data.r.dayWx]+"系", d:ELEMENT_TRAIT[data.r.dayWx]},
    {h:"生活天赋", p: lifeTxt, d:"天灵根专注修炼；其余灵根于丹器阵符等生活技艺别有天赋。"}
  ];
  const colW=300, colG=24, colT=colW*3+colG*2, colX0=(W-colT)/2, colY=940;
  cols.forEach((c,i)=>{
    const x=colX0+i*(colW+colG);
    ctx.strokeStyle=hexA(sk.accent,0.4); ctx.lineWidth=1;
    roundRect(ctx,x,colY,colW,370,14); ctx.stroke();
    ctx.fillStyle=sk.sub; ctx.font='600 26px "Songti SC","SimSun",serif';
    ctx.fillText(c.h, x+colW/2, colY+44);
    ctx.fillStyle=sk.title; ctx.font='700 30px "Songti SC","SimSun",serif';
    ctx.fillText(c.p, x+colW/2, colY+92);
    ctx.fillStyle=sk.text; ctx.font='20px "Songti SC","SimSun",serif';
    wrapText(ctx, c.d, x+colW/2, colY+132, colW-40, 30, 7);
  });

  ctx.textAlign="left";
  ctx.fillStyle=sk.accent; ctx.font='600 24px "Songti SC","SimSun",serif';
  ctx.fillText("命格点评", M+20, 1370);
  ctx.fillStyle=hexA(sk.text,0.85); ctx.font='21px "Songti SC","SimSun",serif';
  const fateTxt = "灵根由生辰推演：日主"+data.r.dayGan+"（"+data.r.dayWx+"）定主灵根，「"+data.r.rootType+"」之资质；天灵根进境最快，其余虽修得慢、却多在丹器阵符等生活技艺上别有天赋。纯属趣味推演，非命理断言。";
  wrapText(ctx, fateTxt, M+20, 1408, W-2*(M+20), 32, 9);

  ctx.textAlign="center"; ctx.fillStyle=hexA(sk.text,0.6); ctx.font='18px "Songti SC","SimSun",serif';
  ctx.fillText("命格簿 · 文化趣味创作，非命理断言", W/2, H-44);
}

function roundRect(ctx,x,y,w,h,r){
  ctx.beginPath();
  ctx.moveTo(x+r,y);
  ctx.arcTo(x+w,y,x+w,y+h,r);
  ctx.arcTo(x+w,y+h,x,y+h,r);
  ctx.arcTo(x,y+h,x,y,r);
  ctx.arcTo(x,y,x+w,y,r);
  ctx.closePath();
}
function wrapText(ctx,text,cx,y,maxW,lh,maxLines){
  const chars=text.split("");
  let line="", lines=[];
  for(const ch of chars){
    if(ctx.measureText(line+ch).width > maxW && line){ lines.push(line); line=ch; }
    else line+=ch;
  }
  if(line) lines.push(line);
  if(maxLines) lines=lines.slice(0,maxLines);
  lines.forEach((l,i)=> ctx.fillText(l, cx, y+i*lh));
}
function hexA(hex,a){
  if(hex.startsWith("rgba")||hex.startsWith("rgb")) return hex;
  const n=parseInt(hex.slice(1),16);
  return `rgba(${(n>>16)&255},${(n>>8)&255},${n&255},${a})`;
}

/* ===== 灵根配对 ===== */
function elementRelation(e1,e2){
  if(e1===e2) return {type:"同根", label:"同源共鸣"};
  if(SHENG[e1]===e2) return {type:"相生", label:"你生TA·润物无声"};
  if(SHENG[e2]===e1) return {type:"相生", label:"TA生你·如沐春风"};
  if(KE[e1]===e2) return {type:"相克", label:"你克TA·棋逢对手"};
  if(KE[e2]===e1) return {type:"相克", label:"TA克你·相爱相杀"};
  return {type:"相生", label:"中正平和"};
}
function pairCompute(){
  const a=document.getElementById("birthA").value, b=document.getElementById("birthB").value;
  if(!a||!b){ showToast("请输入两个人的生日"); return; }
  const [ay,am,ad]=a.split("-").map(Number), [by,bm,bd]=b.split("-").map(Number);
  const ra=compute(ay,am,ad), rb=compute(by,bm,bd);
  const rootA=rootOf(ra), rootB=rootOf(rb);
  const rel=elementRelation(ra.dayWx, rb.dayWx);
  const axesA=ra.code.split(""), axesB=rb.code.split("");
  let match=0; for(let i=0;i<4;i++) if(axesA[i]===axesB[i]) match++;

  let score=42 + (rel.type==="同根"?16:rel.type==="相生"?14:8);
  score += (ra.yinYang!==rb.yinYang)?6:0;
  score += match*5;
  score = Math.max(35, Math.min(99, score));

  const tier = score>=85?"天作之合":score>=70?"良缘佳偶":score>=55?"互补相成":"欢喜冤家";
  const flavor = {
    同根:["你们是同根同源的镜像，太像了，连吵架都像照镜子。","同频到可怕，一个眼神就懂；但小心一起钻同一个牛角尖。"],
    相生:["一个愿打一个愿挨，气场顺得不像话。","互相喂养的关系，在一起只会越来越旺。"],
    相克:["一个克一个，火药味里藏着最深的羁绊。","针尖对麦芒，磨合好了是绝配，磨不好是两败俱伤。"]
  }[rel.type];
  const line = score>=70 ? flavor[0] : flavor[1];
  const advice = {
    "天作之合":"放心大胆组队，你们是彼此的加速器。",
    "良缘佳偶":"多给对方一点空间，关系会更顺。",
    "互补相成":"一个主外一个主内，正好补齐。",
    "欢喜冤家":"少争对错，多讲情分，冤家也能成眷属。"
  }[tier];

  const box=document.getElementById("pairResult");
  box.innerHTML = `
    <div class="pair-score">契合度 <b>${score}</b><span class="pair-tier">${tier}</span></div>
    <div class="pair-roots">
      <div class="pr"><span class="pr-who">甲</span><span class="pr-root">${rootA}</span><span class="pr-beast">${BEAST[ra.dayWx]}</span></div>
      <div class="pr"><span class="pr-who">乙</span><span class="pr-root">${rootB}</span><span class="pr-beast">${BEAST[rb.dayWx]}</span></div>
    </div>
    <div class="pair-rel">五行关系：<b>${rel.label}</b> · 四轴契合 ${match}/4</div>
    <div class="pair-line">${line}</div>
    <div class="pair-advice">建议：${advice}</div>`;
  box.classList.remove("hidden");
}

/* ===== 每日灵签 ===== */
function todayStr(){ const d=new Date(); return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); }
function dailySeed(birthStr){
  const key = birthStr + "|" + todayStr();
  let h=2166136261;
  for(const c of key){ h^=c.charCodeAt(0); h=Math.imul(h,16777619); }
  return (h>>>0);
}
function dailyFortune(){
  const b=getBirth();
  const hint=document.getElementById("fortuneHint");
  const box=document.getElementById("fortuneBox");
  if(!b){ hint.textContent="先去「命格」页输入你的生日，灵签才会应你而生。"; box.classList.add("hidden"); return; }
  const [y,m,d]=b.split("-").map(Number); const r=compute(y,m,d);
  const seed=dailySeed(b);
  const tierIdx=seed%4;
  const tiers=["上上签","上签","中平签","下下签"];
  const poems=FORTUNE_POEMS[tierIdx];
  const poem=poems[seed%poems.length];
  const yj=YI_JI[r.dayWx];
  const yi=yj.yi[seed%yj.yi.length], ji=yj.ji[seed%yj.ji.length];
  hint.textContent="今日为你而摇：";
  box.innerHTML = `
    <div class="fortune-tier">${tiers[tierIdx]}</div>
    <div class="fortune-poem">「${poem}」</div>
    <div class="fortune-meta">守护 <b>${BEAST[r.dayWx]}</b> · 灵根 <b>${rootOf(r)}</b></div>
    <div class="fortune-yj">今日宜 <b class="yi">${yi}</b> ｜ 忌 <b class="ji">${ji}</b></div>`;
  box.classList.remove("hidden");
}

/* ===== 周易六十四卦 ===== */
const BAGUA = ["乾","兑","离","震","巽","坎","艮","坤"];
const BAGUA_YAO = {乾:[1,1,1],兑:[1,1,0],离:[1,0,1],震:[1,0,0],巽:[0,1,1],坎:[0,1,0],艮:[0,0,1],坤:[0,0,0]};
const GUA = [
 {name:"乾为天",up:"乾",down:"乾",tuan:"元亨，利贞。",duan:"自强不息，元亨利贞"},
 {name:"坤为地",up:"坤",down:"坤",tuan:"元亨，利牝马之贞。",duan:"厚德载物，顺势而成"},
 {name:"水雷屯",up:"坎",down:"震",tuan:"元亨，利贞。勿用有攸往，利建侯。",duan:"初生艰难，宜建侯立业"},
 {name:"山水蒙",up:"艮",down:"坎",tuan:"亨。匪我求童蒙，童蒙求我。",duan:"蒙以养正，师得其人"},
 {name:"水天需",up:"坎",down:"乾",tuan:"有孚，光亨，贞吉。利涉大川。",duan:"待时而动，光亨有孚"},
 {name:"天水讼",up:"乾",down:"坎",tuan:"有孚，窒。惕中吉。终凶。",duan:"争讼须惕，慎防终凶"},
 {name:"地水师",up:"坤",down:"坎",tuan:"贞丈人，吉无咎。",duan:"丈人统众，纪律为吉"},
 {name:"水地比",up:"坎",down:"坤",tuan:"吉。原筮，元永贞，无咎。",duan:"亲比辅佐，择善而从"},
 {name:"风天小畜",up:"巽",down:"乾",tuan:"亨。密云不雨，自我西郊。",duan:"密云未雨，蓄力待发"},
 {name:"天泽履",up:"乾",down:"兑",tuan:"履虎尾，不咥人，亨。",duan:"履虎尾而愬愬，谨慎则亨"},
 {name:"地天泰",up:"坤",down:"乾",tuan:"小往大来，吉亨。",duan:"天地交泰，小往大来"},
 {name:"天地否",up:"乾",down:"坤",tuan:"否之匪人，不利君子贞，大往小来。",duan:"否塞之时，俭德避难"},
 {name:"天火同人",up:"乾",down:"离",tuan:"同人于野，亨。",duan:"同人于野，和同则利"},
 {name:"火天大有",up:"离",down:"乾",tuan:"元亨。",duan:"大有庆也，顺德致福"},
 {name:"地山谦",up:"坤",down:"艮",tuan:"亨，君子有终。",duan:"谦尊而光，君子有终"},
 {name:"雷地豫",up:"震",down:"坤",tuan:"利建侯行师。",duan:"顺动和乐，备豫则安"},
 {name:"泽雷随",up:"兑",down:"震",tuan:"元亨利贞，无咎。",duan:"随时而动，从善无咎"},
 {name:"山风蛊",up:"艮",down:"巽",tuan:"元亨，利涉大川。",duan:"整治积弊，元亨有为"},
 {name:"地泽临",up:"坤",down:"兑",tuan:"元，亨，利，贞。至于八月有凶。",duan:"临下亲民，八月有凶"},
 {name:"风地观",up:"巽",down:"坤",tuan:"盥而不荐，有孚颙若。",duan:"观风察俗，盥而不荐"},
 {name:"火雷噬嗑",up:"离",down:"震",tuan:"亨。利用狱。",duan:"刚柔决裂，利用刑罚"},
 {name:"山火贲",up:"艮",down:"离",tuan:"亨。小利有攸往。",duan:"质饰相济，文质彬彬"},
 {name:"山地剥",up:"艮",down:"坤",tuan:"不利有攸往。",duan:"剥落将尽，顺而止之"},
 {name:"地雷复",up:"坤",down:"震",tuan:"亨。出入无疾，朋来无咎。",duan:"一阳来复，修身反复"},
 {name:"天雷无妄",up:"乾",down:"震",tuan:"元，亨，利，贞。其匪正有眚。",duan:"不妄为，匪正有眚"},
 {name:"山天大畜",up:"艮",down:"乾",tuan:"利贞。不家食吉。",duan:"大畜其德，不家食吉"},
 {name:"山雷颐",up:"艮",down:"震",tuan:"贞吉。观颐，自求口实。",duan:"颐养正道，慎言节食"},
 {name:"泽风大过",up:"兑",down:"巽",tuan:"栋桡，利有攸往。",duan:"栋桡之危，独立不惧"},
 {name:"坎为水",up:"坎",down:"坎",tuan:"习坎，有孚，维心亨。",duan:"习坎重险，维心亨通"},
 {name:"离为火",up:"离",down:"离",tuan:"利贞，亨。畜牝牛吉。",duan:"明两作离，畜牝牛吉"},
 {name:"泽山咸",up:"兑",down:"艮",tuan:"亨，利贞，取女吉。",duan:"二气感应，取女则吉"},
 {name:"雷风恒",up:"震",down:"巽",tuan:"亨，无咎，利贞。",duan:"恒久不已，立不易方"},
 {name:"天山遁",up:"乾",down:"艮",tuan:"亨，小利贞。",duan:"退避以明，小利贞吉"},
 {name:"雷天大壮",up:"震",down:"乾",tuan:"利贞。",duan:"阳刚壮盛，正固则吉"},
 {name:"火地晋",up:"离",down:"坤",tuan:"康侯用锡马蕃庶。",duan:"进长之象，康侯用锡"},
 {name:"地火明夷",up:"坤",down:"离",tuan:"利艰贞。",duan:"明入地中，艰贞守晦"},
 {name:"风火家人",up:"巽",down:"离",tuan:"利女贞。",duan:"正家之道，女贞为要"},
 {name:"火泽睽",up:"离",down:"兑",tuan:"小事吉。",duan:"乖离之时，小事可济"},
 {name:"水山蹇",up:"坎",down:"艮",tuan:"利西南，不利东北。",duan:"见险止步，反身修德"},
 {name:"雷水解",up:"震",down:"坎",tuan:"利西南。",duan:"险难消解，赦过宥罪"},
 {name:"山泽损",up:"艮",down:"兑",tuan:"有孚，元吉，无咎。",duan:"损下益上，有孚元吉"},
 {name:"风雷益",up:"巽",down:"震",tuan:"利有攸往，利涉大川。",duan:"损上益下，与时偕行"},
 {name:"泽天夬",up:"兑",down:"乾",tuan:"扬于王庭，孚号有厉。",duan:"决而能和，扬于王庭"},
 {name:"天风姤",up:"乾",down:"巽",tuan:"女壮，勿用取女。",duan:"阴阳相遇，女壮勿取"},
 {name:"泽地萃",up:"兑",down:"坤",tuan:"亨。王假有庙。",duan:"荟萃汇聚，王假有庙"},
 {name:"地风升",up:"坤",down:"巽",tuan:"元亨，用见大人。",duan:"积小成高，用见大人"},
 {name:"泽水困",up:"兑",down:"坎",tuan:"亨，贞，大人吉。",duan:"处困守正，大人乃吉"},
 {name:"水风井",up:"坎",down:"巽",tuan:"改邑不改井。",duan:"井养不穷，改邑不改"},
 {name:"泽火革",up:"兑",down:"离",tuan:"巳日乃孚，元亨利贞。",duan:"顺天应人，革故鼎新"},
 {name:"火风鼎",up:"离",down:"巽",tuan:"元吉，亨。",duan:"鼎新取象，元吉亨通"},
 {name:"震为雷",up:"震",down:"震",tuan:"亨。震来虩虩。",duan:"震惊百里，恐惧修省"},
 {name:"艮为山",up:"艮",down:"艮",tuan:"艮其背，不获其身。",duan:"时止则止，动静不失"},
 {name:"风山渐",up:"巽",down:"艮",tuan:"女归吉，利贞。",duan:"循序渐进，女归吉亨"},
 {name:"雷泽归妹",up:"震",down:"兑",tuan:"征凶，无攸利。",duan:"归妹失正，征凶无利"},
 {name:"雷火丰",up:"震",down:"离",tuan:"亨，王假之。",duan:"丰大光明，王假之宜"},
 {name:"火山旅",up:"离",down:"艮",tuan:"小亨，旅贞吉。",duan:"行旅在外，小亨贞吉"},
 {name:"巽为风",up:"巽",down:"巽",tuan:"小亨，利有攸往。",duan:"随风申命，柔顺有为"},
 {name:"兑为泽",up:"兑",down:"兑",tuan:"亨，利贞。",duan:"和悦相说，朋友讲习"},
 {name:"风水涣",up:"巽",down:"坎",tuan:"亨。王假有庙。",duan:"涣散得聚，王假有庙"},
 {name:"水泽节",up:"坎",down:"兑",tuan:"亨。苦节不可贞。",duan:"节制有度，苦节不可"},
 {name:"风泽中孚",up:"巽",down:"兑",tuan:"豚鱼吉，利涉大川。",duan:"诚信及豚鱼，利涉川"},
 {name:"雷山小过",up:"震",down:"艮",tuan:"亨，利贞。",duan:"小者过越，宜下不宜"},
 {name:"水火既济",up:"坎",down:"离",tuan:"亨，小利贞。",duan:"事已成矣，初吉终乱"},
 {name:"火水未济",up:"离",down:"坎",tuan:"亨，小狐汔济。",duan:"事未竟也，慎终如始"}
];
const DONG_NAMES = ["初爻","二爻","三爻","四爻","五爻","上爻"];
const DONG_DUAN = [
 "事在萌芽，宜稳扎根基，勿轻举妄动。",
 "渐入正轨，守中而行，可望小成。",
 "处多凶之位，进退宜慎，防反复波折。",
 "近君之位，承上启下，贵人可倚。",
 "君位当权，中正得位，大事可成。",
 "事已极致，宜功成身退，戒满盈之患。"
];

/* ===== 修真剧情小游戏 ===== */
const STORY_TOTAL = 16;
const REALMS = ["炼气期","筑基期","金丹期","元婴期","化神期","炼虚期","合体期","大乘期","渡劫飞升"];
const ELEMENT_SETTING = {
  木:{sect:"青木崖", fabao:"青帝拂尘", beast2:"碧玉灵鹿", gongfa:"长春功", trait:"疗愈束缚"},
  火:{sect:"焚天谷", fabao:"离火神扇", beast2:"赤焰灵狐", gongfa:"炎阳真诀", trait:"爆发焚敌"},
  土:{sect:"厚土门", fabao:"镇岳神印", beast2:"搬山神鼋", gongfa:"戊己厚土诀", trait:"防御丹道"},
  金:{sect:"锐金阁", fabao:"庚金仙剑", beast2:"金翼神鹰", gongfa:"太白剑诀", trait:"剑罡斩伐"},
  水:{sect:"玄冥宗", fabao:"碧水灵绫", beast2:"沧澜灵蛟", gongfa:"玄冥真水诀", trait:"神识玄冥"}
};
const VARIANT_DAO = {
  "实刚":{zi:"锋", role:"杀伐战修"},
  "实柔":{zi:"德", role:"丹道守修"},
  "虚刚":{zi:"雷", role:"雷幻术修"},
  "虚柔":{zi:"冥", role:"玄冥魂修"}
};
const STORY_POOL = {
  place:["藏经阁","演法台","灵泉畔","试剑石","听松崖"],
  mountain:["断魂山脉","落霞峰","幽冥谷","碧落原"],
  yao:["赤睛妖狼","墨鳞巨蟒","风灵青鸾","铁背熊王","九幽阴蛛"],
  cao:["千年灵芝","龙血草","九叶紫芝","黄精玉髓","洗髓灵花"],
  win:["险胜而归","一击退敌","诱其入阵生擒"],
  secret:["太虚幻境","古修士洞府","残天秘藏","万妖遗迹"],
  gongfa2:["《九转玄功》","《太上忘情录》","《周天衍法》","《无上真解》"],
  foe:["血河老魔","噬魂尊者","阴风鬼王","焚天散人"],
  fight:["以巧破力，反伤其元神","借灵兽之势，困敌于阵","以本命法宝硬撼，逼其退走"],
  defend:["以#固守阵地","布下大阵，消敌锋芒","身先士卒，鼓舞同门"],
  motto:["上善若水","柔弱胜刚强","天道酬勤","万物负阴而抱阳"],
  ending:["得证大道，飞升上界","褪去凡躯，位列仙班","超脱物外，逍遥天地"]
};
function hashStr(s){
  let h=2166136261;
  for(const c of s){ h^=c.charCodeAt(0); h=Math.imul(h,16777619); }
  return (h>>>0);
}
function mulberry32(a){
  return function(){
    a|=0; a=a+0x6D2B79F5|0;
    let t=Math.imul(a^a>>>15, 1|a);
    t=t+Math.imul(t^t>>>7, 61|t)^t;
    return ((t^t>>>14)>>>0)/4294967296;
  };
}
function storySetup(r, sex){
  const es = ELEMENT_SETTING[r.dayWx];
  const vd = VARIANT_DAO[r.season+r.gangRou];
  const pre = (sex==="女")
    ? (r.yinYang==="阳" ? "芷" : "黛")
    : (r.yinYang==="阳" ? "凌" : "幽");
  const daoHao = pre + vd.zi + (r.fangYuan==="方"?"真":"子");
  const startIdx = r.rootType==="天灵根" ? 1 : 0; // 天灵根进境快，起步高半截
  const life = lifeTalentOf(r, r.rootType);
  return {es, vd, daoHao, startIdx, r, sex:sex||"男", life};
}
function ageOf(birth){
  const y = Number(birth.split("-")[0]);
  if(!y) return 18;
  let a = new Date().getFullYear() - y;
  if(a<0 || a>120) a=18;
  return a;
}
function realmAt(progress, startIdx){
  if(progress >= STORY_TOTAL-1) return REALMS.length-1; // 终章飞升
  return Math.min(startIdx + Math.floor(progress/2.2), REALMS.length-2);
}
/* 修真界地图区域：与剧情章节一一对应（SVG 坐标） */
const STORY_REGIONS = [
  {ch:0,  name:"灵根觉醒 · 故里",        x:70,  y:430, desc:"你降生之地，灵根蒙尘未显，炊烟与星辰相伴的少年时光。"},
  {ch:1,  name:"初入山门 · 宗门",        x:165, y:378, desc:"古碑林立、灵气如雾，新弟子初识修行之门。"},
  {ch:2,  name:"外门试炼 · 断魂山脉",    x:255, y:412, desc:"妖兽出没的险地，外门弟子生死历炼之所。"},
  {ch:3,  name:"藏经阁 · 问经台",        x:330, y:348, desc:"万卷道藏沉眠处，亦是悟性之人的修行道场。"},
  {ch:4,  name:"心魔初劫 · 听松崖",      x:300, y:280, desc:"松风如诉，心魔易生于此静夜，亦是道心试金石。"},
  {ch:5,  name:"宗门大比 · 演法台",      x:410, y:330, desc:"十年一度论道斗法，台上台下名动一方。"},
  {ch:6,  name:"秘境探幽 · 太虚幻境",    x:500, y:262, desc:"上古遗存，机缘与凶险并存，残阵无声。"},
  {ch:7,  name:"结丹 · 丹房",            x:470, y:192, desc:"灵气凝而为丹，修行路上第一道大坎所在。"},
  {ch:8,  name:"宗门任务 · 万里行",       x:560, y:300, desc:"领命下山，走遍九州，于红尘万事中历练。"},
  {ch:9,  name:"宿敌现身 · 魔域",        x:620, y:360, desc:"魔修盘踞的腥风之地，觊觎你本命法宝。"},
  {ch:10, name:"守护之战 · 山门关",       x:560, y:412, desc:"外敌犯境，宗门存亡系于一战的要冲。"},
  {ch:11, name:"元婴 · 婴变洞",          x:650, y:244, desc:"元神化婴之所，修行由外而内、由肉入神。"},
  {ch:12, name:"红尘悟道 · 尘世",        x:690, y:322, desc:"入世见众生，于烟火悲欢中证得己道。"},
  {ch:13, name:"化神 · 神念海",          x:702, y:162, desc:"神念如海，化神之境与天地共鸣的玄奥处。"},
  {ch:14, name:"域外天魔 · 裂隙",        x:732, y:252, desc:"界外裂隙，天魔窥伺，飞升前最后的劫难。"},
  {ch:15, name:"终章 · 飞升台",          x:710, y:70,  desc:"九九雷劫落处，白鹤来迎，登仙之台。"}
];
function storyChapters(s){
  const {es,vd,daoHao,r} = s;
  const age = ageOf(getBirth());
  const rng = mulberry32(hashStr(getBirth()+"|story"));
  const pick = (arr)=> arr[Math.floor(rng()*arr.length)];
  const P = STORY_POOL;
  const root = rootOf(r);
  const beast = BEAST[r.dayWx];
  const ageTxt = age>=15 ? (age+"岁") : "少年";
  return [
    {title:"序章 · 灵根觉醒", text:
      `你于乱世之中降生，虽为凡胎，却因天生${root}而暗藏一线灵机。自记事起，便常做一个相同的梦：云雾深处，${beast}盘踞，金瞳静静望着你，似在等一句迟迟未说的嘱托。${ageTxt}那年，一场大疫席卷乡里，尸骨蔽野、哭声连月不绝，连村口那棵老槐都落尽了最后一片叶。${es.sect}一位巡世长老途经此地，见万千枯槁之中唯你眉间灵光不灭，便破例将你带回山门，亲手在你掌心写下本命法宝「${es.fabao}」四字，温热透过皮肤，烫了很久。临行那夜，你回头望了一眼炊烟故土——母亲立在村口，手搭凉棚，身影越来越小，终于小成一个找不见的点。你忽然懂了「修行」二字的分量：不是长生，是与重要之人隔着万水千山的、无可奈何。山门后的路还很长，而你才刚刚迈出第一步，鞋底还沾着故土的泥。`},
    {title:"第一章 · 初入山门", text:
      `入${es.sect}首日，晨钟未歇，你便被引至${pick(P.place)}。这里古碑林立、灵气如雾，石阶旁的老松皆已千年，枝干上凝着昨夜的露，被朝阳一照，像谁撒了一把碎星，晃得人睁不开眼。你盘膝习《${es.gongfa}》，起初只觉经脉中一丝暖流游走，如春溪破冰，怯怯的、却又执拗，屡散屡聚，不肯断。同门见你是${vd.role}，或投来艳羡，或暗藏侧目——山门虽清，人心却与世俗无异，你早看在眼里，只是不语，将那份孤傲悄悄压进了丹田。唯有灵兽「${es.beast2}」自来亲近，湿凉的鼻尖蹭你手背，死活不肯离去。后来你才懂，它选人从不看根骨，只看心。那一刻你忽然不那么孤单了，好像这清冷的山上，总算有了一个，与你同频的呼吸。`},
    {title:"第二章 · 外门试炼", text:
      `宗门遣新弟子下山历练，你随队入${pick(P.mountain)}。林深雾重，日头被树冠剪得细碎，脚下腐叶一踩便渗出暗红的水，空气里全是潮湿的铁锈味。一头${pick(P.yao)}自暗处扑出，腥风扑面，獠牙距你喉头仅三寸，你甚至看清了它瞳仁里自己惨白的脸。你不及多想，抖开「${es.fabao}」迎上，${pick(P.win)}。惊魂未定之际，你却尝到生死一线间灵机勃发的滋味——原来恐惧散尽后，人是那样清醒，连经脉里每一缕灵气的走向都看得真切。归途于岩缝间采得${pick(P.cao)}一株，就着月色炼化为资，火光映着你还在发抖的手。那一夜你对着篝火想了很久：修为不是背出来的，是拿命，一刀一刀换来的。`},
    {title:"第三章 · 藏经问道", text:
      `大比余荫，你得以踏入向来紧闭的藏经阁。万卷道藏沉眠于尘埃，你以${vd.role}之姿，在${pick(P.place)}问经台前一坐便是三月。起初贪多，什么法门都翻，笔记堆了半人高，却总在实战里使不出，像是往怀里塞了满把沙子，一松手便漏光。后来自省，方知「博而不精，反伤其根」。你只挑《${es.gongfa}》一部，昼夜参详，某一日竟从字里行间读出前人未注的一句偈，墨色极淡，像是有人用指腹反复摩挲过。你怔了许久——原来修行一道，贵在「诚」字，不在多，也不在快。窗外春雨落了又停，你第一次觉得，时间可以慢下来。`},
    {title:"第四章 · 心魔初劫", text:
      `修为渐深，瓶颈如无形之墙横在前路。那一夜${pick(P.place)}松涛如泣，旧日执念化作心魔，在你神识里翻搅出从未宣之于口的遗憾与恐惧：未尽的孝、未说出口的别、对故土深深的愧。你盘膝不言，一遍遍诵念《${es.gongfa}》清心诀，任它千般幻象加身。魔中最毒的一招，是化作母亲立在村口唤你回家，声音温柔得让你鼻酸。你喉头一哽，几乎就要应声，却终是守住了那一念清明——你想起掌心那行字，还在。历三日夜，魔影溃散，晨光落在眉间时，你觉道心比从前更坚了些，也空了些。原来心魔不是敌人，是一面照见自己的镜子，照见的，全是舍不得。`},
    {title:"第五章 · 宗门大比", grant:true, text:
      `十年一度的大比如期而至。演法台上旌旗猎猎，你以${vd.role}之姿登台，起初不过想试剑，却连败数名同门，剑下所及引得台下哗然，有人喝彩，有人嗤笑。最末一战，对手是历任天才${pick(P.foe)}的亲传弟子，招招夺命，你险象环生，肋下挨了一记，血顺着衣摆滴在台面，洇成一小朵暗花。你在那片血里忽然静了，一招险胜。长老抚须而笑，赛后赐你${pick(P.cao)}一株固本培元，又许你入藏经阁深处深造。你将所得残诀带回，灯下展卷，指腹拂过泛黄的字，心头忽地一热——原来这山上，真有人，记得你从何处来。`},
    {title:"第六章 · 秘境探幽", grant:true, text:
      `宗门倾力开启上古秘境「${pick(P.secret)}」，你凭大比之功得入名额。秘境中云海翻涌、残阵无声，越往深处灵气越浓得化不开，连呼吸都带着刺痛的甘冽，像吞下了一整座雪山。在一处崩塌的洞府里，你触到古修士残存的一缕神念——他枯坐万年，只为等一个「合眼缘」的后人。他将毕生心得${pick(P.gongfa2)}渡入你识海，末了只留一句：「莫学我，困死于此。」你忽然鼻子发酸，对着一缕将散的执念郑重一揖。临别时那缕神念散作星点，没入你眉心。出秘境那日，你分明感到体内某处枷锁，悄然松了一寸——原来有人替你，先走完了那段孤独。`},
    {title:"第七章 · 凝结金丹", text:
      `灵气在丹田越积越厚，终于到了「结丹」之坎——修行路上第一道大关，十人过其三。你闭关于${pick(P.place)}丹房四十九日，灵气如潮，却总在将凝未凝处溃散，一次次功亏一篑，唇角溢出的血把衣襟染成了暗褐。第七次失败时你几欲吐血，眼前闪过问经台那句偈——「诚」。你忽然松了手，不再强求，不再把金丹当成必须摘下的果子，只将自己放空，任灵气自在流转，像儿时躺在故土河滩上看云。某一刻，丹田「咔」地一声轻响，一枚温润金丹悄然成形，暖意顺着百骸漫开。你睁开眼，窗外不知何时已落了雪，而你已经忘了，雪，落了几天。`},
    {title:"第八章 · 宗门万里行", text:
      `金丹既成，师命你领宗门任务，走遍九州。你换下道袍，自${pick(P.mountain)}行至东海之滨，替渔村驱过海妖，为枯井引过灵泉，也在边陲小国见过妖修欺凌凡人——你${pick(P.fight)}，护下满城老幼，一个孩子往你怀里塞了颗还带着体温的糖。有个瞎眼老妪拉着你手说「仙长留步」，你不是仙长，却在她屋里坐到了天黑，听她讲了一辈子没讲完的家长里短。万里风霜磨去了你初出山门时的锐气，却也让你懂得：修行不只是登天，更是脚下，有人间；仙长二字，原是凡人给的，不是自己封的。`},
    {title:"第九章 · 宿敌现身", text:
      `本以为山门清静可守，孰料魔修「${pick(P.foe)}」循着你「${es.fabao}」的气息寻仇而至。黑云压顶、煞气逼人，他立于山门前的样子，像一幅被火烧过的画，边缘还在卷曲。你与灵兽${es.beast2}背靠背立定，一人一兽，在断壁残垣间与来敌周旋。他笑你「根骨虽佳，心却太软」，一掌将你震吐血，血沫溅在颊边，凉得刺人。你抹了抹嘴角，反倒笑了——你守的从来不是胜负，是身后的山门、灯、和那些还没走完的人。最终你${pick(P.fight)}，护住山门周全。这一战让你第一次懂得「守护」二字的重量，也第一次对手中法宝，生了杀意。`},
    {title:"第十章 · 守护之战", text:
      `外敌大举犯境，${es.sect}告急。你领${vd.role}之责，扼守${pick(P.place)}要冲。${pick(P.defend).replace("#",es.trait)}，你以身为盾、以法为城，在潮水般的攻势里一次次将同门推至身后，臂骨断了又接、接了又断。有个新入门的小师弟吓得发抖，你伸手按住他肩：「看我，别看他们。」他真的看了你，竟不再抖。力竭之际回望，山门灯火仍明，几个弟子正扶着伤者退向深处，有人回头冲你喊了一声什么，被喊声淹没。那便是值了。这一夜，你鬓角添了一缕霜，却觉得，比从前轻——原来扛过之后，人会轻。`},
    {title:"第十一章 · 孕育元婴", text:
      `守护之战后，你隐约感到金丹之内，似有稚弱神识在胎动。元婴之境，由外而内、由肉入神，是修行真正的分水岭。你再入闭关，将历年所学、所历、所伤，一并炼入那枚神念，像把一生的雪，堆成一个会呼吸的人形。恍惚间，你见到了「另一个自己」——他与你一模一样，却眼中没有惧，没有憾，只有一片澄明，朝你伸出手。你这才发现，自己一直紧攥着那些舍不得放下的东西。你伸手与他相握，两道身影重合的刹那，元婴成形，轻得像一声叹息。你终于明白：所谓元婴，不过是，终于接纳了全部的自己。`},
    {title:"第十二章 · 红尘悟道", grant:true, text:
      `功成名就后，师命你入世行走。你换下道袍混入红尘，见过稚子初啼，也见过白发人送黑发人；见过市井贪嗔，也见过布衣情深。曾有一富商以万金求你延寿，你摇头，他骂你假清高；也曾有乞儿分你半块冷饼，你受了，坐下来与他聊到日暮，他笑着说自己今天，赚到了。两种人，你都记得。某一夜灯下，你忽有所悟，提笔写下「${pick(P.motto)}」六字，墨迹未干便被窗缝漏进的风吹得发抖。返山那日，过往卡顿之处竟水到渠成——你这才懂，最高之道不在山上，在人间，在那些留不住、却忘不掉的人里。`},
    {title:"第十三章 · 化神之境", text:
      `元婴既固，你开始触碰「神念」的门槛。化神之境，要与天地共鸣，而非与天地争夺。你独上${pick(P.place)}神念海，面对无边寂静，竟生出一种「我即天地、天地即我」的辽阔，仿佛举手便可摘星、垂目便能生春。可这份辽阔也藏着傲慢的苗头——你险些迷失在「无所不能」的错觉里，以为自己已超然物外，再不必为人间那些微小的事动心。幸而${es.beast2}一声轻鸣将你唤回，湿凉的鼻尖抵着你腕骨，提醒你：你仍是那个，会为人间动心的人。你冷汗涔涔地睁眼，明白化神不止是力量的跃迁，更是心性的试炼：能容得下自己渺小，才容得下天地。`},
    {title:"第十四章 · 域外天魔", text:
      `飞升在即，界外裂隙却骤然洞开。域外天魔循着你将成未成的道果而来，它们不言不语，只将你最深的无明勾成实质——是你对母亲的愧，对宿敌的杀意，对长生的执，一件件摊开在你面前，像翻一本不愿再看的书。你以${es.trait}御敌，${pick(P.fight)}，却也险些被其一缕魔念夺了心神，眼睁睁看着自己的手，要去掐灭护法灵兽的呼吸。那一瞬你几乎投降，直到想起红尘里那个分你冷饼的乞儿、山门前发抖的小师弟。你咬破舌尖，以痛醒神，一剑斩断了魔念与自己的最后一丝牵缠。原来要飞升的，从来不是无牵无挂的人，是牵绊最深、却不肯放的人。`},
    {title:"终章 · 渡劫飞升", text:
      `九重天劫如期而降，雷光如龙，天地为之失色。${beast}与${es.beast2}一左一右为你护法，你举「${es.fabao}」硬撼雷劫，每一道落雷都似要将神魂碾碎，却又在碎裂处重生，痛到后来，竟生出几分欢喜——原来碎裂，是为了重新长好。第九道雷落尽时，你已不记得自己是谁，只记得「要活着上去」——为了那些留不住的人。劫散云开，白鹤衔书自九天而落，你${pick(P.ending)}。临去前你最后回望了一眼人间：山门灯火依旧，有个新入门的小弟子，正仰头望着你离去的方向，眼里盛满了你当年的光。\n\n（你的修真传说，至此圆满。可「重修」再走一遍别样机缘，或去「记事录」续写自己的故事。）`}
  ];
}
function getStory(){
  try{ return JSON.parse(localStorage.getItem("mingge_story")) || {birth:"",progress:0}; }
  catch(e){ return {birth:"",progress:0}; }
}
function setStory(obj){ localStorage.setItem("mingge_story", JSON.stringify(obj)); }
function renderStory(){
  const b = getBirth();
  const wrap = document.getElementById("storyWrap");
  const nextBtn = document.getElementById("storyNext");
  const resetBtn = document.getElementById("storyReset");
  if(!b){
    wrap.innerHTML = '<div class="j-empty">尚未推演命格。先去「命格」页输入生日，开启你的修真传说。</div>';
    nextBtn.classList.add("hidden"); resetBtn.classList.add("hidden");
    return;
  }
  const stored = getStory();
  const progress = stored.birth===b ? (stored.progress||0) : 0;
  const [y,m,d] = b.split("-").map(Number);
  const r = compute(y,m,d);
  const s = storySetup(r, getSex());
  const chapters = storyChapters(s);
  const curRealm = REALMS[realmAt(progress, s.startIdx)];

  let logHtml = "", prevRealm = s.startIdx;
  for(let p=0; p<=progress && p<chapters.length; p++){
    const rm = realmAt(p, s.startIdx);
    if(p>0 && rm>prevRealm){
      logHtml += `<div class="story-break">⤴ 突破！你于${REALMS[prevRealm]}圆满，破境而入 <b>${REALMS[rm]}</b></div>`;
    }
    prevRealm = rm;
    const ch = chapters[p];
    logHtml += `<div class="j-item"><div class="j-title">${ch.title}</div><div class="j-body">${ch.text}</div></div>`;
  }
  const done = progress >= chapters.length-1;
  renderMap(progress);
  wrap.innerHTML = `
    <div class="story-setup">
      <div class="ss-row"><span>道号</span><b>${s.daoHao}</b></div>
      <div class="ss-row"><span>宗门</span><b>${s.es.sect}</b></div>
      <div class="ss-row"><span>本命法宝</span><b>${s.es.fabao}</b></div>
      <div class="ss-row"><span>灵兽</span><b>${s.es.beast2}</b></div>
      <div class="ss-row"><span>修行路数</span><b>${ROAD[r.fangYuan].name}</b></div>
    </div>
    <div class="story-realm">当前境界 · <b>${curRealm}</b><span class="sr-sub">　${progress+1}/${chapters.length} 章</span></div>
    <div class="story-log">${logHtml}</div>
    ${ done ? '<div class="story-end">☯ 你的修真传说已圆满。可「重修」再走一遍，继续你的修真之旅。</div>' : '' }`;
  nextBtn.classList.toggle("hidden", done);
  resetBtn.classList.toggle("hidden", progress===0);
}
function storyExpReward(progress){
  // 过剧情送经验：越靠后的章节，修为奖励越高（成为经验主来源）
  const t = Math.min(progress, REALMS.length-2);
  return Math.round(REALM_EXP[t]*0.5) + 40;
}
function storyAdvance(){
  const b = getBirth(); if(!b) return;
  const stored = getStory();
  let progress = stored.birth===b ? (stored.progress||0) : 0;
  if(progress >= STORY_TOTAL-1) return;
  progress++;
  setStory({birth:b, progress});
  const beforeLen = (getGongfaData()||{ids:[]}).ids.length;
  ensureGongfa();
  // 过剧情送经验：推进剧情即获修为（剧情是经验主来源，吐纳仅作补充）；悟性加成
  const st0 = getCult() || newCult(b);
  const aw = getAttr();
  const wu = (aw && aw.locked) ? (aw.wuxing||0) : 0;
  st0.exp += Math.round(storyExpReward(progress) * (1 + wu*0.03));
  applyRealmUp(st0); setCult(st0);
  if(GONGFA_GRANT.includes(progress)){
    const g=getGongfaData();
    if(g && g.ids.length>beforeLen){
      const gf=gongfaById(g.ids[g.ids.length-1]);
      if(gf) showToast("习得新功法《"+gf.name+"》！去「修炼·已习功法」运使");
    }
  }
  renderStory();
  const log = document.querySelector(".story-log");
  if(log) log.scrollIntoView({behavior:"smooth", block:"end"});
}
function storyReset(){
  if(!confirm("重修将清空当前剧情进度，从序章重新开始。确定？")) return;
  const b = getBirth();
  setStory({birth:b, progress:0});
  renderStory();
}

/* ===== 修真界地图 ===== */
function renderMap(progress){
  const wrap=document.getElementById("storyMap");
  if(!wrap) return;
  const W=760, H=500;
  const lit = (ch)=> ch<=progress;
  const active = progress;
  const regs=STORY_REGIONS;
  let svg = `<svg viewBox="0 0 ${W} ${H}" class="map-svg" role="img" aria-label="修真界地图">`;
  svg += `<defs>`+
    `<radialGradient id="mapglow" cx="50%" cy="50%" r="50%">`+
      `<stop offset="0%" stop-color="rgba(95,224,207,.45)"/>`+
      `<stop offset="100%" stop-color="rgba(95,224,207,0)"/></radialGradient>`+
    `<linearGradient id="mapbg" x1="0" y1="0" x2="0" y2="1">`+
      `<stop offset="0%" stop-color="rgba(32,26,50,.62)"/>`+
      `<stop offset="100%" stop-color="rgba(13,11,21,.72)"/></linearGradient></defs>`;
  // 背景
  svg += `<rect x="0" y="0" width="${W}" height="${H}" fill="url(#mapbg)" rx="16"/>`;
  // 远山装饰
  svg += `<path d="M0 ${H} L130 ${H-100} L250 ${H-45} L390 ${H-120} L530 ${H-55} L660 ${H-130} L${W} ${H-65} L${W} ${H} Z" fill="rgba(70,56,104,.16)"/>`;
  // 连线（已点亮区域之间金色虚线，未至暗灰虚线）
  for(let i=1;i<regs.length;i++){
    const a=regs[i-1], b=regs[i];
    if(lit(b.ch))
      svg += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="rgba(212,175,55,.55)" stroke-width="2.5" stroke-dasharray="7 5"/>`;
    else
      svg += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="rgba(150,150,170,.18)" stroke-width="1.5" stroke-dasharray="3 6"/>`;
  }
  // 区域节点
  regs.forEach(rg=>{
    const on=lit(rg.ch), isAct = rg.ch===active;
    const fill = !on ? "rgba(130,130,150,.32)" : (isAct ? "#5fe0cf" : "#d4af37");
    const rad = isAct ? 10 : 7;
    if(isAct) svg += `<circle cx="${rg.x}" cy="${rg.y}" r="28" fill="url(#mapglow)"/>`;
    svg += `<circle cx="${rg.x}" cy="${rg.y}" r="${rad}" fill="${fill}" stroke="${isAct?'#fff':(on?'rgba(212,175,55,.85)':'rgba(255,255,255,.35)')}" stroke-width="2"/>`;
    const short = rg.name.split(" · ")[1]||rg.name;
    svg += `<text x="${rg.x}" y="${rg.y+rad+16}" class="map-label${on?' on':''}${isAct?' act':''}" text-anchor="middle">${rg.ch+1}. ${short}</text>`;
  });
  svg += `</svg>`;
  const cur = regs[Math.min(active, regs.length-1)];
  wrap.innerHTML = svg +
    `<div class="map-legend"><span><i class="lg act"></i>当前</span><span><i class="lg on"></i>已踏</span><span><i class="lg off"></i>未至</span></div>`+
    `<div class="map-info"><span class="map-cur">当前所在 · <b>${cur.name}</b></span><span class="map-prog">已踏 ${progress+1}/${regs.length} 境</span></div>`+
    `<p class="map-desc">${cur.desc}　—— 推进剧情，点亮更多修真秘境。</p>`;
}

/* ===== 五行功法库（属性锁定 · 剧情获得） ===== */
const GONGFA = {
  木:[
    {id:"mu_changchun", name:"长春功", grade:"玄阶下", elem:"木", desc:"木气生生不息，疗愈续命。运使时每回合回复自身气血。", battle:{heal:0.16}},
    {id:"mu_fu", name:"青藤缚灵诀", grade:"玄阶中", elem:"木", desc:"藤蔓缠身，束缚敌手，令其攻势锐减。", battle:{weaken:0.22}},
    {id:"mu_du", name:"腐木毒煞功", grade:"玄阶上", elem:"木", desc:"以毒入道，蚀敌真元，回合持续掉血。", battle:{dot:0.15}},
    {id:"mu_wanchun", name:"万木回春经", grade:"地阶", elem:"木", desc:"群木共鸣之大愈术，回复极厚。", battle:{heal:0.28}}
  ],
  火:[
    {id:"huo_yang", name:"炎阳真诀", grade:"玄阶下", elem:"火", desc:"炽炎焚身，爆发灼烧，攻出额外伤害。", battle:{crit:0.22}},
    {id:"huo_lie", name:"离火焚天术", grade:"玄阶中", elem:"火", desc:"烈焰焚天，伤害加成极高。", battle:{power:0.30}},
    {id:"huo_zha", name:"九霄雷火诀", grade:"玄阶上", elem:"火", desc:"雷火相激，亦伤亦控。", battle:{crit:0.15, weaken:0.12}},
    {id:"huo_xin", name:"心焰煅魂录", grade:"地阶", elem:"火", desc:"心火煅魂，焚敌于无形。", battle:{power:0.40}}
  ],
  土:[
    {id:"tu_hou", name:"戊己厚土诀", grade:"玄阶下", elem:"土", desc:"厚土载物，护体减伤。", battle:{def:0.20}},
    {id:"tu_zhen", name:"镇岳神印诀", grade:"玄阶中", elem:"土", desc:"镇封之势，削弱敌攻并护身。", battle:{weaken:0.15, def:0.12}},
    {id:"tu_dan", name:"丹元养炁功", grade:"玄阶上", elem:"土", desc:"丹道养炁，回复气血兼护体。", battle:{heal:0.12, def:0.12}},
    {id:"tu_wuji", name:"无量厚土经", grade:"地阶", elem:"土", desc:"土德无量，大减伤。", battle:{def:0.32}}
  ],
  金:[
    {id:"jin_tai", name:"太白剑诀", grade:"玄阶下", elem:"金", desc:"庚金剑罡，斩伐增伤。", battle:{power:0.22}},
    {id:"jin_geng", name:"庚金破甲术", grade:"玄阶中", elem:"金", desc:"破甲之利，伤害加成。", battle:{power:0.32}},
    {id:"jin_zhan", name:"斩伐真诀", grade:"玄阶上", elem:"金", desc:"肃杀斩伐，爆发与破甲兼具。", battle:{crit:0.18, power:0.16}},
    {id:"jin_wu", name:"无锋剑心录", grade:"地阶", elem:"金", desc:"剑心通明，攻守俱佳。", battle:{power:0.26, def:0.14}}
  ],
  水:[
    {id:"shui_xuan", name:"玄冥真水诀", grade:"玄阶下", elem:"水", desc:"玄冥之水，神识通玄，护体减伤。", battle:{def:0.18}},
    {id:"shui_bi", name:"碧水灵绫术", grade:"玄阶中", elem:"水", desc:"柔水缠身，束缚敌手。", battle:{weaken:0.20}},
    {id:"shui_hua", name:"化血生肌诀", grade:"玄阶上", elem:"水", desc:"化血生肌，回复气血。", battle:{heal:0.18}},
    {id:"shui_wang", name:"碧落玄渊录", grade:"地阶", elem:"水", desc:"玄渊之力，蚀敌真元。", battle:{dot:0.18}}
  ]
};
const GONGFA_EFFECT_TXT = {heal:"每回合回血", weaken:"削弱敌攻", dot:"持续蚀血", power:"伤害加成", crit:"爆发增伤", def:"减伤护体"};
const GONGFA_GRANT = [5,6,12]; // 剧情中可得功法的章节（第五章·大比 / 第六章·秘境 / 第十二章·红尘悟道）

function learnableElems(r, rootType){
  if(rootType==="天灵根" || rootType==="单灵根") return [r.dayWx];
  if(rootType==="双灵根" || rootType==="伪灵根") return [r.dayWx, r.auxWx];
  return ["木","火","土","金","水"]; // 杂灵根：五行皆通
}
function gongfaById(id){
  for(const e in GONGFA){ const f=GONGFA[e].find(g=>g.id===id); if(f) return f; }
  return null;
}
function getGongfaData(){ try{ return JSON.parse(localStorage.getItem("mingge_gongfa")); }catch(e){ return null; } }
function setGongfaData(o){ localStorage.setItem("mingge_gongfa", JSON.stringify(o)); }
function getEquip(){ const e=localStorage.getItem("mingge_equip"); const g=getGongfaData(); if(g && g.ids.includes(e)) return e; return g?g.ids[0]:null; }
function setEquip(id){ localStorage.setItem("mingge_equip", id); }
function poolOf(b){
  const [y,m,d]=b.split("-").map(Number); const r=compute(y,m,d);
  const elems=learnableElems(r, r.rootType); const pool=[];
  elems.forEach(e=> GONGFA[e].forEach(g=> pool.push(g.id)));
  return pool;
}
function grantGongfaFromStory(b, idx){
  const g=getGongfaData(); if(!g || g.birth!==b) return;
  const pool=poolOf(b);
  const rng=mulberry32(hashStr(b+"|gf"+idx));
  const id=pool[Math.floor(rng()*pool.length)]; // 固定映射：同一(b,idx)恒得同一功法，重复调用幂等
  if(!g.ids.includes(id)){ g.ids.push(id); setGongfaData(g); }
}
function ensureGongfa(){
  const b=getBirth(); if(!b) return;
  let g=getGongfaData();
  if(!g || g.birth!==b){
    const [y,m,d]=b.split("-").map(Number); const r=compute(y,m,d);
    const starter=GONGFA[r.dayWx][0].id;
    g={birth:b, ids:[starter], levels:{[starter]:1}};
    setGongfaData(g); setEquip(starter);
  }
  const st=getStory();
  if(st && st.birth===b){
    GONGFA_GRANT.forEach(idx=>{ if((st.progress||0) >= idx) grantGongfaFromStory(b, idx); });
  }
}
function renderGongfa(){
  const wrap=document.getElementById("cultGongfa");
  if(!wrap) return;
  const b=getBirth(); if(!b) return;
  const g=getGongfaData(); if(!g) return;
  const [y,m,d]=b.split("-").map(Number); const r=compute(y,m,d);
  const elems=learnableElems(r, r.rootType);
  const eq=getEquip();
  const owned=g.ids.map(id=>gongfaById(id)).filter(Boolean);
  const chips=owned.map(gf=>{
    const active = gf.id===eq ? " active" : "";
    const lv = gongfaLevel(gf.id);
    const ctrl = gf.id===eq
      ? `<button class="gf-train" data-id="${gf.id}">勤修 → Lv.${lv+1}<i class="gf-cost">${lv*15}修为</i></button>`
      : `<span class="gf-lv">Lv.${lv}</span>`;
    return `<span class="gf-chip${active}" data-id="${gf.id}"><b>${esc(gf.name)}</b><i>${gf.grade}·${gf.elem}</i>${ctrl}</span>`;
  }).join("");
  const elemTxt = elems.map(e=> ELEMENT_CHAR[e]+"系").join("、");
  const eqGf=gongfaById(eq);
  let detail="";
  if(eqGf){
    const eff=Object.keys(eqGf.battle||{}).map(k=> GONGFA_EFFECT_TXT[k]||k).join("、") || "无特殊战效（基础功法）";
    const lv=gongfaLevel(eq);
    const spd=(gongfaLevelMul()*100-100).toFixed(0);
    detail=`<div class="gf-detail">当前运使：<b>${esc(eqGf.name)}</b>（${eqGf.elem}系 · ${eqGf.grade} · Lv.${lv}）<br><span class="gf-desc">${esc(eqGf.desc)}</span><br>战效：${eff}<br><span class="gf-spd">功法勤修为修炼速度贡献 +${spd}%（每级 +4%）</span></div>`;
  }
  wrap.innerHTML =
    `<div class="field-label">已习功法 · 点选运使 · 可勤修</div>`+
    `<p class="hint">功法依灵根属性修习：你仅可修习 <b>${elemTxt}</b> 功法。切换功法可改变出战五行与战效；<b>勤修</b>提升功法等级，直接加快你的修炼速度。</p>`+
    `<div class="gf-list">${chips}</div>`+
    detail;
  wrap.querySelectorAll(".gf-chip").forEach(c=> c.addEventListener("click", ()=>{
    setEquip(c.dataset.id); renderGongfa();
    showToast("已运使《"+gongfaById(c.dataset.id).name+"》");
  }));
  wrap.querySelectorAll(".gf-train").forEach(btn=> btn.addEventListener("click",(e)=>{
    e.stopPropagation(); trainGongfa(btn.dataset.id);
  }));
}
function trainGongfa(id){
  const b=getBirth(); if(!b) return;
  const g=getGongfaData(); if(!g || !g.ids.includes(id)) return;
  if(!g.levels) g.levels={};
  const gf=gongfaById(id); if(!gf) return;
  const lv=g.levels[id]||1;
  if(lv>=9){ showToast("《"+gf.name+"》已臻至 Lv.9 大圆满"); return; }
  const cost=lv*15;
  const st=getCult();
  if(st.exp < cost){ showToast("修为不足，需 "+cost+" 方可勤修（当前 "+Math.floor(st.exp)+"）"); return; }
  st.exp -= cost; applyRealmUp(st); setCult(st);
  g.levels[id]=lv+1; setGongfaData(g);
  showToast("《"+gf.name+"》勤修至 Lv."+(lv+1)+"，修炼速度 +4%！");
  renderCult();
}

/* ===== 初始属性分配（影响修炼速度与机缘） ===== */
const ATTR_DEFS = [
  {key:"gengu",  name:"根骨", desc:"根骨越厚，吐纳打坐越快，修炼速度越高。"},
  {key:"wuxing", name:"悟性", desc:"悟性越高，过剧情所得修为越多，勤修功法更顺。"},
  {key:"jiyuan", name:"机缘", desc:"机缘越盛，斗妖兽时掉落灵草功法之率越高。"},
  {key:"daoxin", name:"道心", desc:"道心越坚，斗妖兽时受创越轻，处下风亦稳。"}
];
const ATTR_TOTAL = 12; // 开局自由分配点
function getAttr(){ try{ return JSON.parse(localStorage.getItem(K_ATTR)); }catch(e){ return null; } }
function setAttr(o){ localStorage.setItem(K_ATTR, JSON.stringify(o)); }
function freshAttr(birth){ return {birth, gengu:0, wuxing:0, jiyuan:0, daoxin:0, points:ATTR_TOTAL, locked:false}; }
// 根骨 → 修炼速度倍率
function attrSpeedMul(){
  const a=getAttr(); if(!a || !a.locked) return 1;
  return 1 + (a.gengu||0)*0.05; // 每点 +5%
}
// 功法等级 → 修炼速度倍率
function gongfaLevel(id){
  const g=getGongfaData(); if(!g || !g.levels) return 1;
  return g.levels[id] || 1;
}
function gongfaLevelMul(){
  const eq=getEquip();
  return 1 + (gongfaLevel(eq)-1)*0.04; // 每级 +4%
}
// 综合修炼速度倍率：灵根天赋 × 根骨 × 功法等级
function cultSpeed(){
  const b=getBirth(); if(!b) return 1;
  const [y,m,d]=b.split("-").map(Number);
  const rootSpeed=ROOTS[compute(y,m,d).rootType].speed;
  return rootSpeed * attrSpeedMul() * gongfaLevelMul();
}
// 属性分配面板
function renderAttrPanel(){
  const mask=document.getElementById("attrMask"); if(!mask) return;
  const b=getBirth(); if(!b) return;
  let a=getAttr();
  if(a && a.birth===b && a.locked){ mask.classList.add("hidden"); return; }
  if(!a || a.birth!==b){ a=freshAttr(b); setAttr(a); }
  const list=document.getElementById("attrList");
  list.innerHTML = ATTR_DEFS.map(d=>{
    const v=a[d.key]||0;
    return `<div class="attr-row" data-key="${d.key}">`+
      `<div class="attr-info"><b>${d.name}</b><span>${d.desc}</span></div>`+
      `<div class="attr-ctrl"><button class="attr-minus" data-key="${d.key}">−</button>`+
      `<span class="attr-val">${v}</span>`+
      `<button class="attr-plus" data-key="${d.key}">+</button></div>`+
    `</div>`;
  }).join("");
  document.getElementById("attrPoints").textContent = a.points;
  list.querySelectorAll(".attr-plus").forEach(btn=> btn.addEventListener("click",()=>{
    const a2=getAttr(); if((a2.points||0)<=0){ showToast("点数已分配完"); return; }
    a2[btn.dataset.key]=(a2[btn.dataset.key]||0)+1; a2.points--; setAttr(a2); renderAttrPanel();
  }));
  list.querySelectorAll(".attr-minus").forEach(btn=> btn.addEventListener("click",()=>{
    const a2=getAttr(); if((a2[btn.dataset.key]||0)<=0) return;
    a2[btn.dataset.key]--; a2.points++; setAttr(a2); renderAttrPanel();
  }));
  mask.classList.remove("hidden");
}
function confirmAttr(){
  const a=getAttr(); if(!a) return;
  if((a.points||0)>0){ showToast("还有 "+a.points+" 点未分配，先分完再确认"); return; }
  a.locked=true; setAttr(a);
  const mask=document.getElementById("attrMask"); if(mask) mask.classList.add("hidden");
  showToast("道途已定，修行自此而始。");
  renderCult();
}

/* ===== 修炼 / 打斗 ===== */
const REALM_EXP = [60,140,280,480,760,1120,1600,2200,999999]; // 各境界晋阶所需修为（末位为满）
function getCult(){ try{ return JSON.parse(localStorage.getItem("mingge_cult")); }catch(e){ return null; } }
function setCult(o){ localStorage.setItem("mingge_cult", JSON.stringify(o)); }
function newCult(birth){ return {birth, realmIdx:0, exp:0, lastTick:Date.now(), wins:0, losses:0, streak:0, bag:[]}; }
function applyRealmUp(st){
  while(st.realmIdx < REALMS.length-1 && st.exp >= REALM_EXP[st.realmIdx]){
    st.exp -= REALM_EXP[st.realmIdx]; st.realmIdx++;
  }
  if(st.realmIdx >= REALMS.length-1){ st.realmIdx = REALMS.length-1; st.exp = REALM_EXP[st.realmIdx]; }
}
function accrueIdle(){
  const b=getBirth(); if(!b) return;
  let st=getCult();
  if(!st || st.birth!==b){ st=newCult(b); setCult(st); }
  const now=Date.now();
  const dt=(now - st.lastTick)/1000;
  if(dt>1 && st.realmIdx < REALMS.length-1){
    const speed=cultSpeed();
    const perSec=0.03*speed; // 自动吐纳：基础约 33 秒聚 1 修为，受灵根/根骨/功法等级加成，收益不高仅为补充
    let gain=dt*perSec;
    const cap=3600*perSec; // 离线最多补 1 小时
    if(gain>cap) gain=cap;
    st.exp += gain; applyRealmUp(st);
  }
  st.lastTick=now; setCult(st);
}
function renderCult(){
  const b=getBirth();
  const empty=document.getElementById("cultEmpty");
  const main=document.getElementById("cultMain");
  if(!b){
    empty.style.display="block"; main.classList.add("hidden");
    const bx=document.getElementById("cultBattle"); if(bx) bx.classList.add("hidden");
    return;
  }
  empty.style.display="none"; main.classList.remove("hidden");
  ensureGongfa();
  renderAttrPanel();
  accrueIdle();
  const st=getCult();
  const [y,m,d]=b.split("-").map(Number); const r=compute(y,m,d);
  const s=storySetup(r);
  const isMax = st.realmIdx>=REALMS.length-1;
  const need = isMax?1:REALM_EXP[st.realmIdx];
  const pct = isMax?100:Math.min(100, Math.floor(st.exp/need*100));
  const cp = 50 + st.realmIdx*45;
  document.getElementById("cultDao").textContent = s.daoHao;
  document.getElementById("cultRealm").textContent = REALMS[st.realmIdx];
  document.getElementById("cultSect").textContent = s.es.sect;
  document.getElementById("cultFabao").textContent = s.es.fabao;
  document.getElementById("cultBeast").textContent = s.es.beast2;
  document.getElementById("cultCP").textContent = cp;
  const rootEl=document.getElementById("cultRoot");
  if(rootEl) rootEl.textContent = rootOf(r) + " · 修炼速度 ×" + cultSpeed().toFixed(2);
  const attrEl=document.getElementById("cultAttr");
  if(attrEl){
    const a=getAttr();
    if(a && a.locked){
      attrEl.innerHTML = ATTR_DEFS.map(d=>`<span class="ca-item">${d.name} <b>${a[d.key]||0}</b></span>`).join("");
    } else {
      attrEl.innerHTML = '<span style="color:var(--muted);font-size:13px;">尚未择定道途属性，分配后可加成修炼与机缘。</span>';
    }
  }
  document.getElementById("cultXpTxt").textContent = isMax ? "已臻化境 · 圆满" : (Math.floor(st.exp)+" / "+REALM_EXP[st.realmIdx]+" 修为");
  document.getElementById("cultXpFill").style.width = pct+"%";
  document.getElementById("cultWin").textContent = "胜 "+st.wins;
  document.getElementById("cultLose").textContent = "负 "+st.losses;
  document.getElementById("cultStreak").textContent = "连胜 "+(st.streak||0);
  const bagEl=document.getElementById("cultBag");
  bagEl.innerHTML = st.bag.length
    ? st.bag.map(x=>`<span class="bag-item">${esc(x)}</span>`).join("")
    : '<span style="color:var(--muted);font-size:13px;">尚无所得，去斗妖兽试运气。</span>';
  renderGongfa();
  renderLife();
}
function cultMeditate(){
  const b=getBirth(); if(!b) return;
  accrueIdle();
  const st=getCult();
  const before=st.realmIdx;
  const speed=cultSpeed();
  const gain = Math.round((3 + Math.floor(Math.random()*4)) * speed); // 3..6，受灵根/根骨/功法等级加成
  st.exp += gain; applyRealmUp(st);
  setCult(st); renderCult();
  if(st.realmIdx>before) showToast("破境！晋入 "+REALMS[st.realmIdx]);
  else showToast("聚灵 +"+gain+" 修为");
  const btn=document.getElementById("cultMeditate");
  const t=btn.textContent; btn.disabled=true; btn.textContent="吐纳中…";
  setTimeout(()=>{ btn.disabled=false; btn.textContent=t; }, 550);
}
function elementBattleRel(a,b){
  if(KE[a]===b) return {pMul:1.6, mMul:1.0, cls:"good", label:"你克"+b+" · 大占上风"};
  if(KE[b]===a) return {pMul:1.0, mMul:1.6, cls:"bad", label:b+"克你 · 处下风"};
  if(a===b) return {pMul:1.0, mMul:1.0, cls:"neutral", label:"同属"+a+" · 旗鼓相当"};
  return {pMul:1.0, mMul:1.0, cls:"neutral", label:"势均力敌"};
}
function cultFight(){
  const b=getBirth(); if(!b) return;
  accrueIdle();
  const st=getCult();
  const [y,m,d]=b.split("-").map(Number); const r=compute(y,m,d);
  const realmIdx=st.realmIdx;
  // 运使功法（决定出战五行与战效）
  const gf=gongfaById(getEquip()) || GONGFA[r.dayWx][0];
  const pElem=gf.elem;
  const batt=gf.battle||{};
  const pAtkMul=1+(batt.power||0)+(batt.crit||0);
  const mAtkMul=1-(batt.weaken||0);
  let pDefMul=1-(batt.def||0);
  // 道心 → 受创减轻
  const aw=getAttr();
  const dx = (aw && aw.locked) ? (aw.daoxin||0) : 0;
  if(dx>0) pDefMul *= (1 - Math.min(0.30, dx*0.015)); // 每点 -1.5%，封顶 -30%
  // 生活技艺战前增益（一次性消耗品）
  let lb=null;
  if(st.nextLifeBuff){ lb=st.nextLifeBuff; st.nextLifeBuff=null; }
  const lifeBonus = (lb && lb.kind==="bonus") ? lb.val : 0;
  const lifeHeal  = (lb && lb.kind==="heal")  ? lb.val : 0;
  const rng=mulberry32(((Date.now()>>>0) ^ hashStr(b)) >>> 0);
  const elems=["木","火","土","金","水"];
  const mon={ name:STORY_POOL.yao[Math.floor(rng()*STORY_POOL.yao.length)],
              elem:elems[Math.floor(rng()*5)], lvl:realmIdx + (rng()<0.35?1:0) };
  const rel=elementBattleRel(pElem, mon.elem);
  const pHp0=110 + realmIdx*70 + Math.floor(Math.random()*30);
  let pAtk=20 + realmIdx*12 + Math.floor(Math.random()*8);
  if(lb && lb.kind==="atk") pAtk += lb.val;
  const mHp0=95 + realmIdx*62 + Math.floor(Math.random()*26);
  const mAtk=17 + realmIdx*11 + Math.floor(Math.random()*7);
  let pHP=pHp0, mHP=mHp0, round=0;
  const log=[];
  while(pHP>0 && mHP>0 && round<40){
    round++;
    let dmg=Math.round(pAtk*pAtkMul*rel.pMul*(1+lifeBonus)*(0.85+Math.random()*0.3));
    mHP-=dmg;
    log.push({cls:"p", html:`第${round}回合 · 你运起《${esc(gf.name)}》攻出 <b>${dmg}</b> 伤${rel.pMul>1?"（克制·增伤）":""}`});
    if(mHP<=0){ log.push({cls:"p", html:`<b>${esc(mon.name)}</b> 灵识溃散，伏诛！`}); break; }
    let mdmg=Math.round(mAtk*mAtkMul*rel.mMul*(0.85+Math.random()*0.3)*pDefMul);
    pHP-=mdmg;
    log.push({cls:"m", html:`<b>${esc(mon.name)}</b> 反扑，你受 <b>${mdmg}</b> 伤${rel.mMul>1?"（克制·你处下风）":""}`});
    if(pHP<=0){ log.push({cls:"m", html:`你不敌 <b>${esc(mon.name)}</b>，灵力耗尽，败退。`}); break; }
    if(batt.heal){
      const h=Math.round(pHp0*(batt.heal)); pHP=Math.min(pHp0, pHP+h);
      log.push({cls:"p", html:`《${esc(gf.name)}》回春，你回复 <b>${h}</b> 气血`});
    }
    if(lifeHeal){
      const h=Math.round(pHp0*lifeHeal); pHP=Math.min(pHp0, pHP+h);
      log.push({cls:"p", html:`生活技艺庇佑，你回复 <b>${h}</b> 气血`});
    }
    if(batt.dot){
      const dt=Math.round(mHp0*(batt.dot)); mHP-=dt;
      log.push({cls:"p", html:`《${esc(gf.name)}》蚀血，敌再损 <b>${dt}</b>`});
      if(mHP<=0){ log.push({cls:"p", html:`<b>${esc(mon.name)}</b> 灵识溃散，伏诛！`}); break; }
    }
  }
  const win = mHP<=0 && pHP>0;
  let resultCls, resultTxt;
  if(win){
    const before=st.realmIdx;
    const reward=Math.round(REALM_EXP[realmIdx]*0.45) + 12 + Math.floor(Math.random()*22);
    st.exp += reward; applyRealmUp(st);
    st.wins++; st.streak=(st.streak||0)+1;
    let drop="";
    const ji = (aw && aw.locked) ? (aw.jiyuan||0) : 0;
    const r1 = Math.min(0.85, 0.50 + ji*0.04); // 机缘 → 灵草掉落率提升
    const r2 = Math.min(0.95, 0.70 + ji*0.03); // 机缘 → 功法残卷掉落率提升
    const dr=Math.random();
    if(dr<r1){ drop=STORY_POOL.cao[Math.floor(Math.random()*STORY_POOL.cao.length)]; }
    else if(dr<r2){ drop="「"+STORY_POOL.gongfa2[Math.floor(Math.random()*STORY_POOL.gongfa2.length)]+"」残卷"; }
    if(drop && !st.bag.includes(drop)) st.bag.push(drop);
    const broke = st.realmIdx>before;
    resultCls="win";
    resultTxt="胜！得修为 +"+reward + (broke?(" ｜ 破境 "+REALMS[st.realmIdx]):"") + (drop?(" ｜ 拾得 "+drop):"");
  } else {
    st.losses++; st.streak=0;
    resultCls="lose"; resultTxt="败。灵力损耗，再整旗鼓便是。";
  }
  setCult(st);

  const box=document.getElementById("cultBattle");
  box.innerHTML =
    `<div class="battle-mon"><div class="bm-info">`+
      `<div class="bm-name">${esc(mon.name)}</div>`+
      `<div class="bm-elem">你的功法 <b>《${esc(gf.name)}》</b>(${gf.elem}) ｜ 妖兽 <b>${mon.elem}</b> ｜ 第 ${mon.lvl+1} 重妖</div>`+
    `</div><div class="bm-rel ${rel.cls}">${rel.label}</div></div>`+
    `<div class="battle-log">`+log.map(l=>`<div class="bl ${l.cls}">${l.html}</div>`).join("")+`</div>`+
    `<div class="battle-result ${resultCls}">${resultTxt}</div>`;
  box.classList.remove("hidden");
  renderCult();
  box.scrollIntoView({behavior:"smooth", block:"center"});
}
function cultReset(){
  if(!confirm("重修将清空修炼进度、战绩与行囊，从炼气期重新开始。确定？")) return;
  setCult(newCult(getBirth()));
  document.getElementById("cultBattle").classList.add("hidden");
  renderCult();
  showToast("已重修，炼气期再启程。");
}

/* ===== 好友 / 道友录 ===== */
function addFriend(name, birth){
  name=(name||"").trim();
  if(!birth){ showToast("请先填好友的公历生日"); return false; }
  if(!name) name = "道友"+(getFriends().length+1);
  const arr=getFriends();
  if(arr.some(f=> f.birth===birth && f.name===name)){ showToast("该道友已在列表中"); return false; }
  arr.push({id:Date.now()+"_"+Math.random().toString(36).slice(2,5), name, birth});
  setFriends(arr); return true;
}
function delFriend(id){ setFriends(getFriends().filter(x=>x.id!==id)); }
function fatedFriends(birth){
  if(!birth) return [];
  const rng=mulberry32(hashStr(birth+"|fated"));
  const names=["玄机子","清虚道人","赤霞仙子","墨尘","白鹿真人","青冥"];
  const list=[];
  for(let i=0;i<3;i++){
    const fy=1985+Math.floor(rng()*30), fm=1+Math.floor(rng()*12), fd=1+Math.floor(rng()*27);
    const fb=fy+"-"+String(fm).padStart(2,"0")+"-"+String(fd).padStart(2,"0");
    list.push({id:"fated"+i, name:names[(hashStr(fb)+i)%names.length], birth:fb, fated:true});
  }
  return list;
}
function friendRelation(myR, fr){
  const rel=elementRelation(myR.dayWx, fr.dayWx);
  let score = rel.type==="同根"?85:rel.type==="相生"?78:62;
  const a=myR.code.split(""), b=fr.code.split("");
  let match=0; for(let i=0;i<4;i++) if(a[i]===b[i]) match++;
  score += match*3;
  return {rel, score:Math.max(40,Math.min(99,score)), match};
}
function renderFriends(){
  const b=getBirth();
  const empty=document.getElementById("friendEmpty");
  const wrap=document.getElementById("friendList");
  if(!b){ if(empty) empty.style.display="block"; if(wrap) wrap.innerHTML=""; return; }
  if(empty) empty.style.display="none";
  const [y,m,d]=b.split("-").map(Number); const myR=compute(y,m,d);
  const fated=fatedFriends(b);
  const added=getFriends().map(f=>({...f, fated:false}));
  const all=[...fated, ...added];
  wrap.innerHTML = all.map(f=>{
    const [fy,fm,fd]=f.birth.split("-").map(Number); const fr=compute(fy,fm,fd);
    const rel=friendRelation(myR, fr);
    const tier=rel.score>=80?"天作之合":rel.score>=68?"良缘佳偶":rel.score>=55?"互补相成":"欢喜冤家";
    return `<div class="friend-card">
      <div class="fc-head"><b>${esc(f.name)}</b>${f.fated?'<span class="fc-tag">命定</span>':''}</div>
      <div class="fc-root">${rootOf(fr)}</div>
      <div class="fc-rel">与你：${rel.rel.label} · 契合 <b>${rel.score}</b>（${tier}）</div>
      <div class="fc-actions">
        <button class="fc-duel" data-birth="${f.birth}" data-name="${esc(f.name)}">切磋</button>
        ${f.fated?'':`<button class="fc-del" data-id="${f.id}">移除</button>`}
      </div>
    </div>`;
  }).join("");
  wrap.querySelectorAll(".fc-del").forEach(btn=> btn.addEventListener("click",()=>{
    if(confirm("移除该道友？")){ delFriend(btn.dataset.id); renderFriends(); }
  }));
  wrap.querySelectorAll(".fc-duel").forEach(btn=> btn.addEventListener("click",()=>{
    friendDuel(btn.dataset.birth, btn.dataset.name);
  }));
}
function equippedGongfaElem(myR, st){
  const id=getEquip(); const g=id?gongfaById(id):null;
  return g ? g.elem : myR.dayWx;
}
/* 好友模拟切磋：仅展示战报，不写入玩家修炼数据 */
function friendDuel(birth, name){
  const b=getBirth(); if(!b) return;
  const [y,m,d]=b.split("-").map(Number); const myR=compute(y,m,d);
  const st=getCult()||newCult(b);
  const myElem=equippedGongfaElem(myR, st);
  const myRealm=st.realmIdx;
  const [fy,fm,fd]=birth.split("-").map(Number); const fr=compute(fy,fm,fd);
  const fRealm=hashStr(birth+"|duel") % (REALMS.length-1); // 0..7 确定性
  const foeElem=fr.dayWx;
  const rel=elementBattleRel(myElem, foeElem);
  const pHp=110+myRealm*70+Math.floor(Math.random()*30);
  const pAtk=20+myRealm*12+Math.floor(Math.random()*8);
  const fHp0=95+fRealm*62+Math.floor(Math.random()*26);
  const fAtk=17+fRealm*11+Math.floor(Math.random()*7);
  let pHP=pHp, fHP=fHp0, round=0; const log=[];
  while(pHP>0 && fHP>0 && round<40){
    round++;
    let dmg=Math.round(pAtk*rel.pMul*(0.85+Math.random()*0.3));
    fHP-=dmg;
    log.push({cls:"p", html:`第${round}回合 · 你以【${myElem}】功法攻出 <b>${dmg}</b> 伤${rel.pMul>1?"（克制·增伤）":""}`});
    if(fHP<=0){ log.push({cls:"p", html:`<b>${esc(name)}</b> 不敌，拱手认负！`}); break; }
    let fdmg=Math.round(fAtk*rel.mMul*(0.85+Math.random()*0.3));
    pHP-=fdmg;
    log.push({cls:"m", html:`<b>${esc(name)}</b>（${REALMS[fRealm]}·${foeElem}灵根）反扑，你受 <b>${fdmg}</b> 伤${rel.mMul>1?"（克制·你处下风）":""}`});
    if(pHP<=0){ log.push({cls:"m", html:`你败于 <b>${esc(name)}</b> 之手，技不如人，再练便是。`}); break; }
  }
  const win=fHP<=0 && pHP>0;
  const box=document.getElementById("friendDuel");
  if(!box) return;
  box.innerHTML=
    `<div class="battle-mon"><div class="bm-info">`+
      `<div class="bm-name">切磋 · ${esc(name)}</div>`+
      `<div class="bm-elem">${REALMS[fRealm]} · ${foeElem}灵根 ｜ 相性 ${rel.label}</div>`+
    `</div></div>`+
    `<div class="battle-log">`+log.map(l=>`<div class="bl ${l.cls}">${l.html}</div>`).join("")+`</div>`+
    `<div class="battle-result ${win?"win":"lose"}">${win?"胜！道友好身手，承让了。":"败。回去再闭关几日，必能翻盘。"}</div>`;
  box.classList.remove("hidden");
  box.scrollIntoView({behavior:"smooth", block:"center"});
}

/* ===== 本地存储 ===== */
const K_BIRTH="mingge_birth", K_HOUR="mingge_hour", K_SEX="mingge_sex", K_FRIENDS="mingge_friends", K_ATTR="mingge_attr";
function getSex(){ return localStorage.getItem(K_SEX) || "男"; }
function setSex(v){ localStorage.setItem(K_SEX, v); }
function getFriends(){ try{ return JSON.parse(localStorage.getItem(K_FRIENDS))||[]; }catch(e){ return []; } }
function setFriends(arr){ localStorage.setItem(K_FRIENDS, JSON.stringify(arr)); }
function saveBirth(v){ localStorage.setItem(K_BIRTH, v); }
function getBirth(){ return localStorage.getItem(K_BIRTH) || ""; }
function saveHour(v){ if(v===""||v==null) localStorage.removeItem(K_HOUR); else localStorage.setItem(K_HOUR, String(v)); }
function getHour(){ const v=localStorage.getItem(K_HOUR); return (v==null||v==="") ? -1 : parseInt(v,10); }
/* 通用 HTML 转义（功法 / 战斗 / 好友等渲染共用） */
function esc(s){ return (s||"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;"}[c])); }

/* ===== 我的页 ===== */
function updateMeSummary(data){
  const el=document.getElementById("meSummary");
  if(!data){ el.innerHTML="尚未推演。去「命格」页输入生日，开启你的先天命数。"; return; }
  const life = (data.life && data.life.length) ? data.life.join("、") : "暂无（专注修炼）";
  const code = data.r.code;
  el.innerHTML =
    `生肖 <b>${data.r.sx}</b> · 年干支 <b>${data.r.gan}${data.r.zhi}</b> · 年五行 <b>${data.r.yearWx}</b><br>`+
    `四象码 <b>${code}</b> · 别号 <b>${TYPES[code].b}</b><br>`+
    `<span class="ms-root">${data.rootName}</span> ${data.r.rootType}<br>`+
    `生活天赋：${life}`;
}
function loadMe(){
  const b=getBirth();
  if(!b){ updateMeSummary(null); return; }
  const [y,m,d]=b.split("-").map(Number);
  const r=compute(y,m,d);
  updateMeSummary({r, rootName:rootOf(r), rt:ROOTS[r.rootType], life:lifeTalentOf(r,r.rootType)});
}

/* ===== 清空 ===== */
function clearAll(){
  if(!confirm("将清空本机全部命格与修炼数据，且无法恢复。确定？")) return;
  localStorage.removeItem(K_BIRTH); localStorage.removeItem("mingge_cult"); localStorage.removeItem(K_FRIENDS); localStorage.removeItem("mingge_gongfa"); localStorage.removeItem("mingge_equip"); localStorage.removeItem(K_ATTR);
  document.getElementById("birth").value="";
  document.getElementById("result").classList.add("hidden");
  loadMe();
  showToast("已清空。");
}

/* ===== 导航 ===== */
function switchTab(tab){
  document.querySelectorAll(".page").forEach(p=>p.classList.add("hidden"));
  document.getElementById("page-"+tab).classList.remove("hidden");
  document.querySelectorAll(".tab").forEach(b=> b.classList.toggle("active", b.dataset.tab===tab));
  window.scrollTo(0,0);
  if(tab==="story") renderStory();
  if(tab==="cult") renderCult();
  if(tab==="friends") renderFriends();
}

/* ===== 初始化 ===== */
document.addEventListener("DOMContentLoaded", ()=>{
  const b=getBirth();
  if(b){ document.getElementById("birth").value=b; }
  document.getElementById("go").addEventListener("click", onDeduce);
  document.getElementById("birth").addEventListener("change", ()=>{
    const err = document.getElementById("birthErr"); if(err) err.classList.add("hidden");
    renderResult();
  });

  // 灵根卡下载
  document.getElementById("dlCard").addEventListener("click", ()=>{
    const cv=document.getElementById("cardCanvas");
    cv.toBlob(blob=>{
      const a=document.createElement("a");
      a.href=URL.createObjectURL(blob);
      a.download="灵根卡_"+(getBirth()||"mingge")+".png";
      a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href), 2000);
    }, "image/png");
  });

  // 皮肤选择
  document.querySelectorAll(".skin-btn").forEach(btn=>{
    btn.addEventListener("click", ()=>{
      document.querySelectorAll(".skin-btn").forEach(x=>x.classList.remove("active"));
      btn.classList.add("active");
      currentSkin=btn.dataset.skin;
      const r=getBirth(); if(r){
        const [y,m,d]=r.split("-").map(Number); const rr=compute(y,m,d); const t=TYPES[rr.code];
        const pj=PINJIE[rr.yinYang], vr=VARIANT[rr.season+rr.gangRou], rd=ROAD[rr.fangYuan];
        drawCard({r:rr,t,beast:BEAST[rr.dayWx],color:WUXING_COLOR[rr.dayWx],rootName:rootOf(rr),pj,vr,rd}, currentSkin);
      }
    });
  });

  // 好友 / 灵签 / 性别
  document.getElementById("fortuneGo").addEventListener("click", dailyFortune);
  const sex0=getSex();
  document.querySelectorAll(".sex-btn").forEach(x=> x.classList.toggle("active", x.dataset.sex===sex0));
  document.querySelectorAll(".sex-btn").forEach(btn=> btn.addEventListener("click",()=>{
    document.querySelectorAll(".sex-btn").forEach(x=>x.classList.remove("active"));
    btn.classList.add("active");
    setSex(btn.dataset.sex);
    showToast(btn.dataset.sex==="女" ? "已设为女修" : "已设为男修");
    if(getBirth()) renderStory();
  }));
  document.getElementById("friendAdd").addEventListener("click",()=>{
    const name=document.getElementById("friendName").value;
    const birth=document.getElementById("friendBirth").value;
    if(addFriend(name,birth)){ document.getElementById("friendName").value=""; document.getElementById("friendBirth").value=""; renderFriends(); showToast("已添加道友"); }
  });
  // 剧情
  document.getElementById("storyNext").addEventListener("click", storyAdvance);
  document.getElementById("storyReset").addEventListener("click", storyReset);
  // 修炼 / 打斗
  document.getElementById("cultMeditate").addEventListener("click", cultMeditate);
  document.getElementById("cultFight").addEventListener("click", cultFight);
  document.getElementById("cultReset").addEventListener("click", cultReset);
  document.getElementById("clearAll").addEventListener("click", clearAll);
  document.getElementById("attrConfirm").addEventListener("click", confirmAttr);
  document.querySelectorAll(".tab").forEach(b=> b.addEventListener("click",()=>switchTab(b.dataset.tab)));

  // 修炼进度条：驻留修炼页时每 4 秒自动聚气一缕
  setInterval(()=>{
    const pc=document.getElementById("page-cult");
    if(pc && !pc.classList.contains("hidden")){ accrueIdle(); renderCult(); }
  }, 4000);

  if(b) renderResult();
  loadMe();
});

function showToast(msg){
  const t=document.getElementById("toast");
  if(!t){ console.log(msg); return; }
  t.textContent=msg; t.classList.add("show");
  clearTimeout(t._timer);
  t._timer=setTimeout(()=>t.classList.remove("show"),1900);
}

function fallbackCopy(txt,btn){
  const ta=document.createElement("textarea"); ta.value=txt; document.body.appendChild(ta);
  ta.select(); try{ document.execCommand("copy"); btn.textContent="已复制！"; setTimeout(()=>btn.textContent="复制这一卦",1800);}catch(e){ showToast(txt);} 
  document.body.removeChild(ta);
}
