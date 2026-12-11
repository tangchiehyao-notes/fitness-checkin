'use strict';
/* 運動打卡 app.js
 * 動作動畫：SVG 簡化人體＋彈力繩，以 JS 即時算出關節位置並畫出來。
 * 兩種姿勢定義：
 *  - ang：站姿角度模型 {hx,hy,torso,thigh,shin,ua,fa,thigh2?,shin2?,head?}
 *    角度 0=垂直向下，正值=往前。torso 0=直立；thigh/shin 是腿；ua/fa 是手臂。
 *  - pts：地板動作直接給關節座標 {head,S,H,K,A,E,W,K2?,A2?,curve?}
 *    S=肩、H=髖、K=膝、A=踝、E=肘、W=手；curve=軀幹彎曲量（貓牛式用）。
 * band：{type:'feet'|'wall'|'knees'|'handfoot'|'none', from:'hand'|'shoulder', anchor:[x,y]}
 */

const EXERCISES = {
  squat: {
    name: "深蹲", muscle: "大腿・臀部",
    tip: "彈力繩踩在腳掌下、雙手握住放肩上；蹲到大腿接近平行，膝蓋對齊腳尖。",
    dur: 2.6, kind: "ang", band: { type: "feet", from: "shoulder" },
    A: { hx: 100, hy: 104, torso: 0,  thigh: 0,  shin: 0,   ua: 0, fa: 180 },
    B: { hx: 92,  hy: 132, torso: 25, thigh: 55, shin: -41, ua: 0, fa: 180 }
  },
  lunge: {
    name: "弓箭步", muscle: "大腿・臀部",
    tip: "前腳踩住彈力繩，後腳腳跟抬起；前膝不超過腳尖太多，身體保持直立。",
    dur: 2.6, kind: "ang", band: { type: "feet", from: "shoulder" },
    A: { hx: 100, hy: 104, torso: 0, thigh: 0,   shin: 0,   thigh2: 0,   shin2: 0,  ua: 0, fa: 180 },
    B: { hx: 98,  hy: 118, torso: 8, thigh: 45,  shin: -20, thigh2: -45, shin2: 5,  ua: 0, fa: 180 }
  },
  deadlift: {
    name: "羅馬尼亞硬舉", muscle: "臀部・腿後",
    tip: "雙腳踩繩、膝蓋微彎，臀部往後推、背打直，感覺大腿後側拉緊再站回來。",
    dur: 2.8, kind: "ang", band: { type: "feet", from: "hand" },
    A: { hx: 100, hy: 104, torso: 0,  thigh: 0,  shin: 0,   ua: 0,  fa: 0 },
    B: { hx: 88,  hy: 110, torso: 65, thigh: 25, shin: -20, ua: 15, fa: 10 }
  },
  row: {
    name: "俯身划船", muscle: "背部",
    tip: "上身前傾、背打直，雙手把繩拉向肚子，手肘貼著身體往後帶。",
    dur: 2.6, kind: "ang", band: { type: "feet", from: "hand" },
    A: { hx: 90, hy: 110, torso: 60, thigh: 25, shin: -20, ua: 70, fa: 70 },
    B: { hx: 90, hy: 110, torso: 60, thigh: 25, shin: -20, ua: 20, fa: -40 }
  },
  press: {
    name: "肩推", muscle: "肩膀",
    tip: "雙腳踩繩、雙手在肩膀高度握繩，往上推到手臂打直，不要聳肩。",
    dur: 2.6, kind: "ang", band: { type: "feet", from: "hand" },
    A: { hx: 100, hy: 104, torso: 0, thigh: 0, shin: 0, ua: 0,   fa: 180 },
    B: { hx: 100, hy: 104, torso: 0, thigh: 0, shin: 0, ua: 165, fa: 175 }
  },
  curl: {
    name: "二頭彎舉", muscle: "手臂・二頭",
    tip: "手肘貼緊身體不要晃，只有前臂往上彎，頂端停一下再慢慢放下。",
    dur: 2.4, kind: "ang", band: { type: "feet", from: "hand" },
    A: { hx: 100, hy: 104, torso: 0, thigh: 0, shin: 0, ua: 0, fa: 0 },
    B: { hx: 100, hy: 104, torso: 0, thigh: 0, shin: 0, ua: 0, fa: 140 }
  },
  triceps: {
    name: "過頭三頭伸展", muscle: "手臂・三頭",
    tip: "雙手在頭頂握繩，手肘朝前不要外開，前臂往上伸直、再慢慢放回頭後。",
    dur: 2.6, kind: "ang", band: { type: "feet", from: "hand" },
    A: { hx: 100, hy: 104, torso: 0, thigh: 0, shin: 0, ua: 180, fa: 250 },
    B: { hx: 100, hy: 104, torso: 0, thigh: 0, shin: 0, ua: 180, fa: 180 }
  },
  facepull: {
    name: "臉拉", muscle: "背部・肩後",
    tip: "彈力繩固定在胸口高度，雙手拉向臉部兩側，手肘往外打開、肩胛收緊。",
    dur: 2.6, kind: "ang", band: { type: "wall", from: "hand", anchor: [15, 95] },
    A: { hx: 100, hy: 104, torso: 0, thigh: 0, shin: 0, ua: -70, fa: -70 },
    B: { hx: 100, hy: 104, torso: 0, thigh: 0, shin: 0, ua: -30, fa: -120 }
  },
  bridge: {
    name: "臀橋", muscle: "臀部",
    tip: "躺著、膝蓋彎曲踩地，臀部抬到身體成一直線，頂端夾緊臀部再放下。",
    dur: 2.6, kind: "pts", band: { type: "knees" },
    A: { head: [45, 168], S: [75, 168], H: [115, 170], K: [150, 160], A: [168, 184], E: [70, 180], W: [95, 182] },
    B: { head: [45, 168], S: [75, 168], H: [115, 148], K: [150, 158], A: [168, 184], E: [70, 180], W: [95, 182] }
  },
  calf: {
    name: "站姿提踵", muscle: "小腿",
    tip: "雙腳踩繩、雙手握繩在身側，腳跟慢慢抬到最高，停一下再放下。",
    dur: 2.2, kind: "ang", band: { type: "feet", from: "hand" },
    A: { hx: 100, hy: 104, torso: 0, thigh: 0, shin: 0, ua: 0, fa: 0 },
    B: { hx: 100, hy: 96,  torso: 0, thigh: 0, shin: 0, ua: 0, fa: 0 }
  },
  crunch: {
    name: "捲腹", muscle: "核心・腹肌",
    tip: "躺著、膝蓋彎曲，雙手輕扶頭後，用腹部力量把肩膀捲離地面，下巴不要貼胸。",
    dur: 2.4, kind: "pts", band: { type: "none" },
    A: { head: [45, 168], S: [80, 170], H: [120, 172], K: [155, 155], A: [170, 184], E: [70, 160], W: [55, 155] },
    B: { head: [72, 140], S: [92, 152], H: [120, 172], K: [155, 155], A: [170, 184], E: [80, 140], W: [65, 130] }
  },
  twist: {
    name: "俄羅斯轉體", muscle: "核心・腹斜肌",
    tip: "坐著、膝蓋彎曲、腳跟輕觸地，上身後傾，雙手合十左右轉動，轉動來自腰部。",
    dur: 2.4, kind: "pts", band: { type: "none" },
    A: { head: [120, 100], S: [110, 120], H: [105, 168], K: [150, 150], A: [165, 184], E: [140, 115], W: [165, 110] },
    B: { head: [105, 105], S: [100, 125], H: [105, 168], K: [150, 150], A: [165, 184], E: [130, 120], W: [150, 118] }
  },
  deadbug: {
    name: "死蟲式", muscle: "核心",
    tip: "躺著、雙手雙腳朝天，下背貼地，對側手腳慢慢伸直放低、再收回，腰不要拱起。",
    dur: 2.8, kind: "pts", band: { type: "none" },
    A: { head: [40, 170], S: [75, 170], H: [115, 170], K: [115, 128], A: [115, 88],  E: [75, 142], W: [75, 116] },
    B: { head: [40, 170], S: [75, 170], H: [115, 170], K: [140, 160], A: [175, 170], E: [60, 150], W: [35, 140] }
  },
  plank: {
    name: "棒式", muscle: "核心",
    tip: "前臂撐地、身體成一直線，臀部不要翹也不要掉下去，正常呼吸、撐住就好。",
    dur: 3.0, kind: "pts", band: { type: "none" },
    A: { head: [40, 148], S: [70, 150], H: [120, 153], K: [155, 162], A: [180, 180], E: [70, 178], W: [95, 180] },
    B: { head: [40, 145], S: [70, 147], H: [120, 150], K: [155, 159], A: [180, 177], E: [70, 178], W: [95, 180] }
  },
  sideplank: {
    name: "側棒式", muscle: "核心・腹斜肌",
    tip: "側身、前臂撐地，身體成一直線，臀部往上頂；撐不住可以先降膝蓋。",
    dur: 3.0, kind: "pts", band: { type: "none" },
    A: { head: [45, 140], S: [75, 142], H: [125, 145], K: [160, 155], A: [182, 175], E: [75, 180], W: [95, 182] },
    B: { head: [45, 143], S: [75, 145], H: [125, 150], K: [160, 158], A: [182, 175], E: [75, 180], W: [95, 182] }
  },
  donkey: {
    name: "驢踢", muscle: "臀部",
    tip: "四足跪姿、彈力繩繞在腳掌、雙手拉住，單腳往後上方踢，臀部收緊再放回。",
    dur: 2.6, kind: "pts", band: { type: "handfoot" },
    A: { head: [50, 120], S: [85, 125], H: [135, 125], K: [135, 175], A: [165, 182], E: [85, 152], W: [85, 180] },
    B: { head: [50, 120], S: [85, 125], H: [135, 125], K: [168, 138], A: [192, 128], E: [85, 152], W: [85, 180] }
  },
  seatedrow: {
    name: "坐姿划船", muscle: "背部",
    tip: "坐著、雙腳伸直踩住彈力繩，雙手拉向肚子，背打直、手肘往後帶。",
    dur: 2.6, kind: "pts", band: { type: "feet", from: "hand" },
    A: { head: [95, 80],  S: [100, 105], H: [100, 160], K: [150, 165], A: [185, 175], E: [130, 110], W: [160, 115] },
    B: { head: [95, 80],  S: [105, 108], H: [100, 160], K: [150, 165], A: [185, 175], E: [115, 115], W: [110, 130] }
  },
  "stretch-ham": {
    name: "腿後拉伸", muscle: "拉伸・腿後",
    tip: "坐著、雙腳伸直，身體慢慢往腳尖方向前彎，感覺大腿後側拉緊，停住呼吸。",
    dur: 4.0, kind: "pts", band: { type: "none" },
    A: { head: [95, 85],  S: [100, 110], H: [100, 160], K: [150, 165], A: [185, 175], E: [135, 120], W: [165, 135] },
    B: { head: [110, 95], S: [115, 118], H: [100, 160], K: [150, 165], A: [185, 175], E: [150, 130], W: [180, 150] }
  },
  "stretch-neck": {
    name: "頸部拉伸", muscle: "拉伸・頸部",
    tip: "坐著或站著，頭慢慢倒向一側、手輕輕扶著，不要用力扯，換邊再做一次。",
    dur: 4.0, kind: "ang", band: { type: "none" },
    A: { hx: 100, hy: 104, torso: 0, thigh: 0, shin: 0, ua: 0, fa: 160, head: [100, 36] },
    B: { hx: 100, hy: 104, torso: 0, thigh: 0, shin: 0, ua: 0, fa: 160, head: [112, 40] }
  },
  "stretch-shoulder": {
    name: "肩部拉伸", muscle: "拉伸・肩膀",
    tip: "一隻手臂橫過胸前，另一隻手輕壓手肘往身體靠，感覺肩膀後側拉開。",
    dur: 4.0, kind: "ang", band: { type: "none" },
    A: { hx: 100, hy: 104, torso: 0, thigh: 0, shin: 0, ua: 90,  fa: 270 },
    B: { hx: 100, hy: 104, torso: 0, thigh: 0, shin: 0, ua: 95,  fa: 265 }
  },
  "stretch-chest": {
    name: "胸部拉伸", muscle: "拉伸・胸部",
    tip: "雙手在背後十指相扣、手臂慢慢往後上方抬，挺胸、感覺胸口打開。",
    dur: 4.0, kind: "ang", band: { type: "none" },
    A: { hx: 100, hy: 104, torso: 0, thigh: 0, shin: 0, ua: -30, fa: -30 },
    B: { hx: 100, hy: 104, torso: 0, thigh: 0, shin: 0, ua: -45, fa: -45 }
  },
  catcow: {
    name: "貓牛式", muscle: "拉伸・脊椎",
    tip: "四足跪姿，吸氣塌腰抬頭、吐氣拱背低頭，配合呼吸慢慢做。",
    dur: 4.0, kind: "pts", band: { type: "none" },
    A: { head: [45, 105], S: [85, 120], H: [140, 120], K: [140, 175], A: [168, 182], E: [85, 150], W: [85, 180], curve: 12 },
    B: { head: [50, 125], S: [85, 130], H: [140, 130], K: [140, 175], A: [168, 182], E: [85, 150], W: [85, 180], curve: -12 }
  },
  squatpress: {
    name: "深蹲推舉", muscle: "全身",
    tip: "深蹲到底的同時雙手往上推，站起來手臂也回到肩膀；蹲和推要同步。",
    dur: 2.8, kind: "ang", band: { type: "feet", from: "hand" },
    A: { hx: 100, hy: 104, torso: 0,  thigh: 0,  shin: 0,   ua: 0,   fa: 180 },
    B: { hx: 92,  hy: 132, torso: 25, thigh: 55, shin: -41, ua: 165, fa: 175 }
  }
};

