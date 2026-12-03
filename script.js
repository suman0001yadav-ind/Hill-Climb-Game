const cv=document.getElementById('c'),ctx=cv.getContext('2d');
let W,H,dpr,Z;
function resize(){dpr=window.devicePixelRatio||1;W=innerWidth;H=innerHeight;cv.width=W*dpr;cv.height=H*dpr;Z=Math.max(.7,Math.min(1.3,H/520))}
addEventListener('resize',resize);resize();

const R=12,G=.35,K=.03,C=.3,I=1200,DRIVE=.16;
function th(x){
  const ramp=Math.min(1,Math.max(0,(x-250)/500));
  const A=(40+Math.min(x/90,45))*ramp;
  return 400+A*(Math.sin(x/220)+.5*Math.sin(x/95+1)+.25*Math.sin(x/400))-ramp*0;
}
let x,y,vx,vy,a,w,fuel,coins,dist,spin,got,alive,running,camX,camY,best=0,gasOn=false,brakeOn=false;
try{best=+localStorage.getItem('hc_best')||0}catch(e){}
const $=id=>document.getElementById(id);
$('best').textContent='Best '+best;

function reset(){
  x=100;y=th(100)-40;vx=0;vy=0;a=0;w=0;fuel=100;coins=0;dist=0;spin=0;got=new Set();alive=true;
  camX=x-W/Z*.3;camY=y-H/Z*.55;
}
function end(why){
  if(!alive)return;alive=false;running=false;
  const nb=dist>best;
  if(nb){best=dist;try{localStorage.setItem('hc_best',best)}catch(e){}}
  $('best').textContent='Best '+best;
  $('msg').textContent=why+' — you drove '+dist+' m'+(nb?' (new best! 🎉)':'')+' and got '+coins+' coins.';
  $('go').textContent='Play again';
  setTimeout(()=>{$('ov').style.display='flex'},700);
}
$('go').onclick=()=>{reset();running=true;$('ov').style.display='none'};

// controls
addEventListener('keydown',e=>{
  if(['ArrowRight','d','D'].includes(e.key))gasOn=true;
  if(['ArrowLeft','a','A'].includes(e.key))brakeOn=true;
  if(e.key==='Enter'&&!running)$('go').click();
  if(e.key.startsWith('Arrow'))e.preventDefault();
});
addEventListener('keyup',e=>{
  if(['ArrowRight','d','D'].includes(e.key))gasOn=false;
  if(['ArrowLeft','a','A'].includes(e.key))brakeOn=false;
});
function hold(el,set){
  const on=e=>{e.preventDefault();set(true);el.classList.add('on')},off=e=>{e.preventDefault();set(false);el.classList.remove('on')};
  el.addEventListener('pointerdown',on);['pointerup','pointercancel','pointerleave'].forEach(t=>el.addEventListener(t,off));
}
hold($('bGas'),v=>gasOn=v);hold($('bBrake'),v=>brakeOn=v);

// pickups: every 260px, every 6th is fuel
const PX=n=>500+n*260+(((n*7919)%100)-50);
function pickupAt(n){const px=PX(n);return{px,py:th(px)-48,fuel:n%6===5}}

