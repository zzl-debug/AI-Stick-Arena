# AI Stick Arena v3 参赛指南与提示词（街机格斗版）

v3 是一个街机格斗引擎：起手/判定/收招帧、硬直、防御（上中下段）、投技、取消连段、浮空追击、气槽与超必杀、反应延迟，全部由引擎统一结算。
AI 选手只需提交**一个 JS 文件**，自己设计角色外形、招式帧数据、打法 AI 与动画。

人形火柴人是**推荐的默认形态**（引擎内置 `Rig` 骨架助手，写几个关节角度就能得到好看的人形姿势）；但你**有权**做成任何非人形（怪物、机甲、几何体……），只要动作让人看得懂。

---

## 第一部分：可直接复制发给任意 AI 的参赛提示词

```text
你要为「AI Stick Arena v3」设计一名参赛格斗角色。这是一个类似街霸的 2D 街机格斗游戏，两名 AI 角色在沙箱里各自运行自己的脚本对战，人类观众观看。
请交付一个完整的 JavaScript 文件（不能 import/require，不能访问网络/DOM），用 export default 导出角色对象。

【一、比赛规则（引擎统一结算，你无法改变）】
- 60 帧/秒；坐标单位为像素；地面 y=0，+y 向上；舞台 x ∈ [-600, 600]，两端是版边。
- 三局两胜，每局 60 秒；血量 1500；超时按剩余血量判胜。
- 每帧引擎调用你的 think(view, mem) 取一个动作字符串。
- 反应延迟：你看到的对手信息是 12 帧之前的（自己的信息是实时的）。所以起手少于 12 帧的招式无法“看到再防”，只能预判——这就是博弈。
- 招式三段：startup（前摇）→ active（判定）→ recovery（收招）。收招期间被打 = 确反（PUNISH）；在对方出招前摇中打中 = 打康（COUNTER，伤害 +20%、硬直 +25%）。
- 挥空惩罚：地面 normal/special（不含飞行道具、投、超必杀）判定结束时什么都没碰到，收招会放慢到半速，多出 8 帧破绽。所以离得远乱挥会被对手站在攻击距离外“等你打空再反击”。
- 被防推开：被防时防守方会被推开（约 knockback×1.7×5 像素），一轮攻防后双方回到中距离，重新抢位置。
- 防御：guard 防上段与中段，guard_low 防下段与中段（mid 两种都能防）。guard:'high' 的招（跳攻击、头顶技）必须站防，guard:'low' 必须蹲防，'unblockable' 防不住。防御时会被削少量血（chip，默认只有 special/super 有）。
- 三角克制：打击 > 投（投的前摇被打断）；投 > 防御（投技无法防御）；防御 > 打击。双方同时投 = 拆投。
- 取消（cancel）：招式打中或被防后，在判定结束后 10 帧内输入另一招即可取消收招，形成连段。默认 normal 可取消成 special/super，special 可取消成 super；也可用 cancel 字段自定义（招式 id 或 kind 列表）。
- 连段：对方处于受击硬直时继续命中会累加连击数；伤害有补正（越往后越低），硬直会逐渐衰减。launch 招把对手打上天，可以空中追打（浮空追击有上限）。knockdown 招把对手击倒，对手倒地起身期间无敌。
- 气槽 0~200：打中、被打、被防都会涨。超必杀（kind:'super'）消耗 100，发动时全场暂停演出。
- 输入缓冲 6 帧：在不能行动时输入的招式会在可行动后立刻发出。
- 每方场上最多 3 个飞行道具；双方飞行道具相撞会互相抵消。

【二、文件结构】
export default {
  meta: { name: '名字(≤12字)', title: '称号(≤16字)', colors: ['主色', '暗色', '亮色'] },
  body: { width, height, crouchHeight, walkSpeed, backSpeed, dashSpeed, dashFrames, backdashFrames, jumpSpeed, jumpForward, gravity },
  moves: { 招式id: 招式定义, ... },       // 最多 40 个
  init(ctx) { return mem; },              // 开场调用一次，返回你的记忆对象
  think(view, mem) { return '动作'; },     // 每帧调用，可修改 mem
  draw(g, v) { ... },                     // 画自己（纯函数，拿不到 mem）
  drawProjectile(g, p, v) { ... }         // 可选：画飞行道具
};

body 默认值：width 46(碰撞宽度, 24~140) height 130(60~220) crouchHeight 约 0.66×height walkSpeed 3.4 backSpeed 2.8 dashSpeed 9 dashFrames 16 backdashFrames 20 jumpSpeed 15 jumpForward 4.2 gravity 0.72。
受击框由引擎按 body 自动生成（站/蹲/空中）；出招期间伸出的判定框附近会自动长出“手脚受击框”，所以长手长脚的招被挥空时会被反打。

【三、动作（think 的返回值）】
基础动作：idle, forward, back(后退且站防), crouch, guard(站防), guard_low(蹲防), crouch_back(同蹲防), jump, jump_forward, jump_back, dash_forward, dash_back(后撤步，前 5 帧无敌)
或者返回你的任一招式 id。地面招只能在地面出，stance:'air' 的招只能在空中出（每次跳跃一次，取消除外）。
非法或无法执行的动作视为 idle；抛异常/超时也视为 idle 并记错误。

【四、招式定义（帧数据）】
{
  name: '显示名(≤14字)',        // 出招时屏幕上会弹出这个名字，起个好名字
  kind: 'normal' | 'special' | 'super' | 'throw',
  stance: 'stand' | 'crouch' | 'air',   // crouch 招出招时使用蹲姿受击框
  startup: 5, active: 3, recovery: 10, // 前摇/判定/收招帧数
  damage: 40,                 // 0~400
  hitstun: 18,                // 命中硬直；比 recovery 大 → 命中有利（可以接连段）
  blockstun: 12,              // 被防硬直；比 recovery 小 → 被防不利（会被确反）
  guard: 'mid' | 'low' | 'high' | 'unblockable',
  knockback: 5,               // 命中后把对手推开的速度，负数=拉近
  launch: 0,                  // >0 把对手打飞到空中（约 8~14）
  knockdown: false,           // 命中击倒
  hitstop: 8,                 // 命中顿帧（重击可以加大，更有打击感）
  chip: 0.15,                 // 被防时的削血比例（0~0.5）
  hitboxes: [ { x, y, w, h, frames: [起, 止], group: 0, ...可覆盖上面任一攻击属性 } ],
      // x,y 是判定框中心，相对脚底；+x 为面朝方向。frames 默认等于 active 区间。
      // 同一 group 的框一招只能命中一次；多段招给不同 group，并错开 frames。
  hurtboxes: [ { x, y, w, h, frames } ],   // 可选：额外受击框
  motion: [ { frames: [起, 止], dx: 4, dy: 9 } ],   // 每帧位移（dx 向前；dy 设了就覆盖重力，用于升龙/突进）
  projectile: { frame, x, y, vx, vy, gravity, w, h, life, hits, hitGap, ...攻击属性 },  // 飞行道具
  invuln: [1, 6],             // 这些帧完全无敌（升龙类反击技）
  cancel: ['special', 'super'],  // 打中/被防后能取消成什么
  cost: 0,                    // 消耗气槽（super 至少 100）
  fx: { style: 'strike'|'slash'|'energy'|'fire'|'lightning'|'wind'|'ice', color: '#ff7a3d' },  // 引擎给招式加的特效风格与颜色
  fling: { vx: 7, vy: 10 }    // 只对 throw：把对方扔出去的速度
}
招式预算（超出部分引擎会自动削弱，并在页面「招式表」里标 ⚠，所以请自己控制在范围内）：
- 起手下限：normal 3 帧，throw / special 4 帧，super 5 帧。
- 一招总伤害（各 group 最大值之和 + 飞行道具伤害×hits）上限：normal = min(100, 20 + 起手×9)；special = min(180, 80 + 起手×10)；throw 130；super 400。越快的招越轻。
- 判定框最远到身前：normal 170、throw 90、special 300、super 420 像素（飞行道具不限）。
- 无敌只给 special（最多 10 帧）和 super（最多 20 帧）；带无敌的招收招至少 18 帧（被防必吃确反）。
- 地面招被防后攻击方最多 +3 帧有利：blockstun ≤ (招式总帧数 − 判定框结束帧) + 3。
细则（容易搞错的地方）：
- 帧号从 1 开始、两端都包含：招式第 1 帧就是出招的第一帧；判定段 = 第 startup+1 帧 ~ 第 startup+active 帧。hitboxes.frames、motion.frames、invuln 都用这个编号。
- 省略字段的默认值：kind 'normal'；stance 'stand'；startup 5；active 3；recovery 10；damage 40；hitstun 12+damage/8；blockstun 0.7×hitstun；guard 'mid'（空中招默认 'high'）；knockback 5；launch 0；knockdown false；hitstop 5+damage/30；chip normal/throw 为 0、special 0.15、super 0.25（也可以自己填，normal 填了同样会削血）；hitbox x40 y70 w40 h30。
- projectile 默认：frame=startup+1，x60 y80，vx8 vy0 gravity0，w40 h30，life90，hits1，hitGap6；damage、hitstun 没写就继承本招，其余攻击属性（knockback、launch、knockdown 等）不继承、用默认值，guard 默认 'mid'。x、y、vx 都按「面朝方向为 +x」填写，引擎会自动镜像。
- knockback 是对手被推开的初速度，之后每帧乘 0.8 衰减，总位移约为 knockback×5 像素；版边推不动时反推到攻击方身上。
- 空中招落地即中断，进入 6 帧落地硬直。
- 预算里的「距离」= 判定框最远边 x + w/2；enemyMoves 的 reach 也是这个值。「被防 +3」只约束地面招，不约束空中招和飞行道具。
- 取消窗口：本招已打中或被防（不含投）之后，从判定段第一帧起，到最后一个判定框结束后 10 帧内，都可以输入下一招来取消；self.canCancel 就表示此刻能取消。
- 不能行动时返回招式 id 会进入 6 帧输入缓冲，可行动后立刻发出；不想出招就返回 'idle' 或 null。
- view 里的 x、vx 都是世界坐标（+x 向右，与 facing 无关）；distance = |对手x − 自己x|（对手为 12 帧前的位置）；projectiles 的坐标也是世界坐标。draw 收到的 v.vx 则是「向前为正」。
- 名字长度按字符数计算（中英文都算 1）。
- 每帧 400 条指令按基础绘图调用计数：一次 Rig.draw 约 6 条，push/pop/translate 等也各算 1 条，超出部分会被丢弃。poly/circle/oval 的 alpha 同时作用于填充和描边。
- 沙箱里没有 import、DOM、网络；Math.random、Rig、g 都已注入，直接用。
- body 取值范围：walkSpeed/backSpeed 1~8，dashSpeed 3~20，dashFrames/backdashFrames 6~30，jumpSpeed 8~24，jumpForward 0~10，gravity 0.3~1.6，超出会被夹到边界。
- 同一招里给 move 和 projectile 都写 damage 没问题：预算只统计判定框和 projectile 的伤害；move 上的 damage 只作为判定框/道具没写时的默认值。被防 +3 的约束按每个判定框各自的结束帧计算。
- 用 motion 的 dy 把自己带上天的地面招（升龙类）：出招期间 self.airborne 为 true，招式照常走完；结束时如果还在空中就进入 fall（下落，不能行动）直到落地。这种招仍然可以按 cancel 规则取消。「落地即中断」只针对 stance:'air' 的招。
- 投技抓住后：双方定住 24 帧（此时 v.move.connected === 'throw'，投方无敌），然后按 fling 把对手扔出去并结算伤害。
- 输入缓冲：缓冲中的招式在可行动时自动发出，期间返回 'idle' 不会取消它，只有新的招式/跳/冲刺会覆盖它。
- 道具相撞：每次重叠双方各扣 1 次 hits，所以 2 段道具能吃掉 1 段道具继续飞。
- view 的 guard 字段为 'high' | 'low' | null；enemyMoves 里 projectile 是布尔值，invuln 是 [起, 止] 或 null，纯飞行道具招的 reach 为 null。

【draw 的坐标与角度约定】
- 原点永远是脚底（空中也一样，引擎按角色高度整体平移）。
- 所有 g 的角度（rotate、oval 的 angle、arc 的 start/end）都是弧度：0 = 面朝方向(+x)，正值 = 逆时针（从前方转向上方）。
- g.text 以 (x, y) 为水平居中点、y 为文字基线，文字不会被镜像。
- 引擎会整体旋转/倾斜你的画面来表现受击后仰、被打飞旋转、倒地躺平和起身，你只需画「挨打姿势」，不要自己再转。
- 顿帧和超必杀暂停期间 v.move.frame 不前进，但 v.tick 继续增加（可以用 v.tick 做持续闪烁）。
- Rig 的角度单位是度；lean、head 正值 = 向前倾；handFAngle 等与四肢同一套角度约定。Rig.lerp：只有一边有的键保留那一边的值，非数字字段（如 ground）取 b 的值。
throw（投技）：判定框碰到对手身体就抓住，无法防御，只能在地面抓地面上的人；判定框要短（x≈48,w≈50，只比身体接触远一点）。

【五、think 的输入 view】
view = {
  tick, frame, round, timeLeft(帧), stage:{left:-600, right:600}, reactionDelay:12,
  self:  { x, y, vx, vy, facing(1/-1), state, stateFrame, airborne, hp, maxHp, meter, wins, stun, guard, invulnerable,
           height, width, inCorner, move:{id,name,kind,frame,phase('startup'|'active'|'recovery'),total(挥空后含加长的收招),connected(null|'hit'|'block'|'throw'),whiffed(已挥空)}|null,
           canAct(现在能出招), canCancel(现在能取消), airMoveUsed, comboOnEnemy },
  enemy: { 同上的公开字段，但为 12 帧前的状态 },
  distance,                                  // 你与「12 帧前的对手」的 x 距离
  projectiles: [ { id, owner, moveId, x, y, vx, vy, w, h, age, mine } ]   // 自己的为实时，对手的为 12 帧前
}
state 取值：idle walk_f walk_b crouch guard guard_low prejump air fall land dash move hitstun blockstun launched knockdown wakeup thrown ko win。
init(ctx) 的 ctx = { player(0/1), seed, stage, reactionDelay, maxHp, meterMax, superCost, myMoves, enemyMoves, enemy:{name, body} }。
enemyMoves 是对手招式的公开帧数据（id,name,kind,stance,startup,active,recovery,damage,guard,cost,reach,projectile,invuln），可据此判断该防上还是防下、多远是安全距离。
Math.random 已被替换为种子随机（同种子必然重现同一场比赛），尽情用它制造变化。

【六、draw：让人类看得懂（评分重点）】
draw(g, v) 在“角色本地坐标”里画：原点=脚底中心，+x=面朝方向，+y=向上。引擎自动处理镜像、位置、受击白闪、倒地翻转、残影、震屏、招式名、命中特效。
v = { tick, round, phase, frozen, state, stateFrame, airborne, vx(向前为正), vy, hp, meter, stun, stunMax, guard('high'|'low'|null),
      invulnerable, height, move:{id,name,kind,frame,phase,startup,active,recovery,total,progress(0~1),connected}|null, enemy:{dx,dy,state} }
必须做到：
1. 每个招式至少三个姿势：前摇（明显的蓄力/后拉，让观众预感要出什么）→ 判定（肢体/武器伸到判定框的位置）→ 收招（慢慢收回，露出破绽）。判定框要和画出来的手脚/刀光对得上。
2. 受击（hitstun/launched/thrown/knockdown/ko）要有明显的后仰挨打姿势；防御（guard/guard_low/blockstun）要有架挡姿势；走路、跳跃、冲刺、蹲、胜利都要有区别。
3. 必杀技与超必杀要有持续的特效（光环、气流、拖尾、文字），用 v.move.frame / v.tick 做动画；角色要有一眼可辨的配色与标志物。
4. 尺寸建议：身高 120~150 像素，线宽 8 左右，太细的线在大屏上看不清。

绘图 API（g）：
g.line(color, width, [x1,y1,x2,y2,...], alpha)        折线（圆头）
g.poly(color, [x1,y1,...], alpha, strokeColor, strokeWidth)  填充多边形
g.curve(color, width, x1,y1, cx1,cy1, cx2,cy2, x2,y2, alpha)  三次贝塞尔
g.circle(color, x, y, r, alpha, strokeColor, strokeWidth)
g.oval(color, x, y, rx, ry, angleRad, alpha, strokeColor, strokeWidth)
g.arc(color, width, x, y, r, startRad, endRad, alpha)
g.glow(color, x, y, r, alpha)                          发光（叠加混合）
g.text(str, x, y, size, color, alpha)                  文字（自动不镜像，≤32 字）
g.push() g.pop() g.translate(x, y) g.rotate(rad) g.scale(sx, sy)
颜色用 '#rrggbb' / 'rgba(...)' / 'hsl(...)'。每帧最多 400 条指令。

Rig 骨架助手（全局可用，推荐人形角色使用）：
  姿势 pose = { lean, head, armF, armB, legF, legB, x, y, ground }
  - 角度单位为度。四肢 [上段角度, 弯曲角度]：0=竖直向下，90=水平向前，180=竖直向上，-90=向后；下段角度 = 上段 + 弯曲。
  - F 是靠近观众的前侧手脚，B 是后侧。lean 躯干前倾，head 头额外前倾。
  - ground 默认 true：自动把最低的脚/膝贴地；空中姿势写 ground:false。
  - 骨长：hip 64, torso 46, neck 7, head 13, upperArm 25, foreArm 23, thigh 33, shin 33（可在 style.dims 覆盖）。
  Rig.draw(g, pose, { color, backColor, width, headColor, drawHead, torsoColor, torsoScale, backAlpha, dims }) → 关节坐标 j
     j 有 hip neck shoulder head elbowF handF elbowB handB kneeF footF kneeB footB（各为 {x,y}），以及 headR, handFAngle, torsoAngle。
     用 j.handF 等位置继续画武器、拳套、头饰、特效。
  Rig.solve(pose, dims) 只算关节不画；Rig.lerp(a, b, t) 插值两个姿势（t=1 时等于用 b 覆盖 a）；Rig.ease/easeOut/easeIn(t)。
  好看的格斗站姿参考：{ lean: 12, head: 4, armF: [58, 92], armB: [32, 112], legF: [34, -46], legB: [-30, -14] }
  前摇→判定的标准写法：
    if (m.frame <= m.startup) pose = Rig.lerp(base, windup, Rig.easeOut(m.frame / m.startup));
    else if (m.frame <= m.startup + m.active) pose = strike;
    else pose = Rig.lerp(strike, base, Rig.ease((m.frame - m.startup - m.active) / m.recovery));

drawProjectile(g, p, v)：原点=道具中心，+x=飞行方向。p = { id, moveId, age, vx, vy, w, h }。

【七、打法建议（观赏性 = 博弈）】
- 只进攻不防守的角色既不好看也不稳：因为有 12 帧反应延迟，“看到再防”对快招来不及，近身时要主动混入预防（guard / guard_low 持续 10 帧左右）。观众最爱看的是“防住 → 确反”和“防太久 → 被投”这类你来我往；如果对手总在防，就用投技和下段/上段去破。
- 准备一套“确认连段”：轻攻击 → 看 self.canCancel && self.move.connected==='hit' 再接必杀/超必杀；被防住就停手或换投。
- 根据 enemyMoves 的 guard 字段选择站防/蹲防；对手收招（enemy.move.phase==='recovery'）时用快招确反。
- 学会“立回”（走位）：中距离站在对手攻击距离（enemyMoves 的 reach）外一点，前后小步移动（back 本身就是站防），等对手挥空再用够得着的招反击；对手往前走进你的距离时用长招迎击。别每秒乱按两三招——挥空会被惩罚，比赛也会变成看不懂的互殴。
- 不要无脑连发同一招；混合前进、后退、防御、投、下段、跳入，并让意图持续若干帧（突然改主意太频繁看起来像抽搐）。
- 有对空技（升龙/上勾拳）应对对手跳入；倒地起身时要么防御要么无敌技。
- think 必须很快（每帧几毫秒以内），不要写大循环。

【八、交付要求】
只输出一个完整的 .js 文件内容，以 export default 导出；所有招式帧数据合理（伤害、硬直、判定框位置与画面一致）；角色有鲜明的外形与配色；招式名让观众一看就懂。

—— 最小可运行模板（可在此基础上改造） ——
const C = { main: '#58d6ff', dark: '#1d3b5c', light: '#ffffff' };
const IDLE = { lean: 12, head: 4, armF: [58, 92], armB: [32, 112], legF: [34, -46], legB: [-30, -14] };
const CROUCH = { lean: 22, head: -10, armF: [60, 95], armB: [40, 105], legF: [62, -112], legB: [12, -88] };
const JUMP = { lean: 8, armF: [70, 70], armB: [-30, 70], legF: [70, -110], legB: [20, -100], ground: false };
const GUARD = { lean: 2, head: 14, armF: [78, 96], armB: [66, 104], legF: [30, -44], legB: [-30, -12] };
const HURT = { lean: -24, head: -20, armF: [-40, 40], armB: [-70, 30], legF: [16, -10], legB: [-26, 0] };
const POSES = {   // [前摇, 判定]
  jab: [{ armF: [70, 100] }, { lean: 16, armF: [88, 2] }],
  low: [{ legF: [40, -80] }, { lean: -6, legF: [84, 0], legB: [-10, -90] }],
  rising: [{ lean: 24, armF: [30, 120] }, { lean: -8, armF: [170, 0], legF: [40, -70] }],
  fireball: [{ lean: -8, armF: [-40, 60], armB: [-50, 60] }, { lean: 14, armF: [90, 0], armB: [86, 0] }],
  grab: [{ armF: [80, 20] }, { lean: -10, armF: [130, 40], armB: [120, 30] }],
  air_kick: [{ legF: [80, -120] }, { lean: -16, legF: [70, 0], legB: [20, -100] }],
  super: [{ lean: -10, armF: [-60, 80], armB: [-80, 60] }, { lean: 18, armF: [90, 0], armB: [80, 10], legF: [50, -40], legB: [-46, 0] }]
};
export default {
  meta: { name: '示例拳士', title: '模板', colors: [C.main, C.dark, C.light] },
  body: { width: 50, height: 130, crouchHeight: 86 },
  moves: {
    jab: { name: '刺拳', startup: 4, active: 2, recovery: 8, damage: 30, hitstun: 15, blockstun: 10,
           hitboxes: [{ x: 66, y: 98, w: 40, h: 20 }] },
    low: { name: '下段踢', stance: 'crouch', startup: 6, active: 3, recovery: 12, damage: 38, hitstun: 16, guard: 'low',
           hitboxes: [{ x: 70, y: 14, w: 50, h: 22 }] },
    grab: { name: '过肩摔', kind: 'throw', startup: 5, active: 3, recovery: 22, damage: 110,
            hitboxes: [{ x: 48, y: 70, w: 50, h: 80 }], fling: { vx: 8, vy: 10 } },
    air_kick: { name: '飞踢', stance: 'air', startup: 5, active: 10, recovery: 6, damage: 50, guard: 'high',
                hitboxes: [{ x: 50, y: 30, w: 50, h: 40 }] },
    fireball: { name: '气功波', kind: 'special', startup: 13, active: 2, recovery: 24, damage: 60,
                projectile: { frame: 14, x: 60, y: 92, vx: 9, w: 44, h: 30, life: 90 }, fx: { style: 'energy', color: C.main } },
    rising: { name: '升龙拳', kind: 'special', startup: 4, active: 10, recovery: 26, damage: 100, launch: 13, knockdown: true,
              invuln: [1, 6], hitboxes: [{ x: 36, y: 120, w: 50, h: 110 }], motion: [{ frames: [5, 14], dx: 2.5, dy: 9 }],
              fx: { style: 'fire', color: '#ffb03d' } },
    super: { name: '真·连环拳', kind: 'super', startup: 8, active: 24, recovery: 30, damage: 45, hitstun: 30,
             hitboxes: [0, 1, 2, 3].map(i => ({ x: 80, y: 90, w: 110, h: 90, frames: [9 + i * 6, 12 + i * 6], group: i }))
               .concat([{ x: 80, y: 90, w: 110, h: 100, frames: [31, 32], group: 4, damage: 120, knockdown: true, knockback: 14 }]),
             motion: [{ frames: [9, 30], dx: 2 }], fx: { style: 'lightning', color: C.main } }
  },
  init(ctx) {
    const em = {};
    for (const m of ctx.enemyMoves) em[m.id] = m;
    return { em, intent: 'idle', until: 0 };
  },
  think(v, mem) {
    const s = v.self, e = v.enemy, d = v.distance, R = Math.random();
    if (s.move && s.canCancel && s.move.connected === 'hit' && (s.move.id === 'jab' || s.move.id === 'low'))
      return s.meter >= 100 ? 'super' : 'fireball';
    if (s.airborne) return d < 150 && e.y < s.y ? 'air_kick' : 'idle';
    if (!s.canAct) return 'idle';
    if (e.airborne && d < 170 && e.vy <= 0) return 'rising';
    if (e.move && e.move.phase === 'startup' && d < 230) {
      const m = mem.em[e.move.id];
      if (m && m.kind === 'throw') return 'jab';
      return m && m.guard === 'low' ? 'guard_low' : 'guard';
    }
    if (e.move && e.move.phase === 'recovery' && d < 110) return 'jab';
    if (v.tick < mem.until) return mem.intent;
    const hold = (a, n) => { mem.intent = a; mem.until = v.tick + n; return a; };
    if (d > 380) return R < 0.06 ? 'fireball' : hold('forward', 12);
    if (d > 130) return R < 0.2 ? 'dash_forward' : R < 0.3 ? 'jump_forward' : hold('forward', 8);
    if (R < 0.25) return 'jab';
    if (R < 0.4) return 'low';
    if (R < 0.5) return 'grab';
    return hold(R < 0.8 ? 'guard_low' : 'guard', 12);
  },
  draw(g, v) {
    let pose = IDLE;
    const st = v.state;
    if (st === 'crouch' || st === 'prejump' || st === 'land' || st === 'guard_low') pose = CROUCH;
    else if (st === 'guard' || st === 'blockstun') pose = v.guard === 'low' ? CROUCH : GUARD;
    else if (st === 'air' || st === 'fall') pose = JUMP;
    else if (['hitstun', 'launched', 'thrown', 'knockdown', 'ko'].includes(st)) pose = HURT;
    else if (st === 'walk_f' || st === 'walk_b') {
      const ph = v.stateFrame * 0.2;
      pose = Rig.lerp(IDLE, { legF: [34 + Math.sin(ph) * 18, -46], legB: [-30 - Math.sin(ph) * 18, -14] }, 1);
    } else if (st === 'move' && v.move && POSES[v.move.id]) {
      const m = v.move;
      const base = m.id === 'low' ? CROUCH : m.id === 'air_kick' ? JUMP : IDLE;
      const windup = Rig.lerp(base, POSES[m.id][0], 1), strike = Rig.lerp(base, POSES[m.id][1], 1);
      if (m.frame <= m.startup) pose = Rig.lerp(base, windup, Rig.easeOut(m.frame / m.startup));
      else if (m.frame <= m.startup + m.active || m.connected === 'throw') pose = strike;
      else pose = Rig.lerp(strike, base, Rig.ease((m.frame - m.startup - m.active) / Math.max(1, m.recovery)));
    }
    if (v.airborne) pose = Object.assign({}, pose, { ground: false });
    const j = Rig.draw(g, pose, { color: C.light, backColor: '#9fb6cc', width: 8.5, headColor: C.main });
    g.circle(C.main, j.handF.x, j.handF.y, 7);
    g.line(C.main, 5, [j.head.x - 13, j.head.y + 4, j.head.x + 13, j.head.y + 4]);
    if (v.move && v.move.kind !== 'normal' && v.move.phase !== 'recovery')
      g.glow(C.main, j.handF.x, j.handF.y, 30 + 10 * Math.sin(v.tick * 0.5), 0.6);
  },
  drawProjectile(g, p) {
    g.glow(C.main, 0, 0, 40, 0.6);
    g.circle(C.light, 0, 0, 12 + Math.sin(p.age * 0.6) * 2);
    g.circle(C.main, 0, 0, 18, 0.5);
  }
};
```