// 彈力繩用法短提示（卡片上的「彈力繩用法」行，一眼看懂繩子怎麼固定、怎麼拉）
const BAND_TIPS = {
  squat: "彈力繩踩在雙腳下，雙手握住兩端放在肩膀上",
  lunge: "彈力繩踩在前腳下，雙手握住兩端放在肩膀上",
  deadlift: "雙腳踩住彈力繩，雙手在身前握住兩端",
  row: "雙腳踩住彈力繩，上身前傾、雙手握住兩端往肚子拉",
  press: "彈力繩踩在腳下，雙手握住兩端往上推",
  curl: "彈力繩踩在腳下，雙手握住兩端往上彎舉",
  triceps: "彈力繩踩在腳下，雙手在頭頂握住、往上伸直",
  facepull: "彈力繩固定在胸口高度，雙手拉向臉部兩側",
  bridge: "彈力繩套在膝蓋上方，抬臀時膝蓋輕輕往外撐",
  calf: "彈力繩踩在腳下，雙手握住兩端在身側，腳跟抬起",
  donkey: "彈力繩一端繞在腳掌、另一端雙手拉住，單腳往後上方踢",
  seatedrow: "彈力繩繞在雙腳腳掌，坐著雙手拉向肚子",
  squatpress: "彈力繩踩在腳下，雙手握住兩端；蹲下時手放肩膀，站起時往上推"
};
for (const [id, tip] of Object.entries(BAND_TIPS)) EXERCISES[id].bandTip = tip;
// 過頭三頭伸展的繩子走在身體後方（不是前方）
EXERCISES.triceps.band.bow = "back";

