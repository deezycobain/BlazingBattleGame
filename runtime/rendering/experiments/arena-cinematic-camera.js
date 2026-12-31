(()=>{
'use strict';
const profiles=Object.freeze({
 PRECISION:{focus:'midpoint',zoom:1.24,push:380,pull:520,padding:[57.5,122.5,57.5,57.5],pan:1,shake:[0,0],darken:.16},
 IMPACT:{focus:'target',zoom:1.025,push:0,pull:150,pan:.16,shake:[4,2],shakeMs:150,darken:0,ease:'linear'},
 POWER:{focus:'midpoint',zoom:1.93,push:420,pull:400,padding:[78,128,78,34],pan:1,shake:[2.6,.91],shakeMs:130,darken:.29,release:[.83,150]},
 DEVASTATION:{focus:'midpoint',zoom:1.13,push:440,pull:600,padding:[115,150,115,55],pan:.55,shake:[4,2],shakeMs:180,darken:.14},
 AMBUSH:{focus:'target',zoom:1.19,push:160,pull:300,padding:[55,90,55,35],pan:.92,shake:[2,1],shakeMs:130,darken:.10},
 SUSPENSE:{focus:'caster',zoom:1.22,push:650,pull:570,padding:[60,110,60,30],pan:.78,shake:[0,0],darken:.18}
});
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(n,b));
const smooth=n=>{const t=clamp(n);return t*t*(3-2*t)};
const mix=(a,b,t)=>a+(b-a)*t;
const valid=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
function neutral(view){
 return {zoom:1,x:view.left+view.width/2,y:(view.height+(view.top??0))/2,darken:0};
}
function within(shot,view){
 const top=view.top??0,halfW=view.width/(2*shot.zoom),halfH=(view.height-top)/(2*shot.zoom);
 return {...shot,x:clamp(shot.x,view.left+halfW,view.left+view.width-halfW),y:clamp(shot.y,top+halfH,view.height-halfH)};
}
function sample(name,{age,total,caster,targets=[],impactAge=Infinity,release=0,pan},view,reduced=false){
 const p=profiles[name];
 if(!p||reduced||age<0||age>=total||!(view?.width>0)||!(view.height>(view.top??0)))return null;
 const points=[caster,...targets].filter(valid);
 if(!points.length)return null;
 const [l,t,r,b]=p.padding??[0,0,0,0],xs=points.map(point=>point.x),ys=points.map(point=>point.y);
 const left=Math.min(...xs)-l,right=Math.max(...xs)+r,top=Math.min(...ys)-t,bottom=Math.max(...ys)+b;
 const maxZoom=Math.max(1,Math.min(p.zoom,view.width/Math.max(1,right-left),(view.height-(view.top??0))/Math.max(1,bottom-top)));
 const ease=p.ease==='linear'?clamp:smooth;
 const surge=p.release?mix(p.release[0],1,smooth((age-release)/p.release[1])):1;
 const weight=(p.push?ease(age/p.push):1)*ease((total-age)/p.pull)*surge;
 const base=neutral(view);
 const focus=p.focus==='caster'&&valid(caster)?caster:p.focus==='target'&&valid(targets[0])?targets[0]:
  {x:(left+right)/2,y:(top+bottom)/2+(name==='PRECISION'?0:name==='POWER'?4:0)};
 const shake=impactAge>=0&&impactAge<p.shakeMs?1-impactAge/p.shakeMs:0;
 return within({zoom:mix(1,maxZoom,weight),
  x:mix(base.x,focus.x,weight*(pan??p.pan))+(shake?Math.sin(impactAge*.095)*p.shake[0]*shake:0),
  y:mix(base.y,focus.y,weight*(pan??p.pan))+(shake?Math.sin(impactAge*.11)*p.shake[1]*shake:0),
  darken:p.darken*weight},view);
}
function impactSequence({age,toss,release,contact,travel,caster,projectile,target,impactAge,direction},view,reduced){
 const exitDuration=365;
 if(reduced||age<0||age>=contact+exitDuration)return null;
 const base=neutral(view);
 const anticipate=smooth((age-65)/(toss-65));
 const tossFollow=smooth((age-toss)/(release-toss));
 const flight=smooth((age-release)/Math.min(105,travel));
 const punch=smooth(Math.max(0,impactAge)/58);
 const exit=1-smooth((age-contact-86)/(exitDuration-86));
 const anticipation={x:mix(caster.x,projectile.x,.19*tossFollow),y:mix(caster.y,projectile.y,.19*tossFollow)};
 const lead={x:mix(projectile.x,target.x,.13),y:mix(projectile.y,target.y,.13)};
 const focus={
  x:mix(mix(anticipation.x,lead.x,flight),target.x,punch),
  y:mix(mix(anticipation.y,lead.y,flight),target.y,punch)
 };
 const stageHeight=view.height-(view.top??0);
 const flightLimit=Math.max(1,Math.min(view.width/(Math.abs(target.x-caster.x)+152),
  stageHeight/(Math.abs(target.y-caster.y)+164)));
 const flightZoom=Math.min(1.076,flightLimit);
 const amount=mix(mix(1.101,flightZoom,flight),1.207,punch)-1;
 const weight=anticipate*exit;
 // Trigger on actual collision. The first recoil beat gets a brief impulse
 // along the shot, then the camera settles without transverse oscillation.
 const shake=impactAge>=0&&impactAge<118?Math.sin(impactAge*.093)*Math.exp(-impactAge/45)*3.6:0;
 return within({zoom:1+amount*weight,x:mix(base.x,focus.x,weight)+direction.x*shake,
  y:mix(base.y,focus.y,weight)+direction.y*shake,darken:0},view);
}
function restore(shot,view,elapsed,duration=220){
 if(!shot||elapsed>=duration)return null;
 const weight=1-smooth(elapsed/duration),base=neutral(view);
 return within({zoom:mix(1,shot.zoom,weight),x:mix(base.x,shot.x,weight),
  y:mix(base.y,shot.y,weight),darken:(shot.darken||0)*weight},view);
}
window.BlazingArenaCinematic=Object.freeze({sample,impactSequence,restore,profiles});
})();