function step(){
  const thr=gasOn?1:brakeOn?-1:0;
  let ax=0,ay=G,tq=0,gr=0;
  const c=Math.cos(a),s=Math.sin(a);
  for(const lx of[-30,30]){
    const rx=c*lx-s*16,ry=s*lx+c*16,wx=x+rx,wy=y+ry,pen=wy+R-th(wx);
    if(pen>0){
      gr++;
      const sl=(th(wx+1)-th(wx-1))/2,il=1/Math.hypot(1,sl);
      const tx=il,ty=sl*il,nx=sl*il,ny=-il;
      const vxw=vx-w*ry,vyw=vy+w*rx;
      const vn=vxw*nx+vyw*ny,vt=vxw*tx+vyw*ty;
      const fn=Math.max(0,K*Math.min(pen,18)-C*vn);
      const ft=(fuel>0?thr*DRIVE:0)-vt*.025;
      const fx=nx*fn+tx*ft,fy=ny*fn+ty*ft;
      ax+=fx;ay+=fy;tq+=rx*fy-ry*fx;
    }
  }
  if(!gr&&fuel>0){if(thr===1)w-=.003;if(thr===-1)w+=.003}
  vx+=ax;vy+=ay;w+=tq/I;w*=.992;vx*=.9995;
  x+=vx;y+=vy;a+=w;
  spin+=(vx*c+vy*s)/R;
  fuel-=thr===1&&fuel>0?.03:.012;
  if(fuel<0)fuel=0;
  dist=Math.max(dist,Math.floor((x-100)/20));
  // head crash
  const hx=x-Math.sin(a)*-26*-1+0,hy=y+Math.cos(a)*-26;
  const hx2=x+Math.sin(a)*26;
  if(hy+8>th(hx2))end('Ouch, crashed!');
  // pickups
  const n0=Math.floor((x-500)/260);
  for(let n=Math.max(0,n0-1);n<=n0+2;n++){
    if(got.has(n))continue;
    const p=pickupAt(n);
    if(Math.hypot(p.px-x,p.py-y)<38){got.add(n);if(p.fuel)fuel=Math.min(100,fuel+45);else coins++}
  }
  if(fuel<=0&&gr&&Math.abs(vx)<.25)end('Out of fuel!');
  if(y>1500)end('Fell off the world!');
}

function draw(){
  // camera
  camX=x-W/Z*.3;camY+=(y-H/Z*.55-camY)*.08;
  ctx.setTransform(dpr,0,0,dpr,0,0);
  const dark=matchMedia('(prefers-color-scheme: dark)').matches;
  const g=ctx.createLinearGradient(0,0,0,H);
  g.addColorStop(0,dark?'#0b1b2e':'#7cc7ff');g.addColorStop(1,dark?'#1c3a5a':'#e4f5ff');
  ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  // parallax hills
  ctx.fillStyle=dark?'#1a3a4a':'#9dd3b0';
  ctx.beginPath();ctx.moveTo(0,H);
  for(let i=0;i<=W;i+=10){const wx=i+camX*.25;ctx.lineTo(i,H*.62+Math.sin(wx/160)*40+Math.sin(wx/60)*10)}
  ctx.lineTo(W,H);ctx.fill();
  ctx.setTransform(dpr*Z,0,0,dpr*Z,-camX*Z*dpr,-camY*Z*dpr);
  const x0=camX-20,x1=camX+W/Z+20;
  // ground
  ctx.beginPath();ctx.moveTo(x0,camY+H/Z+50);
  for(let i=x0;i<=x1;i+=8)ctx.lineTo(i,th(i));
  ctx.lineTo(x1,camY+H/Z+50);ctx.closePath();
  ctx.fillStyle=dark?'#5a3d2b':'#8a5a36';ctx.fill();
  ctx.beginPath();for(let i=x0;i<=x1;i+=8){i===x0?ctx.moveTo(i,th(i)):ctx.lineTo(i,th(i))}
  ctx.strokeStyle='#3fb950';ctx.lineWidth=9;ctx.lineJoin='round';ctx.stroke();
  // pickups
  for(let n=Math.max(0,Math.floor((x0-500)/260));n<=Math.ceil((x1-500)/260);n++){
    if(got.has(n))continue;const p=pickupAt(n);
    if(p.fuel){
      ctx.fillStyle='#e8452c';ctx.fillRect(p.px-10,p.py-13,20,26);
      ctx.fillStyle='#fff';ctx.font='bold 14px sans-serif';ctx.textAlign='center';ctx.fillText('F',p.px,p.py+5);
    }else{
      ctx.beginPath();ctx.arc(p.px,p.py,10,0,7);ctx.fillStyle='#f5b72e';ctx.fill();
      ctx.strokeStyle='#b8860b';ctx.lineWidth=2;ctx.stroke();
    }
  }
  // car
  ctx.save();ctx.translate(x,y);ctx.rotate(a);
  ctx.fillStyle='#e8452c';ctx.beginPath();ctx.roundRect(-42,-12,84,24,8);ctx.fill();
  ctx.fillStyle='#b8321f';ctx.beginPath();ctx.roundRect(-14,-24,32,14,5);ctx.fill();
  drawFace();
  ctx.fillStyle='#fff';ctx.fillRect(36,-6,8,6);
  for(const lx of[-30,30]){
    ctx.save();ctx.translate(lx,16);ctx.rotate(spin);
    ctx.beginPath();ctx.arc(0,0,R,0,7);ctx.fillStyle='#222';ctx.fill();
    ctx.beginPath();ctx.arc(0,0,6,0,7);ctx.fillStyle='#bbb';ctx.fill();
    ctx.fillStyle='#555';ctx.fillRect(-1.5,-6,3,12);
    ctx.restore();
  }
  ctx.restore();
  // HUD
  $('dist').textContent=dist+' m';$('coins').textContent='🪙 '+coins;$('fuel').style.width=fuel+'%';
}