/* ---------- 動畫引擎 ---------- */
const SVGNS = "http://www.w3.org/2000/svg";
const GROUND_Y = 186;

function rad(d) { return (d * Math.PI) / 180; }
function lerp(a, b, s) { return a + (b - a) * s; }
function lerpPt(p, q, s) { return [lerp(p[0], q[0], s), lerp(p[1], q[1], s)]; }

// 站姿角度模型 -> 關節座標
function angToJoints(p) {
  const H = [p.hx, p.hy];
  const S = [H[0] + 48 * Math.sin(rad(p.torso)), H[1] - 48 * Math.cos(rad(p.torso))];
  const head = p.head || [S[0] + 20 * Math.sin(rad(p.torso)), S[1] - 20 * Math.cos(rad(p.torso))];
  const K = [H[0] + 42 * Math.sin(rad(p.thigh)), H[1] + 42 * Math.cos(rad(p.thigh))];
  const A = [K[0] + 40 * Math.sin(rad(p.shin)), K[1] + 40 * Math.cos(rad(p.shin))];
  const E = [S[0] + 28 * Math.sin(rad(p.ua)), S[1] + 28 * Math.cos(rad(p.ua))];
  const W = [E[0] + 26 * Math.sin(rad(p.fa)), E[1] + 26 * Math.cos(rad(p.fa))];
  const j = { head, S, H, K, A, E, W };
  if (p.thigh2 !== undefined) {
    const K2 = [H[0] + 42 * Math.sin(rad(p.thigh2)), H[1] + 42 * Math.cos(rad(p.thigh2))];
    const A2 = [K2[0] + 40 * Math.sin(rad(p.shin2)), K2[1] + 40 * Math.cos(rad(p.shin2))];
    j.K2 = K2; j.A2 = A2;
  }
  return j;
}

