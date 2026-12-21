(()=>{'use strict';
const canvas=document.getElementById('world'),ctx=canvas.getContext('2d'),menu=document.getElementById('menu'),game=document.getElementById('game'),music=document.getElementById('music');
const $=id=>document.getElementById(id);let duration=60,playing=false,paused=false,ended=false,last=0,elapsed=0,attackCooldown=0,shotCooldown=0,shake=0,muted=false,dropCooldown=5,platformCooldown=2,slowTime=0,damageBoost=0,paralyze=0,shield=0,speedBoost=0,healFlash=0;
const keys={left:false,right:false,shoot:false};let player,boss,shots,hazards,particles,platforms,powerups,superEnergy;
const phases=[['INDUCCIÓN',.2],['PRUEBA TÉCNICA',.4],['ENTREVISTA FINAL',.6],['HORAS EXTRA',.8],['AGARRAS LA PALA',1]];
const attacks=['¡LABURO!','¡AGARRA LA PALA!','¡EXPERIENCIA LABORAL!','¿DÓNDE ESTÁ TU CURRÍCULUM?','¡NO ESTÁS CUALIFICADO!','¡5 AÑOS DE EXPERIENCIA!','¡HORAS EXTRA!','¡SIN DESCANSOS!','¡PRODUCTIVIDAD!','¡EL JEFE TE OBSERVA!','¡NO HAY VACACIONES!','¡TE FALTA EXPERIENCIA!','¡PRESENTA TU CV!','¡REUNIÓN A LAS 7 AM!','¡SALARIO EMOCIONAL!','¡TRABAJO BAJO PRESIÓN!'];
const powerTypes=['heal','speed','shield','frenzy','stun'];
function reset(){elapsed=0;attackCooldown=0;shotCooldown=0;shake=0;ended=false;paused=false;dropCooldown=4;platformCooldown=1;slowTime=0;damageBoost=0;paralyze=0;shield=0;speedBoost=0;healFlash=0;const hp=duration===60?100:duration===120?85:70;player={x:145,y:405,vy:0,hp,maxHp:hp,inv:0,face:1,dodge:0,ground:true,platform:-1,stunAmmo:0};boss={hp:1000,x:770,y:270};shots=[];hazards=[];particles=[];platforms=[];powerups=[];superEnergy=0;updateHud()}
function updateHud(){ $('healthbar').style.width=Math.max(0,player.hp/player.maxHp*100)+'%';$('healthpct').textContent=Math.ceil(player.hp)+'%';$('bossbar').style.width=Math.max(0,boss.hp/10)+'%';$('superbar').style.width=superEnergy+'%';$('timer').textContent=String(Math.floor(Math.max(0,duration-elapsed)/60)).padStart(2,'0')+':'+String(Math.floor(Math.max(0,duration-elapsed)%60)).padStart(2,'0');let count=duration===300?5:3,shortNames=['INDUCCIÓN','PRUEBA TÉCNICA','ENTREVISTA FINAL'];let p=Math.min(count-1,Math.floor(elapsed/(duration/count)));$('phase').textContent='FASE '+(p+1)+' · '+(duration===300?phases[p][0]:shortNames[p]);$('effectText').textContent=[shield>0?'ESCUDO '+Math.ceil(shield)+'s':'',speedBoost>0?'VELOCIDAD '+Math.ceil(speedBoost)+'s':'',damageBoost>0?'DAÑO ×2 '+Math.ceil(damageBoost)+'s':'',slowTime>0?'TIEMPO LENTO '+Math.ceil(slowTime)+'s':'',paralyze>0?'JEFE PARALIZADO':(player.stunAmmo>0?'BALA PARALIZANTE ×'+player.stunAmmo:'')].filter(Boolean).join(' · ')}
function start(){duration=Number(document.querySelector('.durations .selected').dataset.time);reset();menu.classList.add('hidden');game.classList.remove('hidden');playing=true;paused=false;ended=false;music.currentTime=0;music.volume=muted?0:.55;music.play().catch(()=>{});last=performance.now();requestAnimationFrame(loop)}
document.querySelectorAll('.durations button').forEach(b=>b.onclick=()=>{document.querySelectorAll('.durations button').forEach(x=>x.classList.remove('selected'));b.classList.add('selected')});$('start').onclick=start;
$('soundMenu').onclick=()=>{muted=!muted;music.volume=muted?0:.55;$('soundMenu').textContent='♫ AUDIO: '+(muted?'SILENCIADO':'ACTIVADO')};
function pause(){if(!playing||ended)return;paused=!paused;if(paused){keys.left=keys.right=keys.shoot=false;}$('overlay').classList.toggle('hidden',!paused);$('overlayTitle').textContent='PAUSA';$('overlayText').textContent='Respira. Recursos Humanos no se irá a ninguna parte.';if(paused)music.pause();else{music.play().catch(()=>{});last=performance.now();requestAnimationFrame(loop)}}$('pause').onclick=pause;$('resume').onclick=pause;$('restart').onclick=()=>{$('overlay').classList.add('hidden');start()};
function key(e,on){let k=e.key.toLowerCase();if(['arrowleft','arrowright',' ','shift'].includes(k))e.preventDefault();if(k==='a'||k==='arrowleft')keys.left=on;if(k==='d'||k==='arrowright')keys.right=on;if(k==='j'||k==='z')keys.shoot=on;if(on&&k===' '&&player.ground){player.vy=-570;player.ground=false;player.platform=-1}if(on&&k==='shift'&&player.dodge<=0){player.dodge=.28;player.inv=.42}if(on&&k==='k')superAttack()}
window.addEventListener('keydown',e=>key(e,true));window.addEventListener('keyup',e=>key(e,false));
// Robust touch + pointer controls. Pointer capture prevents mobile browsers from
// losing a held movement/fire button when the finger drifts slightly.
function releaseTouchKeys(){keys.left=keys.right=keys.shoot=false}
window.addEventListener('blur',releaseTouchKeys);
document.addEventListener('visibilitychange',()=>{if(document.hidden)releaseTouchKeys()});
document.querySelectorAll('.mobile-controls [data-key]').forEach(b=>{
 const k=b.dataset.key; let held=false;
 const down=e=>{
  e.preventDefault(); if(held)return; held=true;
  try{b.setPointerCapture(e.pointerId)}catch(_){}
  if(!playing||paused||ended)return;
  if(k==='left'||k==='right'||k==='shoot')keys[k]=true;
  else if(k==='jump'&&player&&player.ground){player.vy=-570;player.ground=false;player.platform=-1}
  else if(k==='dodge'&&player&&player.dodge<=0){player.dodge=.28;player.inv=.42}
  else if(k==='super')superAttack();
 };
 const up=e=>{if(e)e.preventDefault();held=false;if(k in keys)keys[k]=false};
 b.addEventListener('pointerdown',down,{passive:false});
 b.addEventListener('pointerup',up,{passive:false});
 b.addEventListener('pointercancel',up,{passive:false});
 b.addEventListener('lostpointercapture',up,{passive:false});
 b.addEventListener('contextmenu',e=>e.preventDefault());
});
function superAttack(){if(!playing||paused||superEnergy<100)return;superEnergy=0;boss.hp-=damageBoost>0?300:150;shake=12;burst(player.x,player.y-35,30);updateHud()}
function burst(x,y,n){for(let i=0;i<n;i++)particles.push({x,y,vx:(Math.random()-.5)*450,vy:(Math.random()-.5)*400,t:.65})}
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h))}function text(t,x,y,size,color,align='center'){ctx.font=`bold ${size}px DM Mono,monospace`;ctx.textAlign=align;ctx.fillStyle=color;ctx.fillText(t,x,y)}
const backgrounds=['assets/background-office.jpg','assets/background-archive.jpg','assets/background-industrial.jpg'].map(src=>{const im=new Image();im.src=src;im.onload=()=>{if(!playing)draw()};return im});
function drawBackground(){
 // Three user-provided environments progress with the fight:
 // 1-minute and 2-minute modes use one background per stage;
 // 5-minute mode uses office (phases 1-2), archive (3-4), industrial (5).
 const count=duration===300?5:3;
 const stageLength=duration===300?60:duration/3;
 const phase=Math.min(count-1,Math.floor(elapsed/stageLength));
 const bgIndex=count===5?Math.min(2,Math.floor(phase*3/5)):phase;
 const im=backgrounds[bgIndex];
 if(im&&im.complete&&im.naturalWidth){
   ctx.drawImage(im,0,0,960,540);
 }else{
   rect(0,0,960,540,'#a99b86');
 }
 // Slight cinematic tint preserves readable gameplay and makes later stages feel harsher.
 if(bgIndex===1){ctx.fillStyle='rgba(28,25,20,.12)';ctx.fillRect(0,0,960,540)}
 if(bgIndex===2){ctx.fillStyle='rgba(12,18,24,.20)';ctx.fillRect(0,0,960,540)}
 // Keep the gameplay floor visually grounded over the backgrounds.
 ctx.fillStyle='rgba(24,20,18,.10)';ctx.fillRect(0,500,960,40);
}
// Pixel-art caricature inspired by the user's supplied reference: silver hair, navy jacket, jeans and white trainers.
function drawPlayer(){let x=Math.round(player.x),y=Math.round(player.y);ctx.save();ctx.translate(x,y);if(player.inv>0&&Math.floor(elapsed*18)%2===0)ctx.globalAlpha=.42;
// legs and trainers
rect(-23,-39,20,31,'#526d88');rect(-23,-15,19,12,'#718ca4');rect(4,-39,20,31,'#526d88');rect(4,-15,20,12,'#718ca4');rect(-28,-8,27,9,'#d7d8d2');rect(2,-8,30,9,'#d7d8d2');rect(-24,-12,21,4,'#f3eee2');rect(7,-12,21,4,'#f3eee2');
// jacket and arms
rect(-27,-91,54,55,'#263b60');rect(-35,-84,12,45,'#263b60');rect(23,-84,12,45,'#263b60');rect(-36,-47,13,10,'#d89a76');rect(25,-47,13,10,'#d89a76');rect(-5,-88,10,51,'#aab5c0');rect(-7,-91,14,15,'#e9e5dc');rect(-2,-76,4,33,'#8796a8');
// neck and face
rect(-8,-103,16,15,'#d99e7c');rect(-24,-132,48,36,'#d99e7c');rect(-27,-126,6,17,'#c98568');rect(21,-126,6,17,'#c98568');rect(-17,-121,8,4,'#332b2a');rect(9,-121,8,4,'#332b2a');rect(-14,-118,5,6,'#f3eee4');rect(11,-118,5,6,'#f3eee4');rect(-7,-108,14,3,'#a96555');rect(-5,-101,10,3,'#70423c');
// silver hair
rect(-26,-139,52,13,'#c7c9c5');rect(-22,-145,42,9,'#e0ded6');rect(-28,-135,9,13,'#dedbd3');rect(19,-135,9,13,'#dedbd3');rect(-17,-141,9,5,'#f0eee7');rect(2,-145,10,5,'#f0eee7');rect(-24,-130,6,8,'#a9aaa8');
ctx.restore()}
function drawBoss(){ctx.save();ctx.translate(boss.x,boss.y);ctx.rotate(Math.sin(elapsed*2)*.025);ctx.fillStyle='#fffdf7';ctx.strokeStyle='#283c83';ctx.lineWidth=7;ctx.beginPath();ctx.roundRect(-118,-145,236,290,4);ctx.fill();ctx.stroke();ctx.strokeStyle='#7783ad';ctx.lineWidth=2;ctx.strokeRect(-109,-136,218,272);text('JOB APPLICATION FORM',0,-111,14,'#242d58');text('POSITION APPLIED FOR',-3,-88,9,'#34344b');ctx.strokeStyle='#45465a';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(-85,-80);ctx.lineTo(80,-80);ctx.stroke();text('APPLICANT PROFILE',0,-60,12,'#28345f');
// form fields
for(let i=0;i<5;i++){text(['NAME:','POSTAL ADDRESS:','PHONE NO:','EMAIL ADDRESS:','QUALIFICATIONS:'][i],-94,-31+i*25,8,'#55536a','left');rect(-24,-38+i*25,111,2,'#aaa9a2')}
text('WORK EXPERIENCE',0,105,10,'#28345f');rect(-88,115,176,2,'#aaa9a2');
// angry face integrated into the form
ctx.fillStyle='#49344a';ctx.beginPath();ctx.ellipse(-37,-43,12,15,0,0,Math.PI*2);ctx.ellipse(37,-43,12,15,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(-34,-47,4,0,7);ctx.arc(40,-47,4,0,7);ctx.fill();ctx.strokeStyle='#49344a';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(-51,-63);ctx.lineTo(-25,-57);ctx.moveTo(25,-57);ctx.lineTo(51,-63);ctx.moveTo(-20,-19);ctx.lineTo(20,-19);ctx.stroke();ctx.restore()}
function drawShovel(p){ctx.save();ctx.translate(p.x,p.y);ctx.fillStyle='#8a5a32';ctx.strokeStyle='#302b31';ctx.lineWidth=3;ctx.beginPath();ctx.roundRect(-p.w/2,-5,p.w,10,4);ctx.fill();ctx.stroke();ctx.fillStyle='#aeb7bf';ctx.beginPath();ctx.moveTo(-p.w/2+5,-5);ctx.lineTo(-p.w/2-18,-16);ctx.lineTo(-p.w/2-25,0);ctx.lineTo(-p.w/2-15,15);ctx.lineTo(-p.w/2+5,5);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle='#c7cdd0';ctx.fillRect(p.w/2-8,-8,7,16);ctx.restore()}
function drawPower(p){ctx.save();ctx.translate(p.x,p.y);ctx.fillStyle='#fff2d1';ctx.strokeStyle='#382c38';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,15,0,Math.PI*2);ctx.fill();ctx.stroke();let c={heal:'#62b77b',speed:'#f1c45c',shield:'#69b9d4',frenzy:'#d66a72',stun:'#a78be0'}[p.type];ctx.fillStyle=c;ctx.beginPath();ctx.arc(0,0,10,0,Math.PI*2);ctx.fill();text({heal:'+',speed:'»',shield:'◇',frenzy:'×2',stun:'Zz'}[p.type],0,4,p.type==='frenzy'?9:13,'#241e2a');ctx.restore()}
function draw(){ctx.save();if(shake>0)ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);drawBackground();platforms.forEach(drawShovel);hazards.forEach(h=>{ctx.save();ctx.translate(h.x,h.y);ctx.rotate(h.rot||0);ctx.fillStyle='#f4d88f';ctx.strokeStyle='#623c4a';ctx.lineWidth=3;ctx.beginPath();ctx.roundRect(-h.w/2,-18,h.w,36,7);ctx.fill();ctx.stroke();text(h.label,0,6,Math.min(14,190/h.label.length),'#4b303b');ctx.restore()});shots.forEach(s=>{ctx.fillStyle=s.stun?'#8bdcf2':'#d5a15d';ctx.strokeStyle=s.stun?'#315c91':'#4c3440';ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(s.x-7,s.y-13,14,26,4);ctx.fill();ctx.stroke();ctx.fillStyle='#f7e6c7';ctx.fillRect(s.x-4,s.y-5,8,5)});powerups.forEach(drawPower);drawPlayer();drawBoss();particles.forEach(p=>{ctx.fillStyle='#f2d18b';ctx.fillRect(p.x,p.y,5,5)});if(slowTime>0){ctx.fillStyle='#8dd6e455';ctx.fillRect(0,0,960,540)}if(shield>0){ctx.strokeStyle='#77d7f5';ctx.lineWidth=4;ctx.beginPath();ctx.arc(player.x,player.y-65,48,0,Math.PI*2);ctx.stroke()}if(shake>0)shake-=.6;ctx.restore()}
function damage(){if(player.inv>0)return;if(shield>0){shield=0;player.inv=.5;burst(player.x,player.y-50,12);return}player.hp=Math.max(0,player.hp- (duration===300?14:duration===120?11:8));player.inv=1.05;shake=8;if(player.hp<=0)finish(false);updateHud()}
function finish(win){playing=false;ended=true;music.pause();$('overlay').classList.remove('hidden');$('overlayTitle').textContent=win?'CONTRATADO':'SOLICITUD RECHAZADA';$('overlayText').textContent=win?'Has sobrevivido a Recursos Humanos. El contrato es tuyo.':'La solicitud fue rechazada. Recursos Humanos quiere hablar contigo otra vez.';$('resume').textContent='VOLVER AL MENÚ';$('resume').onclick=()=>{game.classList.add('hidden');menu.classList.remove('hidden');$('resume').textContent='CONTINUAR';$('resume').onclick=pause};$('restart').textContent='OTRA ENTREVISTA'}
function spawnPower(phase){let choices=phase===4&&duration===300?powerTypes:powerTypes.slice(0,3).concat(['stun']);let type=choices[Math.floor(Math.random()*choices.length)];powerups.push({type,x:45+Math.random()*870,y:-20,vy:105+Math.random()*35})}
function collect(p){if(p.type==='heal'){player.hp=Math.min(player.maxHp,player.hp+25);healFlash=.5}else if(p.type==='stun'){player.stunAmmo=Math.min(3,player.stunAmmo+1)}else if(p.type==='speed')speedBoost=7;else if(p.type==='shield')shield=8;else if(p.type==='frenzy'){damageBoost=8;slowTime=4}burst(p.x,p.y,12);updateHud()}
function update(dt){if(!playing||paused||ended)return;elapsed+=dt;if(elapsed>=duration){finish(true);return}let count=duration===300?5:3,stageLength=duration===300?60:duration/3,phase=Math.min(count-1,Math.floor(elapsed/stageLength)),difficulty=1+phase*.34;let worldDt=slowTime>0?dt*.48:dt;slowTime=Math.max(0,slowTime-dt);damageBoost=Math.max(0,damageBoost-dt);paralyze=Math.max(0,paralyze-dt);shield=Math.max(0,shield-dt);speedBoost=Math.max(0,speedBoost-dt);healFlash=Math.max(0,healFlash-dt);player.inv=Math.max(0,player.inv-dt);player.dodge=Math.max(0,player.dodge-dt);
let speed=(player.dodge>0?510:260)*(speedBoost>0?1.45:1);if(keys.left){player.x-=speed*dt;player.face=-1}if(keys.right){player.x+=speed*dt;player.face=1}player.x=Math.max(35,Math.min(925,player.x));let oldY=player.y;player.vy+=1450*dt;player.y+=player.vy*dt;player.ground=false;player.platform=-1;if(player.y>=405){player.y=405;player.vy=0;player.ground=true}for(let i=0;i<platforms.length;i++){let p=platforms[i];if(player.vy>=0&&oldY<=p.y&&player.y>=p.y&&player.x>p.x-p.w/2-15&&player.x<p.x+p.w/2+15){player.y=p.y;player.vy=0;player.ground=true;player.platform=i;break}}
if(keys.shoot){shotCooldown-=dt;if(shotCooldown<=0){shots.push({x:player.x+player.face*25,y:player.y-45,vx:player.face*620,stun:player.stunAmmo>0});if(player.stunAmmo>0)player.stunAmmo--;shotCooldown=.18}}
shots.forEach(s=>{s.x+=s.vx*dt;if(Math.abs(s.x-boss.x)<125&&Math.abs(s.y-boss.y)<150){s.dead=true;boss.hp-=damageBoost>0?16:8;if(s.stun)paralyze=2;superEnergy=Math.min(100,superEnergy+2.4)}});shots=shots.filter(s=>!s.dead&&s.x>-20&&s.x<980);
if(paralyze<=0){let interval=Math.max(.42,1.35-phase*.17);attackCooldown+=worldDt;if(attackCooldown>interval){attackCooldown=0;let label=attacks[Math.floor(Math.random()*attacks.length)],w=Math.max(130,label.length*8+25);let startX=80+Math.random()*800;let startY=95+Math.random()*85;let targetX=player.x+(Math.random()-.5)*55;let vy=(155+phase*42)*(duration===300?1.08:1);let travel=Math.max(.55,(player.y-18-startY)/vy);let vx=Math.max(-350,Math.min(350,(targetX-startX)/travel));hazards.push({type:'word',label,w,x:startX,y:startY,vx,vy,rot:(Math.random()-.5)*.1})}}
hazards.forEach(h=>{h.x+=h.vx*worldDt;h.y+=h.vy*worldDt;if(h.y>player.y-28&&h.y<player.y+12&&Math.abs(h.x-player.x)<h.w/2+18)damage()});hazards=hazards.filter(h=>h.y<590);
platformCooldown-=dt;if(platformCooldown<=0&&platforms.length<3){platforms.push({x:150+Math.random()*660,y:270+Math.random()*85,w:135,life:14});platformCooldown=5+Math.random()*4}platforms.forEach(p=>p.life-=dt);platforms=platforms.filter(p=>p.life>0);
dropCooldown-=dt;if(dropCooldown<=0){spawnPower(phase);dropCooldown=5+Math.random()*6}powerups.forEach(p=>{p.y+=p.vy*dt;if(Math.abs(p.x-player.x)<28&&Math.abs(p.y-(player.y-45))<40){p.dead=true;collect(p)}});powerups=powerups.filter(p=>!p.dead&&p.y<565);
particles.forEach(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.t-=dt});particles=particles.filter(p=>p.t>0);if(boss.hp<=0)finish(true);updateHud()}
function loop(now){if(!playing||paused||ended)return;let dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;update(dt);draw();if(playing&&!paused&&!ended)requestAnimationFrame(loop)}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&playing&&!paused&&!ended){last=performance.now();requestAnimationFrame(loop)}});
reset();draw();
})();
