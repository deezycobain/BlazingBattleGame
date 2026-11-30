(function boot(){
 const all=maps(),c=document.querySelector("canvas"),g=c.getContext("2d"),$=id=>document.getElementById(id),store="bb.frontier.lab.v1";
 let m=all.sanctuary,x=12.5,y=21.5,unit=0,time=480,opened=false,path=[],W=360,H=520,T=40,cx=0,cy=0,axis=[0,0],pointer=null,last=0,elapsed=0,phase=0,keys=new Set(),notice=0;
 const names=["Itachi","Sub-Zero","Senku"],colors=["#34333e","#286a89","#e6dfcc"],accents=["#c74b58","#9edfeb","#729953"];
 const say=s=>{$("status").textContent=s;notice=4};
 function save(){try{localStorage.setItem(store,JSON.stringify({map:m.id,x,y,unit,time,opened}))}catch{}}
 try{let s=JSON.parse(localStorage.getItem(store));if(s&&all[s.map]&&canOccupy(all[s.map],s.x,s.y)){m=all[s.map];x=s.x;y=s.y;unit=Number.isInteger(s.unit)&&s.unit>=0&&s.unit<names.length?s.unit:0;time=Number.isFinite(s.time)?((s.time%1440)+1440)%1440:480;opened=!!s.opened}}catch{}
 function size(){let r=c.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1);W=r.width;H=r.height;c.width=Math.round(W*d);c.height=Math.round(H*d);g.setTransform(d,0,0,d,0,0);T=Math.max(30,Math.min(52,W/9))}
 function rect(x,y,w,h,col){g.fillStyle=col;g.fillRect(x,y,w,h)}
 function oval(x,y,rx,ry,col){g.fillStyle=col;g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fill()}
 function poly(p,col){g.fillStyle=col;g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill()}
 function sprite(px,py,col,accent,active=false){const z=T/40,moving=active&&(path.length||Math.hypot(...axis)>.1||keys.size),leg=moving?Math.sin(phase*12)*3:0;oval(px,py,11*z,4*z,"#273b2c66");g.save();g.translate(px,py);g.scale(z,z);rect(-8+leg,-8,6,9,"#252a31");rect(2-leg,-8,6,9,"#252a31");poly([[-9,-27],[9,-27],[13,-7],[-13,-7]],col);rect(-10,-19,20,4,accent);oval(0,-34,10,10,"#e0b79a");oval(0,-40,11,7,active&&unit===2?"#9eae76":"#242832");g.restore()}
 function render(){
  cx=cameraAxis(x*T,m.w*T,W);cy=cameraAxis(y*T-H*.03,m.h*T,H);rect(0,0,W,H,"#78955d");
  for(let j=Math.max(0,Math.floor(cy/T));j<Math.min(m.h,Math.ceil((cy+H)/T));j++)for(let i=Math.max(0,Math.floor(cx/T));i<Math.min(m.w,Math.ceil((cx+W)/T));i++){let t=m.tiles[j][i],px=i*T-cx,py=j*T-cy,k=(i*23+j*17)%7;rect(px,py,T+1,T+1,t==="p"?"#d5be94":t==="w"?"#6eabb8":t==="b"?"#ae9c7a":t==="#"?"#698454":["#8aaa70","#8dac74","#87a66c"][k%3]);if(t==="g")rect(px+k*3,py+8+k*2,4,2,"#6d9459");if(t==="w")rect(px+7,py+12+Math.sin(phase*2+i)*3,13,1,"#c1e0df")}
  for(const e of m.exits){g.font="bold 18px system-ui";g.textAlign="center";g.fillStyle="#fff0be";g.fillText(e.y===0?"▲":"▼",(e.x+.5)*T-cx,(e.y+.6)*T-cy)}
  if(path.length){let [px,py]=path.at(-1);oval(px*T-cx,py*T-cy,5,5,"#fbe5b0")}
  const z=T/40;
  for(const p of depthOrder(m.objects,{type:"player",x,y})){let px=p.x*T-cx,py=p.y*T-cy;
   if(p.type==="player")sprite(px,py,colors[unit],accents[unit],true);
   else if(p.type==="tree"){oval(px+7*z,py,20*z,8*z,"#344a3455");rect(px-4*z,py-29*z,8*z,29*z,"#70533c");oval(px,py-34*z,24*z,29*z,"#335e45");oval(px-7*z,py-42*z,17*z,20*z,"#4e8052");oval(px+10*z,py-40*z,14*z,19*z,"#639159")}
   else if(p.type==="house"){let w=T*5,h=T*3.9;rect(px-w/2,py-h*.67,w,h*.67,"#d5c3a0");poly([[px-w*.58,py-h*.65],[px,py-h*1.2],[px+w*.58,py-h*.65]],"#98594b");rect(px-12*z,py-31*z,24*z,31*z,"#725445");rect(px-w*.32,py-49*z,20*z,20*z,"#9dc4c3")}
   else if(p.type==="chest"){rect(px-10*z,py-13*z,20*z,13*z,"#685033");rect(px-10*z,py-13*z,20*z,7*z,opened?"#574c3d":"#d3ab54");rect(px-2*z,py-9*z,4*z,5*z,"#f5df8b")}
   else{sprite(px,py,p.type==="npc"?"#a38a58":"#68506e","#e2c58c");g.fillStyle=p.type==="npc"?"#fff3b6":"#ff9c8c";g.font="bold 16px system-ui";g.textAlign="center";g.fillText("!",px,py-51*z)}
  }
  const light=Math.max(0,Math.sin((time-360)/720*Math.PI));g.globalAlpha=(1-light)*.49;rect(0,0,W,H,"#19294b");g.globalAlpha=1;
  $("zone").textContent=m.name;$("clock").textContent=String(Math.floor(time/60)).padStart(2,"0")+":"+String(Math.floor(time%60)).padStart(2,"0");
 }
 function can(px,py){return canOccupy(m,px,py)}
 function move(dx,dy){if(dx&&can(x+dx,y))x+=dx;if(dy&&can(x,y+dy))y+=dy}
 function frame(now){const dt=last?Math.min(.05,(now-last)/1000):0;last=now;if(!document.hidden){phase+=dt;time=(time+dt)%1440;let [dx,dy]=axis;if(keys.size){dx=Number(keys.has("ArrowRight")||keys.has("d"))-Number(keys.has("ArrowLeft")||keys.has("a"));dy=Number(keys.has("ArrowDown")||keys.has("s"))-Number(keys.has("ArrowUp")||keys.has("w"))}let mag=Math.hypot(dx,dy);if(mag>.1){path=[];move(dx/Math.max(1,mag)*dt*4,dy/Math.max(1,mag)*dt*4)}else if(path.length){let [px,py]=path[0],d=Math.hypot(px-x,py-y),s=dt*4,ox=x,oy=y;if(d<.005)path.shift();else{move((px-x)*Math.min(1,s/d),(py-y)*Math.min(1,s/d));if(Math.hypot(px-x,py-y)<.005)path.shift();else if(x===ox&&y===oy&&dt>0)path=[]}}
  const e=m.exits.find(e=>e.x===Math.floor(x)&&e.y===Math.floor(y));if(e){m=all[e.to];[x,y]=e.spawn;path=[];say("Entered "+m.name);save()}
  elapsed+=dt;if(elapsed>2){elapsed=0;save()}if(notice>0){notice-=dt;if(notice<=0)$("status").textContent="Tap the terrain or drag to move."}}
  render();requestAnimationFrame(frame)
 }
 const coords=e=>{let r=c.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]};
 c.onpointerdown=e=>{if(pointer)return;e.preventDefault();c.setPointerCapture(e.pointerId);let [a,b]=coords(e);path=[];pointer={id:e.pointerId,a,b,drag:false}};
 c.onpointermove=e=>{if(!pointer||pointer.id!==e.pointerId)return;let [a,b]=coords(e),dx=a-pointer.a,dy=b-pointer.b,d=Math.hypot(dx,dy);if(d>10)pointer.drag=true;if(!pointer.drag)return;path=[];$("stick").style.display="block";$("stick").style.left=pointer.a+"px";$("stick").style.top=pointer.b+"px";let k=Math.max(42,d);axis=d<8?[0,0]:[dx/k,dy/k];$("knob").style.transform="translate("+axis[0]*30+"px,"+axis[1]*30+"px)"};
 function release(e){if(!pointer||e.pointerId!==pointer.id)return;if(e.type==="pointerup"&&!pointer.drag){let [a,b]=coords(e);path=route(m,x,y,(a+cx)/T,(b+cy)/T);if(!path.length)say("No route or already on that tile.")}pointer=null;axis=[0,0];$("stick").style.display="none"}
 for(const e of ["pointerup","pointercancel","lostpointercapture"])c.addEventListener(e,release);
 addEventListener("keydown",e=>{const key=e.key.length===1?e.key.toLowerCase():e.key;if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","w","a","s","d"].includes(key)){e.preventDefault();keys.add(key)}});addEventListener("keyup",e=>keys.delete(e.key.length===1?e.key.toLowerCase():e.key));function clearInput(){const id=pointer?.id;keys.clear();axis=[0,0];pointer=null;path=[];$("stick").style.display="none";if(id!==undefined&&c.hasPointerCapture(id))c.releasePointerCapture(id)}
 addEventListener("blur",clearInput);
 function select(i){unit=i;document.querySelectorAll("[data-unit]").forEach((el,j)=>el.setAttribute("aria-pressed",String(i===j)));save()}
 document.querySelectorAll("[data-unit]").forEach((b,i)=>b.onclick=()=>{select(i);say(names[i]+" selected")});
 $("interact").onclick=()=>{let p=m.objects.find(p=>["npc","chest","enemy"].includes(p.type)&&Math.hypot(x-p.x,y-p.y)<1.7);if(!p)return say("Move closer to an NPC, chest or enemy.");if(p.type==="npc")say("Guide: Follow the northern path beyond Sanctuary.");if(p.type==="chest"){opened=true;save();say("Demo chest discovered. No live currency awarded.")}if(p.type==="enemy")say("Encounter anchor reached. Combat bridge not implemented.")};
 $("advance").onclick=()=>{time=(time+360)%1440;save()};$("reset").onclick=()=>{clearInput();m=all.sanctuary;x=12.5;y=21.5;time=480;opened=false;select(0);say("Lab reset")};
 new ResizeObserver(size).observe(c);addEventListener("resize",size);document.addEventListener("visibilitychange",()=>{last=0;if(document.hidden){clearInput();save()}});addEventListener("pagehide",save);size();select(unit);requestAnimationFrame(frame)
})();