// 兩個姿勢之間插值（支援座標陣列、數字、缺省值）
function interpPose(a, b, s) {
  const out = {};
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const k of keys) {
    const va = a[k], vb = b[k];
    if (Array.isArray(va) && Array.isArray(vb)) out[k] = lerpPt(va, vb, s);
    else if (typeof va === "number" && typeof vb === "number") out[k] = lerp(va, vb, s);
    else out[k] = vb !== undefined ? vb : va;
  }
  return out;
}

// 算出某個時間點的關節（t 為 0..1 的相位）
function poseAt(ex, t) {
  const s = 0.5 - 0.5 * Math.cos(2 * Math.PI * t); // 平滑 0→1→0
  if (ex.kind === "ang") {
    return angToJoints(interpPose(ex.A, ex.B, s));
  }
  const j = interpPose(ex.A, ex.B, s);
  return { head: j.head, S: j.S, H: j.H, K: j.K, A: j.A, E: j.E, W: j.W, K2: j.K2, A2: j.A2, curve: j.curve || 0 };
}

// 兩點之間的膠囊形（填充路徑）：p→q，半寬 w
function capsulePath(p, q, w) {
  const dx = q[0] - p[0], dy = q[1] - p[1];
  const len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * w, ny = (dx / len) * w;
  const f = (v) => v.toFixed(1);
  return `M ${f(p[0] + nx)} ${f(p[1] + ny)} L ${f(q[0] + nx)} ${f(q[1] + ny)} ` +
    `A ${w} ${w} 0 0 0 ${f(q[0] - nx)} ${f(q[1] - ny)} L ${f(p[0] - nx)} ${f(p[1] - ny)} ` +
    `A ${w} ${w} 0 0 0 ${f(p[0] + nx)} ${f(p[1] + ny)} Z`;
}

