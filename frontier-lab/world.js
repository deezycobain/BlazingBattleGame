function maps(){
 const make=(id,name)=>({id,name,w:26,h:24,tiles:Array.from({length:24},(_,y)=>Array.from({length:26},(_,x)=>x===0||y===0||x===25||y===23?"#":"g")),objects:[],exits:[]});
 const fill=(m,x,y,w,h,t)=>{for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)m.tiles[j][i]=t};
 const a=make("sanctuary","Sanctuary"),b=make("frontier","Frontier Route");
 fill(a,11,0,4,23,"p");fill(a,2,10,22,4,"p");
 for(const [x,y] of [[3,3],[17,3],[3,16],[18,16]]){fill(a,x,y,5,4,"b");a.objects.push({type:"house",x:x+2.5,y:y+3.9})}
 fill(b,11,1,4,23,"p");fill(b,5,8,16,3,"p");fill(b,19,2,6,5,"w");
 for(const [m,points] of [[a,[[2,2],[9,5],[22,8],[3,14],[9,19],[16,20],[23,21]]],[b,[[2,3],[5,4],[8,6],[3,11],[6,15],[9,19],[17,4],[18,12],[22,15],[19,19],[23,21],[3,20],[15,15],[7,12],[21,10]]]])for(const [x,y] of points){m.tiles[y][x]="#";m.objects.push({type:"tree",x:x+.5,y:y+.85})}
 a.objects.push({type:"npc",x:16.5,y:12.5});b.objects.push({type:"chest",x:7.5,y:9.5},{type:"enemy",x:17.5,y:9.5});
 for(const x of [12,13]){a.exits.push({x,y:0,to:"frontier",spawn:[x+.5,22.5]});b.exits.push({x,y:23,to:"sanctuary",spawn:[x+.5,1.5]})}
 return {sanctuary:a,frontier:b};
}
function free(m,x,y){if(!Number.isFinite(x)||!Number.isFinite(y))return false;return ["g","p"].includes(m.tiles[Math.floor(y)]?.[Math.floor(x)])}
// Circle versus solid tile rectangles; shared by saves, movement and pathfinding.
function canOccupy(m,x,y,r=.18){
 if(!free(m,x,y))return false;
 for(let j=Math.floor(y-r);j<=Math.floor(y+r);j++)for(let i=Math.floor(x-r);i<=Math.floor(x+r);i++){
  if(free(m,i+.5,j+.5))continue;
  const dx=x-Math.max(i,Math.min(i+1,x)),dy=y-Math.max(j,Math.min(j+1,y));
  if(dx*dx+dy*dy<r*r-1e-10)return false;
 }
 return true;
}
function depthOrder(objects,player){return [...objects,player].sort((a,b)=>a.y-b.y)}
function cameraAxis(player,extent,viewport){return Math.max(0,Math.min(Math.max(0,extent-viewport),player-viewport/2))}
function route(m,sx,sy,tx,ty){
 const origin=[sx,sy];
 sx=Math.floor(sx);sy=Math.floor(sy);tx=Math.floor(tx);ty=Math.floor(ty);
 if(!free(m,tx,ty)||!free(m,sx,sy))return [];
 const key=(x,y)=>y*m.w+x,start=key(sx,sy),goal=key(tx,ty),q=[[sx,sy]],prev=new Map([[start,-1]]);
 for(let i=0;i<q.length;i++){const [x,y]=q[i],k=key(x,y);if(k===goal){const p=[];for(let at=goal;at!==start;at=prev.get(at))p.push([at%m.w+.5,Math.floor(at/m.w)+.5]);p.reverse();
 // First center the current tile. Otherwise the first diagonal from an
 // off-center joystick position can cut a blocked corner and stall.
 if(p.length&&Math.hypot(origin[0]-sx-.5,origin[1]-sy-.5)>.005)p.unshift([sx+.5,sy+.5]);
 return p}
 for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy,n=key(nx,ny);if(free(m,nx,ny)&&!prev.has(n)){prev.set(n,k);q.push([nx,ny])}}}return [];
}