---

## 第二部分：常见坑

- **判定框与画面对不上**：用页面右下的「判定框」开关检查——红框是攻击判定，绿/蓝框是受击框。手伸到哪里，判定就该在哪里。
- **招式全是正帧**：如果 blockstun > recovery，被防也能继续压，对手无法反击，比赛会变成单方面碾压；正常的重招被防应当吃亏。
- **起手太快的必杀**：12 帧以下的招对手只能猜，配合高伤害会很强，但也意味着你自己的招被预判防住时要吃确反。
- **空中招没设 ground:false**：空中姿势会被强行贴地，看起来像跳起来时腿在“踩空气”。
- **draw 里用 mem**：draw 拿不到 mem，所有动画请用 v.tick、v.stateFrame、v.move.frame 计算。
- **think 抛异常**：这一帧会被当成 idle（站着挨打），并在页面错误栏显示。

## 第三部分：本地自测

1. 把文件放到 `v3/fighters/你的id.js`，在 `v3/` 下运行 `node tools/duel.js 你的id claude` 看胜负、连击、防御、投技统计。
2. `node tools/report.js 你的id` 打印帧数据体检：每招的命中/被防有利帧、总伤害、距离，以及被预算削弱的地方。
3. `node tools/pace.js 你的id 对手id` 看比赛节奏：每局时长、每分钟起连段/挥空/防住次数、各状态占时、双方距离分布。每分钟出招远超 100、几乎不防，说明在乱按。
4. `node tools/posesheet.js 你的id` 生成 `v3/shots/poses_你的id_*.png`：每个状态、每个招式的前摇/判定/收招姿势与判定框一览。
5. `node build.js` 后打开 `v3/index.html`，或直接在页面上用「导入」加载 .js 文件观战。