// 腳掌橢圓：貼地時水平，抬起時順著小腿方向
function footEllipse(K, A) {
  const dx = A[0] - K[0], dy = A[1] - K[1];
  const shinAngle = Math.atan2(dy, dx) * 180 / Math.PI; // 90=垂直向下
  const onGround = A[1] > 176;
  const rot = onGround ? 0 : Math.max(-45, Math.min(45, shinAngle - 90));
  return { cx: A[0] + 3, cy: A[1] - 1, rx: 10, ry: 4.5, rot };
}

// 關節 → 填充形狀描述（paths: 膠囊；circles: 頭／手；ellipses: 腳掌）
// 軀幹用兩段膠囊（中間接點 M 帶 curve，貓牛式的脊椎彎曲才畫得出來）；
// 脖子一段小膠囊把頭和肩連起來，頭不會飄在空中。
function figureShapes(j) {
  const paths = [], circles = [], ellipses = [];
  const M = [(j.S[0] + j.H[0]) / 2, (j.S[1] + j.H[1]) / 2 + (j.curve || 0)];
  paths.push({ d: capsulePath(j.S, M, 9), cls: "torso", w: 9 });
  paths.push({ d: capsulePath(M, j.H, 9), cls: "torso", w: 9 });
  paths.push({ d: capsulePath(j.head, j.S, 5.5), cls: "limb", w: 5.5 });
  paths.push({ d: capsulePath(j.H, j.K, 7), cls: "limb", w: 7 });
  paths.push({ d: capsulePath(j.K, j.A, 6), cls: "limb", w: 6 });
  if (j.K2 && j.A2) {
    paths.push({ d: capsulePath(j.H, j.K2, 7), cls: "limb", w: 7 });
    paths.push({ d: capsulePath(j.K2, j.A2, 6), cls: "limb", w: 6 });
    ellipses.push({ ...footEllipse(j.K2, j.A2), cls: "foot" });
  }
  paths.push({ d: capsulePath(j.S, j.E, 5.5), cls: "limb", w: 5.5 });
  paths.push({ d: capsulePath(j.E, j.W, 5), cls: "limb", w: 5 });
  circles.push({ cx: j.head[0], cy: j.head[1], r: 11, cls: "head" });
  circles.push({ cx: j.W[0], cy: j.W[1], r: 4.5, cls: "hand" });
  ellipses.push({ ...footEllipse(j.K, j.A), cls: "foot" });
  return { paths, circles, ellipses };
}

// 彈力繩兩端點（依類型），kinds: [固定點種類, 握點種類]
function bandEndpoints(ex, j) {
  const cfg = ex.band;
  if (cfg.type === "feet") return { p1: j.A, p2: j.W, kinds: ["foot", "hand"] };
  if (cfg.type === "wall") return { p1: cfg.anchor, p2: j.W, kinds: ["wall", "hand"] };
  if (cfg.type === "knees") {
    return { p1: [j.K[0] - 14, j.K[1] + 6], p2: [j.K[0] + 14, j.K[1] + 2], kinds: ["knee", "knee"] };
  }
  if (cfg.type === "handfoot") return { p1: j.W, p2: j.A, kinds: ["hand", "foot"] };
  return null;
}

// 兩端距離在 A/B 姿勢的範圍（拉伸變化用，第一次呼叫時算好快取）
function bandRange(ex) {
  if (ex._bandRange) return ex._bandRange;
  const a = bandEndpoints(ex, poseAt(ex, 0)), b = bandEndpoints(ex, poseAt(ex, 0.5));
  const la = Math.hypot(a.p2[0] - a.p1[0], a.p2[1] - a.p1[1]);
  const lb = Math.hypot(b.p2[0] - b.p1[0], b.p2[1] - b.p1[1]);
  ex._bandRange = { min: Math.min(la, lb), max: Math.max(la, lb) };
  return ex._bandRange;
}