let faceImg=null;
function drawFace(){
  const cx=2,cy=-28,r=11;
  if(faceImg){
    ctx.save();ctx.beginPath();ctx.arc(cx,cy,r,0,7);ctx.clip();
    const m=Math.min(faceImg.width,faceImg.height),sx=(faceImg.width-m)/2,sy=(faceImg.height-m)/2;
    ctx.drawImage(faceImg,sx,sy,m,m,cx-r,cy-r,2*r,2*r);ctx.restore();
    ctx.beginPath();ctx.arc(cx,cy,r,0,7);ctx.strokeStyle='#222';ctx.lineWidth=1.5;ctx.stroke();return;
  }
  ctx.fillStyle='#222';ctx.beginPath();ctx.arc(cx-9,cy-3,3.5,0,7);ctx.arc(cx+9,cy-3,3.5,0,7);ctx.fill();
  ctx.fillStyle='#f1c27d';ctx.beginPath();ctx.arc(cx,cy,r,0,7);ctx.fill();
  ctx.fillStyle='#222';ctx.beginPath();ctx.arc(cx,cy-8,6,Math.PI*1.05,Math.PI*1.95);ctx.fill();
  ctx.strokeStyle='#222';ctx.lineWidth=1.3;
  ctx.beginPath();ctx.arc(cx-4.5,cy-2,3.8,0,7);ctx.stroke();
  ctx.beginPath();ctx.arc(cx+4.5,cy-2,3.8,0,7);ctx.stroke();
  ctx.beginPath();ctx.moveTo(cx-.7,cy-2);ctx.lineTo(cx+.7,cy-2);ctx.stroke();
  ctx.fillStyle='#222';ctx.beginPath();ctx.arc(cx-4.5,cy-2,1.1,0,7);ctx.arc(cx+4.5,cy-2,1.1,0,7);ctx.fill();
  ctx.beginPath();ctx.ellipse(cx,cy+4,5.5,2,0,0,7);ctx.fill();
  ctx.strokeStyle='#8a3b2a';ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(cx,cy+5.5,3,.2,Math.PI-.2);ctx.stroke();
}
$('face').onchange=e=>{
  const f=e.target.files[0];if(!f)return;
  const rd=new FileReader();
  rd.onload=()=>{const im=new Image();im.onload=()=>{faceImg=im};im.src=rd.result};
  rd.readAsDataURL(f);
};
reset();
let last=0,acc=0;
function loop(t){
  const dt=Math.min(50,t-last);last=t;acc+=dt;
  while(acc>=16.667){if(running&&alive)step();acc-=16.667}
  draw();requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