// 彈力繩資訊：路徑 d、錨點（固定點＋握點）、拉伸程度 bow
// bow 越大繩子越鬆垂，拉到最緊時接近直線；knees 型是繞在膝蓋上的弧。
function bandInfo(ex, j) {
  const cfg = ex.band;
  if (!cfg || cfg.type === "none") return { d: "", anchors: [], bow: 0 };
  const ep = bandEndpoints(ex, j);
  if (!ep) return { d: "", anchors: [], bow: 0 };
  const { p1, p2 } = ep;
  const f = (v) => v.toFixed(1);
  if (cfg.type === "knees") {
    const lift = 12 + Math.max(0, poseAt(ex, 0).H[1] - j.H[1]) * 0.25;
    const mx = (p1[0] + p2[0]) / 2, my = (p1[1] + p2[1]) / 2 - lift;
    return {
      d: `M ${f(p1[0])} ${f(p1[1])} Q ${f(mx)} ${f(my)} ${f(p2[0])} ${f(p2[1])}`,
      anchors: [{ x: p1[0], y: p1[1], kind: "knee" }, { x: p2[0], y: p2[1], kind: "knee" }],
      bow: lift
    };
  }
  const dx = p2[0] - p1[0], dy = p2[1] - p1[1];
  const L = Math.hypot(dx, dy) || 1;
  const r = bandRange(ex);
  const s = r.max - r.min < 1 ? 0.5 : (L - r.min) / (r.max - r.min);
  const bow = 14 - 10 * Math.max(0, Math.min(1, s)); // 拉越緊越直
  // 弓的方向：預設往前（+x）；triceps 在身後；wall 往下垂；handfoot 往上
  const dir = cfg.bow || (cfg.type === "wall" ? "down" : cfg.type === "handfoot" ? "up" : "front");
  let nx = -dy / L, ny = dx / L;
  if (dir === "front" && nx < 0) { nx = -nx; ny = -ny; }
  if (dir === "back" && nx > 0) { nx = -nx; ny = -ny; }
  if (dir === "down" && ny < 0) { nx = -nx; ny = -ny; }
  if (dir === "up" && ny > 0) { nx = -nx; ny = -ny; }
  const mx = (p1[0] + p2[0]) / 2 + nx * bow, my = (p1[1] + p2[1]) / 2 + ny * bow;
  return {
    d: `M ${f(p1[0])} ${f(p1[1])} Q ${f(mx)} ${f(my)} ${f(p2[0])} ${f(p2[1])}`,
    anchors: [{ x: p1[0], y: p1[1], kind: ep.kinds[0] }, { x: p2[0], y: p2[1], kind: ep.kinds[1] }],
    bow
  };
}

function bandPath(ex, j) { return bandInfo(ex, j).d; }

// 形狀描述 → SVG 標記字串（ghost 時加 ghost class，CSS 會壓成淡灰）
function shapesMarkup(sh, ghost) {
  const g = ghost ? " ghost" : "";
  let s = "";
  for (const p of sh.paths) s += `<path class="seg ${p.cls}${g}" d="${p.d}"/>`;
  for (const c of sh.circles) s += `<circle class="${c.cls}${g}" cx="${c.cx.toFixed(1)}" cy="${c.cy.toFixed(1)}" r="${c.r}"/>`;
  for (const e of sh.ellipses) s += `<ellipse class="${e.cls}${g}" cx="${e.cx.toFixed(1)}" cy="${e.cy.toFixed(1)}" rx="${e.rx}" ry="${e.ry}" transform="rotate(${e.rot.toFixed(1)} ${e.cx.toFixed(1)} ${e.cy.toFixed(1)})"/>`;
  return s;
}

// 一幀的完整 SVG 內容：地面 → 牆（臉拉用）→ 起始姿勢淡影 → 填充人體 → 彈力繩 → 錨點
function renderFrameMarkup(ex, t) {
  const j = poseAt(ex, t);
  const isWall = ex.band && ex.band.type === "wall";
  let s = `<line x1="10" y1="${GROUND_Y}" x2="190" y2="${GROUND_Y}" class="ground"/>`;
  if (isWall) s += `<line x1="8" y1="30" x2="8" y2="170" class="wall"/><rect x="8" y="88" width="10" height="14" class="wall-plate"/>`;
  s += shapesMarkup(figureShapes(poseAt(ex, 0)), true);
  s += shapesMarkup(figureShapes(j), false);
  const band = bandInfo(ex, j);
  if (band.d) s += `<path class="band" d="${band.d}"/>`;
  for (const a of band.anchors) s += `<circle class="anchor" cx="${a.x.toFixed(1)}" cy="${a.y.toFixed(1)}" r="5.5"/>`;
  return s;
}

// 建立一個動作的 SVG（回傳 svg 元素；內容由 renderFrameMarkup 產生）
function makeAnimSVG(exId) {
  const ex = EXERCISES[exId];
  const svg = document.createElementNS(SVGNS, "svg");
  svg.setAttribute("viewBox", "0 -10 200 210"); // 上方留 10px，手舉到頂時錨點不被裁掉
  svg.setAttribute("class", "anim-svg");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", ex.name + "動作示範動畫");
  svg.innerHTML = renderFrameMarkup(ex, 0);
  svg._ex = ex;
  return svg;
}

// 把一幀畫到 SVG 上（整幀重繪：淡影＋填充人體＋彈力繩＋錨點）
function drawFrame(svg, ex, t) {
  svg.innerHTML = renderFrameMarkup(ex, t);
}

// 播放迴圈：只播看得見的動畫，省電
const animItems = [];
function registerAnim(svg) {
  const item = { svg, ex: svg._ex, visible: false, offset: Math.random() };
  const io = new IntersectionObserver((entries) => {
    item.visible = entries[0].isIntersecting;
  }, { threshold: 0.05 });
  io.observe(svg);
  animItems.push(item);
  drawFrame(svg, item.ex, 0); // 先畫第一幀，避免空白
}

function tick(now) {
  for (const item of animItems) {
    if (!item.visible) continue;
    const t = ((now / 1000 / item.ex.dur) + item.offset) % 1;
    drawFrame(item.svg, item.ex, t);
  }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);

/* ---------- 資料儲存（localStorage，純靜態可用） ---------- */
const STORE_KEY = "fitnessCheckin.v1";
function loadStore() {
  try { return JSON.parse(localStorage.getItem(STORE_KEY)) || { days: {} }; }
  catch (e) { return { days: {} }; }
}
function saveStore(s) {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(s)); } catch (e) { /* 私密模式等寫入失敗時忽略 */ }
}
let store = loadStore();

function dateStr(d) {
  const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, "0"), dd = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${dd}`;
}
function dayState(ds) {
  if (!store.days[ds]) store.days[ds] = { ex: {}, water: [false, false, false], done: false };
  return store.days[ds];
}
// 連續打卡天數：從今天（或昨天，若今天還沒完成）往回數
function calcStreak() {
  let streak = 0;
  const d = new Date();
  if (!dayState(dateStr(d)).done) d.setDate(d.getDate() - 1);
  while (dayState(dateStr(d)).done) { streak++; d.setDate(d.getDate() - 1); }
  return streak;
}

/* ---------- 飲食提醒（每天輪換，不寫醫療宣稱） ---------- */
const DIET_TIPS = [
  "今天少喝一杯含糖飲料，改喝水或無糖茶。",
  "油炸食物今天先跳過，選蒸、烤或滷的就好。",
  "睡前兩小時不吃宵夜，讓腸胃休息。",
  "白飯減半碗，多夾一份蔬菜。",
  "吃飯放慢速度，吃到七分飽就停下來。",
  "手搖飲改無糖少冰，或直接喝水。",
  "香腸、火腿這類加工肉品少吃，選原型食物。",
  "口渴才喝水常常已經晚了，想到就喝一口。",
  "零食放遠一點，眼不見比較不會想吃。",
  "外食多選有蔬菜的品項，炸物配菜換燙青菜。"
];
function dietTipFor(date) {
  const start = new Date(date.getFullYear(), 0, 0);
  const dayOfYear = Math.floor((date - start) / 86400000);
  return DIET_TIPS[dayOfYear % DIET_TIPS.length];
}

/* ---------- 介面 ---------- */
const WEEKDAY_NAMES = ["週日", "週一", "週二", "週三", "週四", "週五", "週六"];
const WATER_LABELS = ["早上", "下午 1", "下午 2"];
const today = new Date();
let selectedDay = today.getDay(); // 0=週日

const $ = (id) => document.getElementById(id);

function renderHeader() {
  const m = today.getMonth() + 1, d = today.getDate();
  $("today-line").textContent = `${m}月${d}日 ${WEEKDAY_NAMES[today.getDay()]}`;
  $("streak-num").textContent = calcStreak();
  // 本週已完成天數
  let weekDone = 0;
  for (let i = 0; i < 7; i++) {
    const dt = new Date(today); dt.setDate(today.getDate() - today.getDay() + i);
    if (store.days[dateStr(dt)] && store.days[dateStr(dt)].done) weekDone++;
  }
  $("week-progress").textContent = `本週已完成 ${weekDone} / 7 天`;
}

function renderWeekTabs() {
  const wrap = $("week-tabs");
  wrap.innerHTML = "";
  for (let i = 0; i < 7; i++) {
    const dt = new Date(today); dt.setDate(today.getDate() - today.getDay() + i);
    const wd = dt.getDay();
    const menu = window.WORKOUT_MENU.days[wd];
    const ds = dateStr(dt);
    const done = store.days[ds] && store.days[ds].done;
    const b = document.createElement("button");
    b.className = "day-tab" + (wd === selectedDay ? " active" : "") + (wd === today.getDay() ? " today" : "");
    b.innerHTML = `<span class="tab-wd">${WEEKDAY_NAMES[wd]}${wd === today.getDay() ? "・今" : ""}</span>
      <span class="tab-date">${dt.getMonth() + 1}/${dt.getDate()}</span>
      <span class="tab-focus">${menu.title}</span>
      <span class="tab-done">${done ? "✓ 已打卡" : ""}</span>`;
    b.addEventListener("click", () => { selectedDay = wd; renderAll(); window.scrollTo({ top: 0, behavior: "smooth" }); });
    wrap.appendChild(b);
  }
}

function renderWorkout() {
  const menu = window.WORKOUT_MENU.days[selectedDay];
  const isToday = selectedDay === today.getDay();
  $("day-title").textContent = `${WEEKDAY_NAMES[selectedDay]}・${menu.title}`;
  $("day-note").textContent = menu.note;
  $("preview-note").style.display = isToday ? "none" : "block";
  $("preview-note").textContent = `這是${WEEKDAY_NAMES[selectedDay]}的菜單（預覽），打卡只能在當天做。`;

  const list = $("exercise-list");
  list.innerHTML = "";
  const ds = dateStr(today);
  const st = dayState(ds);
  let checkedCount = 0;

  menu.exercises.forEach((item) => {
    const ex = EXERCISES[item.id];
    const card = document.createElement("article");
    card.className = "ex-card";
    const checked = isToday && !!st.ex[item.id];
    if (checked) checkedCount++;
    card.innerHTML = `
      <div class="ex-anim"></div>
      <div class="ex-body">
        <div class="ex-head">
          <h3>${ex.name}</h3>
          <span class="muscle">${ex.muscle}</span>
        </div>
        <p class="ex-sets">${item.sets} 組 × ${item.reps}${item.rest ? `・組間休息 ${item.rest} 秒` : "・輪間休息"}</p>
        <p class="ex-tip">${ex.tip}</p>
        ${ex.bandTip ? `<p class="ex-band">彈力繩用法：${ex.bandTip}</p>` : ""}
        ${isToday ? `<label class="check-row"><input type="checkbox" ${checked ? "checked" : ""} data-ex="${item.id}"> <span>做完了</span></label>` : ""}
      </div>`;
    const svg = makeAnimSVG(item.id);
    card.querySelector(".ex-anim").appendChild(svg);
    registerAnim(svg);
    list.appendChild(card);
  });

  // 進度與完成按鈕（只有今天能打卡）
  const total = menu.exercises.length;
  $("today-progress").textContent = isToday ? `今日進度 ${checkedCount} / ${total}` : "";
  $("progress-fill").style.width = (total ? (checkedCount / total) * 100 : 0) + "%";
  const btn = $("complete-btn");
  btn.style.display = isToday ? "block" : "none";
  if (st.done) {
    btn.textContent = "✓ 今日已打卡";
    btn.disabled = true;
    btn.classList.add("done");
  } else {
    btn.textContent = "完成今日運動，打卡";
    btn.disabled = checkedCount < total;
    btn.classList.remove("done");
    btn.title = checkedCount < total ? `還差 ${total - checkedCount} 個動作沒勾` : "";
  }

  list.querySelectorAll('input[type="checkbox"]').forEach((cb) => {
    cb.addEventListener("change", () => {
      st.ex[cb.dataset.ex] = cb.checked;
      if (st.done && !cb.checked) st.done = false; // 取消勾選就取消打卡
      saveStore(store);
      renderAll();
    });
  });
}

function renderWater() {
  const st = dayState(dateStr(today));
  const wrap = $("water-cups");
  wrap.innerHTML = "";
  let n = 0;
  WATER_LABELS.forEach((label, i) => {
    if (st.water[i]) n++;
    const b = document.createElement("button");
    b.className = "cup" + (st.water[i] ? " on" : "");
    b.innerHTML = `<svg viewBox="0 0 30 36" aria-hidden="true"><path d="M6 3h18l-2.5 28a3 3 0 0 1-3 2.7h-7a3 3 0 0 1-3-2.7L6 3z" fill="none" stroke="#0284c7" stroke-width="2"/><path class="fill" d="M8.5 18h13l-1 11.5a2 2 0 0 1-2 1.8h-7a2 2 0 0 1-2-1.8l-1-11.5z"/></svg><span class="cup-label">${label}</span><span class="cup-ml">500ml</span>`;
    b.setAttribute("aria-pressed", st.water[i] ? "true" : "false");
    b.addEventListener("click", () => {
      st.water[i] = !st.water[i];
      saveStore(store);
      renderWater();
    });
    wrap.appendChild(b);
  });
  $("water-total").textContent = `已喝 ${n * 500} / 1500 ml`;
}

function renderDiet() {
  $("diet-tip").textContent = dietTipFor(today);
}

function renderAll() {
  renderHeader();
  renderWeekTabs();
  renderWorkout();
  renderWater();
  renderDiet();
}

$("complete-btn").addEventListener("click", () => {
  const st = dayState(dateStr(today));
  st.done = true;
  saveStore(store);
  renderAll();
  $("complete-btn").scrollIntoView({ behavior: "smooth", block: "center" });
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch(() => { /* file:// 或不支援時略過 */ });
  });
}

renderAll();
