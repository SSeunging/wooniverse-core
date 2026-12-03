// A small orthographic mesh renderer. World coordinates are (east, up, south).
function createIsland(canvas, fx, pins, openSite) {
const TAU=Math.PI*2, C=Math.cos,S=Math.sin
let seed=1793
const rand=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
const add=(a,b)=>a.map((v,i)=>v+b[i]), sub=(a,b)=>a.map((v,i)=>v-b[i]), mul=(a,n)=>a.map(v=>v*n)
const cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d], unit=a=>mul(a,1/(Math.hypot(...a)||1))
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const Y=[0,1,0], around=(r,a,h=0)=>[r*C(a),h,r*S(a)]
const faces=[],lamps=[]
const white=0xf4f2ed, ice=0xb2c4db, metal=0x667798, ink=0x293654, glass=0x1d4869, aqua=0x6fffff, gold=0xffd56a, orange=0xfc6139
const sun=unit([-.72,1,.44]), fill=unit([.55,.4,-.87])
let id=-1, origin=[0,0,0]
function tri(a,b,c,t,center,lit=false) {
 let n=unit(cross(sub(b,a),sub(c,a)))
 if(dot(n,sub(a,center))<0)n=mul(n,-1)
 let rgb=[t>>16&255,t>>8&255,t&255]
 let color=lit?rgb:rgb.map((v,i)=>Math.min(255,v*([.67,.52,.57][i]+[.56,.55,.43][i]*Math.max(0,dot(n,sun))+[.30,.43,.62][i]*Math.max(0,dot(n,fill)))+Math.max(0,-n[1])*[63,13,0][i]))
 faces.push({v:[a,b,c].map(p=>add(p,origin)),color,id,lit,n})
}
function quad(a,b,c,d,...args){tri(a,b,c,...args);tri(c,d,a,...args)}
function rod(p,q,r,t,k=8,rr=r,em=false) {
 let a=unit(sub(q,p)),u=unit(cross(a,Math.abs(a[1])>.95?[0,0,1]:Y)), v=cross(a,u),m=mul(add(p,q),.5)
 let b=add(p,mul(u,r)),d=add(q,mul(u,rr))
 for(let i=1;i<=k;i++){
  const th=TAU*i/k, z=add(mul(u,C(th)),mul(v,S(th))), e=add(p,mul(z,r)),f=add(q,mul(z,rr))
  if(r){tri(p,e,b,t,m,em);tri(b,e,f,t,m,em)}
  if(rr){tri(q,d,f,t,m,em);tri(f,d,b,t,m,em)}
  b=e;d=f
 }
}
const cy=(h,h2,r,t,rr=r,k=16,x=0,z=0,em=false)=>rod([x,h,z],[x,h2,z],r,t,k,rr,em)
function box(x,y,z,w,h,d,t,ang=0,em=false){
 const m=[x,y,z], vs=[]
 for(let i=0;i<8;i++)vs.push(add(m,add(around(w*((i&1)-.5),ang,h*((i>>1&1)-.5)),around(d*((i>>2)-.5),ang+TAU/4))))
 for(const row of [[0,1,3,2],[4,5,7,6],[0,1,5,4],[2,3,7,6],[0,2,6,4],[1,3,7,5]])quad(...row.map(i=>vs[i]),t,m,em)
}
function ball(p,r,t,em=false){
 const point=(i,j)=>add(p,around(r*S(j*TAU/12),i*TAU/12,r*C(j*TAU/12)))
 for(let j=0;j<6;j++)for(let i=0;i<12;i++)quad(point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1),t,p,em)
}
function glow(p,t,r){lamps.push({p:add(p,origin),r,t})}
function lamp(p,t=gold,r=.045){ball(p,r,t,true);glow(p,t,r*5)}
const spots=[[-2.60,-1.75,2.77],[2.60,-1.75,2.89],[-2.45,2,2.02],[2.45,2,2.02]]
const colors=[0xffbd57,0x58e6d5,0xbc9aff,0x83c4ff]
const pick=a=>a[Math.floor(rand()*a.length)]
function buildings(i){
 const copper=0xc37842,brass=0xf5ba61,bronze=0x874727,ivory=0xffeed4
 const slate=0x413c51,dark=0x231f32,iron=0x6c6676
 const gem=colors[i], hot=[0xffeeac,0xb9fff0,0xe4cfff,0xbeefff][i]
 const coat=[0xbe5b26,0x126767,0x614293,0x275186][i]
 // Profile entries give axial position, radius, material, emission. Adjacent
 // sections share rings, so decorative bands never have coplanar surfaces.
 function lathe(O,N,rows,k=16){
  let u=unit(cross(N,Math.abs(N[1])>.95?[0,0,1]:Y)),v=cross(N,u)
  const axis=h=>add(O,mul(N,h))
  let prev
  for(let l=0;l<rows.length;l++){
   const [h,r,t,lit]=rows[l],ring=Array.from({length:k},(_,a)=>{
    const angle=(a+.5)*TAU/k
    return add(axis(h),add(mul(u,r*C(angle)),mul(v,r*S(angle))))
   })
   if(prev){
    let [a,b]=rows[l-1],ctr=axis(h===a?h+(r>b?.1:-.1):(a+h)/2)
    for(let j=0;j<k;j++){
     const n=(j+1)%k
     if(b)tri(prev[j],prev[n],ring[n],t,ctr,lit)
     if(r)tri(ring[n],ring[j],prev[j],t,ctr,lit)
    }
   }
   prev=ring
  }
 }
 const drum=(rows,k=16,x=0,z=0)=>lathe([x,0,z],Y,rows,k)
 const pipe=(a,b,r,t=copper)=>rod(a,b,r,t,6)
 const ray=(a,b,r,t)=>rod(a,b,r,t,5,r,true)
 // The pressure hull, belt of lit windows, and sealed portal turn with each lab.
 const k=[12,12,8,16][i]
 drum([[0,1],[.075,1.04,slate],[.105,1.04,copper],[.176,.95,ivory],
  [.382,.95,dark],[.412,1.025,iron],[.475,1.025,coat],[.515,1.025,gem,true],
  [.57,1,ivory],[.624,.89,copper],[.624,.84,brass],[.624,0,slate]],k)
 const ap=.95*C(TAU/(2*k))
 for(let j=0;j<k;j++){
  const a=TAU*j/k,b=a+TAU/(2*k)
  box(...around(ap+.008,a,.28),.025,.109,3.47/k,j%4?gem:hot,a,true)
  box(...around(.96,b,.29),.076,.24,.074,bronze,b)
 }
 box(0,.192,.946,.384,.384,.21,copper)
 box(0,.164,1.047,.278,.324,.049,dark)
 box(0,.145,1.079,.021,.274,.014,iron)
 box(0,.344,1.057,.244,.038,.026,hot,0,true)
 box(0,.035,1.04,.426,.07,.17,iron)
 if(i===0){
  // A toothed flywheel on twin struts, with a brass pendulum on its axle.
  for(let s of [-1,1]){
   const x=.53*s
   drum([[.624,.205],[.756,.17,coat],[.80,.16,brass],[.85,.133,bronze],
     [1.19,.112,ivory],[1.25,.14,copper],[1.29,.14,gem,true],
     [1.69,.11,slate],[1.75,0,copper]],8,x,-.13)
   pipe([x,.74,-.17],[0,1.77,-.20],.056)
   pipe([x,.64,-.5],[x,1.52,-.16],.039,brass)
  }
  const h=1.793,ctr=[0,h,0],P=(r,a,z)=>[r*S(a),h+r*C(a),z]
  const teeth=12
  for(let j=0;j<teeth;j++){
   let a=TAU*j/teeth,d=TAU/teeth
   const ring=[[-.5,.656],[-.27,.656],[-.21,.79],[.21,.79],[.27,.656],[.5,.656]]
   for(let b=1;b<ring.length;b++){
    const [u,r]=ring[b-1],[v,q]=ring[b],x=a+u*d,y=a+v*d
    for(let s of [-1,1]){
     const z=.132*s
     quad(P(r,x,z),P(q,y,z),P(.616,y,z),P(.616,x,z),brass,ctr)
     quad(P(.616,x,z),P(.616,y,z),P(.577,y,z),P(.577,x,z),hot,ctr,true)
     quad(P(.577,x,z),P(.577,y,z),P(.485,y,z),P(.485,x,z),copper,ctr)
    }
    quad(P(r,x,-.132),P(q,y,-.132),P(q,y,.132),P(r,x,.132),b===3?brass:copper,ctr)
    quad(P(.485,x,-.132),P(.485,y,-.132),P(.485,y,.132),P(.485,x,.132),bronze,P(.6,(x+y)/2,0))
   }
   if(j%2===0){
    pipe(P(.12,a,0),P(.52,a,0),.045,brass)
    glow(P(.6,a,.146),gem,.195)
   }
  }
  lathe(ctr,[0,0,1],[[-.288,0],[-.28,.12,gem,true],[-.22,.203,brass],
   [.16,.203,slate],[.195,.183,brass],[.242,.122,copper],[.28,.122,dark],[.29,0,hot,true]])
  const bob=[.324,.942,.35]
  pipe([0,h,.26],bob,.051,ivory)
  lathe(bob,[0,0,1],[[-.12,0],[-.09,.157,bronze],[0,.215,brass],
    [.083,.191,copper],[.091,.13,brass],[.099,.078,hot,true],[.104,0,brass]])
  glow([.324,.942,.467],gem,.28)
 }
 if(i===1){
  // Stacked copper windings, toroidal terminals and a branched discharge.
  for(let s of [-1,1]){
   const x=s*.526,z=-s*.116
   let winding=[[.624,.368],[.714,.396,copper],[.83,.374,coat],[.9,.338,ivory],
    [.961,.276,slate],[1.025,.276,hot,true],[1.062,.252,dark]]
   for(let j=0;j<5;j++){
    let h=1.065+.143*j
    winding.push([h,.272,copper],[h+.059,.29,brass],[h+.087,.25,bronze],
     [h+.098,.217,slate],[h+.134,.217,gem,true])
   }
   winding.push([1.83,.195,ivory],[1.896,.195,dark],[1.97,.375,coat],
    [2.035,.426,brass],[2.1,.426,gem,true],[2.17,.39,copper],
    [2.224,.279,ivory],[2.228,.118,dark],[2.32,.081,brass],[2.35,0,hot,true])
   drum(winding,14,x,z)
   glow([x,2.343,z],gem,.43)
   glow([x,2.065,z+.412],gem,.245)
  }
  function bolt(points,r){
   points.slice(1).forEach((p,j)=>{
    ray(points[j],p,r,0xdfffff)
    glow(mul(add(p,points[j]),.5),0x40f9fe,r*8)
   })
  }
  bolt([[-.526,2.35,.116],[-.34,2.62,.01],[-.26,2.52,-.02],[.076,2.677,0],
    [-.074,2.355,0],[.272,2.584,-.06],[.324,2.46,-.1],[.526,2.35,-.116]],.028)
  bolt([[-.34,2.62,.01],[-.24,2.35,.15],[-.14,2.42,.12],[-.074,2.355,0]],.012)
  box(0,.751,.535,.37,.252,.22,ivory)
  box(0,.75,.649,.29,.17,.025,dark)
  for(let j=-1;j<=1;j++)box(j*.087,.753,.672,.048,.085,.025,gem,0,true)
 }
 if(i===2){
  // Faceted violet prism on a polished turntable. Rainbow fans out to
  // the viewer's right, with shorter wavelengths deflecting further.
  drum([[.624,.58],[.704,.63,coat],[.75,.63,ivory],
    [.786,.56,copper],[.804,.55,gem,true],[.804,0,slate]],16,-.14)
  const corners=z=>[[-.62,.815,z],[.39,.815,z],[-.115,1.784,z]]
  const front=corners(.22),back=corners(-.24),ctr=[-.115,1.104,0]
  for(let side of [front,back]){
   const facet=[-.12,1.176,side[0][2]*1.09]
   for(let j=0;j<3;j++){
    let a=side[j],b=side[(j+1)%3]
    tri(a,b,facet,[0x553fb9,0x9663ee,0xd7c4ff][j],ctr)
    ray(a,b,.018,hot)
   }
  }
  for(let j=0;j<3;j++){
   let v=(j+1)%3
   quad(front[j],front[v],back[v],back[j],0x885ed5,ctr)
   ray(front[j],back[j],.014,hot)
  }
  glow([-.115,1.777,.21],gem,.27)
  pipe([-.846,.55,.085],[-.933,1.062,.085],.062,brass)
  lathe([-.93,1.073,.085],unit([1,.345,0]),
   [[-.139,0],[-.119,.112,bronze],[-.064,.112,slate],[.055,.11,ivory],
    [.105,.128,brass],[.142,.109,dark],[.143,.078,gem],[.147,0,0xffffff,true]],10)
  ray([-.816,1.11,.085],[-.39,1.256,.085],.03,0xffffff)
  glow([-.775,1.126,.085],hot,.17)
  const shades=[0xff5b52,0xff9846,0xffe75e,0x5bff92,0x66e3ff,0x7c9bff,0xdc7dff]
  shades.forEach((t,j)=>{
   const end=[1.046,1.118-j*.065,.073+j*.022]
   rod([.143,1.268-.015*j,.074],end,.014,t,6,.037,true)
   glow(end,t,.153)
  })
 }
 if(i===3){
  // An illuminated atom sculpture hangs inside a circular reactor crown.
  drum([[.624,.764],[.681,.79,coat],[.704,.75,ivory],[.704,.63,copper],
   [.72,.596,gem,true],[.72,.486,coat],[.74,.432,iron],[.74,.374,hot,true],
   [.742,.337,dark],[.743,0,glass]])
  for(let j=0;j<8;j++){
   const a=TAU*(j+.5)/8
   box(...around(.718,a,.702),.18,.13,.058,brass,a)
   box(...around(.718,a,.775),.125,.02,.035,hot,a,true)
  }
  // Three differently tilted orbital loops, each carrying one bright electron.
  const center=[0,1.293,0],front=[0,.397,.918],up=[0,.918,-.397]
  function orbit(j){
   const a=j*TAU/3
   const u=add([C(a),0,0],mul(up,S(a)))
   const v=add([-S(a),0,0],mul(up,C(a)))
   const track=t=>add(center,add(mul(u,.622*C(t)),
                add(mul(v,.22*S(t)),mul(front,.38*S(t)))))
   const tint=[0x9beeff,0x8de0ff,0xade3ff][j]
   let prev=track(0)
   for(let n=1;n<=32;n++){
    let p=track(TAU*n/32)
    ray(prev,p,.021,tint)
    prev=p
   }
   let p=track([.46,.475,.61][j])
   ball(p,.065,0xf2ffff,true);glow(p,0x64eaff,.246)
  }
  for(let j=0;j<3;j++)orbit(j)
  for(let j=0;j<3;j++){
   let p=add(center,[.074*C(TAU*j/3),.074*S(TAU*j/3),j*.024])
   ball(p,.095,j===2?0xff964a:0xffdb81)
  }
  glow(add(center,[0,.034,.10]),0xffac4b,.4)
 }
}

{
const brass=0xe9a251, copper=0xa35537, iron=0x493d4d, coal=0x251f37
const honey=[0xffc83e,0xffef97,0xff8a18,0xffac29,0xff6531,0xffb826,0xffffbd]
const arctic=[0x87fff3,0x4dcfef,0x237ebc,0x22afd2,0x6057ad,0x36afd1,0xb0fffe]
const lilac=[0xf3bafe,0xc377fa,0x74409c,0x9565d6,0x6254be,0x964ea7,0x92afff]
const basalt=[0x594259,0x44364f,0x775358,0x483749,0x694354,0x593747]
const plates=[0x764955,0x614658,0x675467,0x5a4350,0x745263,0x514658]
const underside=[0x56314c,0x61394d,0x794050,0x3c2940,0x914d47]
const flat=([x,y,z])=>[x,y,z*.83]
const ctr=[0,-.5,0]
const lerp=(a,b,v)=>add(a,mul(sub(b,a),v))
// Layered basalt with a level plateau. Keep the four flow outlets unobstructed.
const N=40
const rings=[[0,0,0],[1.7,0,.54],[3.8,0,.62],[5.35,0,.57],[5.31,-.36,.65],
 [4.82,-1.12,.83],[4,-1.7,.96],[2.43,-2.37,.74],[1.13,-2.98,.85],[0,-3.54,0]]
 .map(([r,y,j],l)=>Array.from({length:N},(_,i)=>{
   let k=(i%10===0||i%10===1||i%10===9)?0:1
   return flat(around(r+k*j*(rand()-.5),(i+k*(rand()-.5)*.66)*TAU/N,y+(y<0?j*.6*(rand()-.5):0)))
 }))
for(let l=1;l<rings.length;l++)for(let i=0;i<N;i++){
 let j=(i+1)%N,a=rings[l-1],b=rings[l],pal=l<4?plates:l<6?basalt:underside
 if(l>1)tri(a[i],a[j],b[i],pick(pal),ctr)
 if(l<rings.length-1)tri(b[i],a[j],b[j],pick(pal),ctr)
}
// Prism-shaped minerals with asymmetric tips and independently lit facets.
function gem(p,r,h,dx,dz,pal,bright=false){
 const n=5,angle=rand()*.6,q=add(p,[dx,h,dz]),mid=lerp(p,q,.7)
 const waist=Array.from({length:n},(_,i)=>add(mid,around(r,i*TAU/n+angle)))
 for(let i=0;i<n;i++){
  const a=waist[i],b=waist[(i+1)%n],u=add(p,mul(sub(a,mid),.72)),v=add(p,mul(sub(b,mid),.72))
  quad(a,b,v,u,pal[(i+1)%pal.length],mid,bright)
  tri(a,b,q,pal[(i+6)%pal.length],mid,bright)
 }
}
for(let i=0;i<32;i++){
 const a=TAU*(i+.5)/32
 if(Math.abs(S(2*a))<.26)continue
 const r=4.96+rand()*.23,p=flat(around(r,a,-.35-rand()*.18))
 gem(p,.34+rand()*.33,-.72-rand()*.95,-.38*C(a),-.38*S(a),basalt)
 if(i%3===2){
  const q=flat(around(4.95,a+.074,-1.03))
  gem(q,.13,-.55-rand()*.4,.02,-.01,i%2?arctic:lilac,true)
  glow(add(q,[0,-.45,0]),i%2?aqua:0xb586ff,.45)
 }
}
for(let i=0;i<21;i++){
 const a=rand()*TAU,r=2.26+rand()*1.8,p=flat(around(r,a,-1.4))
 gem(p,.44+rand()*.56,-.76-rand()*.97,-.28*C(a),-.28*S(a),underside)
}
// Molten channels share vertices from the basin to the rolls at the cliff lips.
const heat=[0xf8320e,0xff6d12,0xffb537,0xff801a,0xff4416]
for(let b=0;b<4;b++){
 const a=TAU*b/4,v=around(1,a),u=around(1,a+TAU/4)
 const pt=(r,x,y)=>flat(add(add(mul(v,r),mul(u,x)),[0,y,0]))
 let prev
 for(let k=0;k<=17;k++){
  const d=k>13?k-13:0,t=k/13
  const r=d?[5.36,5.48,5.58,5.64,5.65][d]:.49+4.87*t
  const y=d?[0,-.14,-.48,-1.18,-1.57][d]:.029
  const x=d?.03*d:(.33*S(7.9*t+b*2)+.14*S(10.9*t+b))*S(Math.PI*t)+.1*S(TAU*t*3)
  const w=(d?.41-d*.027:.29+rand()*.25)*(b%2?1:.90)
  const split=[-1,-.83,-.32+rand()*.22,.16+rand()*.22,.82,1]
  const row=split.map(f=>pt(r+(d?.12*(1-f*f):0),x+w*f,y+(d===4?rand()*.32:0)))
  if(prev)for(let j=0;j<5;j++)quad(prev[j],prev[j+1],row[j+1],row[j],heat[j],ctr,2)
  if(d===4){
   for(let j=0;j<5;j++){
    const low=add(lerp(row[j],row[j+1],.45),[0,-.19-rand()*.51,0])
    tri(row[j],row[j+1],low,heat[j],ctr,2)
    if(j%2===0)gem(add(low,[0,-.07,0]),.035,-.09,0,0,honey,true)
   }
  }
  if(!d&&k>2&&k%2===0)for(let side of [-1,1]){
   const rock=pt(r,x+side*w,0)
   if(rand()<.8)cy(0,.06+rand()*.07,.14,pick(basalt),.10,5,rock[0],rock[2])
  }
  if(k%3===2||k===16)glow(pt(r+.012,x,y+.055),0xff4d09,.81)
  prev=row
 }
 // Fractures branching out of the main flow below the landing platforms.
 for(let s of [-1,1]){
  let last=pt(3.62,0,.018)
  for(let k=1;k<=6;k++){
   const q=pt(3.62+.12*k+(rand()-.5)*.48,k*.39*s,.018)
   const edge=mul(v,.16-.02*k)
   quad(last,q,add(q,edge),add(last,edge),k%2?0xff5e12:0xff8022,ctr,2)
   last=q
  }
 }
}
// Copper-trimmed access paths, inset lamps and work pads.
spots.forEach(([x,z],i)=>{
 const a=Math.atan2(z,x),r=Math.hypot(x,z)
 box(x*.49,.046,z*.49,r-.45,.065,.55,coal,a)
 for(let h=.97;h<r-1;h+=.24){
  box(h*C(a),.081,h*S(a),.225,.019,.39,0x976354,a)
  for(let s of [-1,1])
   box(h*C(a)-s*.224*S(a),.082,h*S(a)+s*.224*C(a),.16,.02,.036,colors[i],a,true)
 }
 origin=[x,0,z];id=i
 cy(0,.079,1.43,coal,1.36)
 cy(.079,.113,1.35,colors[i],1.35,16,0,0,true)
 cy(.113,.145,1.37,brass,1.32)
 cy(.145,.17,1.3,iron,1.28)
 origin[1]=.17;buildings(i);origin=[0,0,0];id=-1
})
// Molten well and containment collar. A levitating faceted ember is the marker.
cy(.03,.24,1.01,coal,.92)
cy(.18,.23,.97,copper,.99)
cy(.23,.27,.998,0xffa948,.997,16,0,0,true)
cy(.27,.35,1.04,iron,.9)
cy(.352,.39,.78,brass)
cy(.39,.4,.69,0xff620e,.69,20,0,0,2)
cy(.4,.405,.45,0xffb017,.45,20,0,0,2)
cy(.405,.42,.26,0xfff090,.24,16,0,0,true)
glow([0,.45,0],0xff9626,1)
for(let j=0;j<8;j++){
 const a=j*TAU/8+TAU/16,[x,,z]=around(.84,a)
 box(x,.37,z,.24,.27,.14,coal,a)
 box(x,.48,z,.18,.085,.148,copper,a)
 box(x,.53,z,.145,.02,.083,0xffed9a,a,true)
}
const gemTop=[0,2.06,0],gemLow=[0,.67,0],heart=[0,1.40,0]
for(let j=0;j<7;j++){
 const a=around(.459,TAU*j/7,1.50),b=around(.459,TAU*(j+1)/7,1.50)
 const m=around(.405,TAU*(j+.5)/7,1.3)
 tri(gemTop,a,b,honey[(j+6)%7],heart,true)
 tri(a,m,b,honey[(j+3)%7],heart,true)
 tri(gemLow,a,m,honey[j],heart,true)
 tri(gemLow,m,b,honey[(j+2)%7],heart,true)
}
glow(heart,0xff8220,1.3)
glow(gemTop,0xffe297,.48)
for(let j=0;j<17;j++){
 const p=around(.51+rand()*.29,rand()*TAU,.59+rand()*1.35)
 gem(p,.011+rand()*.027,.05+rand()*.052,0,0,honey,true)
}
// Geode clusters and columnar basalt frame the station silhouettes.
for(const [x,z,h,pal] of [
 [-4.42,-1.53,1.24,arctic],[4.46,-1.48,1.43,lilac],
 [-1.18,-3.66,1.35,lilac],[1.27,-3.61,1.05,arctic],
 [-4.16,1.57,.78,lilac],[4.22,1.54,.82,arctic],
 [-1.7,3.69,.53,arctic],[1.75,3.74,.43,lilac]
]){
 cy(0,.14,.49,coal,.39,7,x,z)
 gem([x,0,z],h*.185,h,.09,0,pal,true)
 for(let i=0;i<4;i++){
  let a=i*TAU/4+.38, d=.24
  gem([x+d*C(a),.02,z+d*S(a)],h*.117,h*(.37+.38*rand()),d*C(a),d*S(a),pal,i%2===0)
 }
 glow([x,h*.43,z],pal[1],h*.86)
}
for(let j=0;j<90;j++){
 const a=rand()*TAU,r=4.42+rand()*.72
 const [x,,z]=flat(around(r,a))
 if(Math.abs(S(2*a))<.25||spots.some(([u,v])=>Math.hypot(x-u,z-v)<1.48))continue
 const k=.1+rand()*.21,h=.1+rand()*(z<-.5?.68:.23)
 cy(-.06,h,k,pick(basalt),k*.77,5,x,z)
 if(j%4===1)gem([x,h,z],.048,.12,.03,.01,honey,true)
}
// A steel bridge across the front channel.
origin=[0,0,3.21]
box(0,.096,0,2.55,.129,.75,iron)
for(let j=-6;j<=6;j++)box(.19*j,.17,0,.18,.024,.71,j%2?0x8c6453:0xa88268)
for(let s of [-1,1]){
 box(0,.21,s*.35,2.55,.065,.046,copper)
 for(let j of [-1,1]){
  let x=j*1.05,z=s*.35
  cy(.18,.40,.06,iron,.045,6,x,z)
  cy(.40,.49,.052,gold,.05,6,x,z,true)
  glow([x,.45,z],gold,.20)
 }
}
box(0,.37,-.35,2.1,.045,.053,brass)
// A miniature miner with an amber hard hat, headlamp and a cart of ore.
origin=[-.36,.18,3.21]
box(0,.24,-.10,.28,.25,.14,copper)
for(let s of [-1,1]){
 cy(.04,.21,.061,0x365982,.062,6,s*.073)
 box(s*.076,.042,.021,.104,.08,.16,coal)
 const end=[s*.258,s<0?.47:.25,.024]
 rod([s*.13,.29,0],end,.047,0xf39846,6)
 cy(end[1]-.04,end[1]+.04,.058,white,.048,6,end[0],end[2])
}
cy(.14,.35,.14,0xfe7833,.125,8)
cy(.2,.227,.148,0xffed99,.148,8,0,0,true)
ball([0,.453,.01],.165,ink)
for(let x of [-.055,.055])box(x,.436,.157,.028,.042,.03,0xb2fff8,0,true)
cy(.52,.564,.216,0xfd9d1e,.208,12)
cy(.56,.67,.165,0xffcb36,.1,10)
rod([0,.58,.128],[0,.58,.218],.064,coal)
rod([0,.58,.216],[0,.58,.225],.047,0xfffaaf,8,.047,true)
glow([0,.58,.24],gold,.26)
origin=[.49,.182,3.21]
for(let x of [-.165,.165])rod([x,.066,-.19],[x,.066,.19],.069,coal)
box(0,.225,0,.56,.226,.365,iron)
box(0,.32,0,.60,.045,.402,brass)
for(let x of [-.135,0,.16])gem([x,.335,0],.086,.19+rand()*.11,x*.45,0,arctic,true)
glow([0,.45,0],aqua,.27)
origin=[0,0,0]
}

// Static shadow map and Z buffer rasterization work without WebGL.
const side=680,lightX=unit(cross(Y,sun)),lightY=cross(sun,lightX)
const shadow=new Float32Array(side*side).fill(-99)
function raster(v,w,h,fn){
 const [[x,y,z],[b,c,d],[e,f,g]]=v, X=b-x,D=c-y,E=e-x,F=f-y
 let den=X*F-D*E;if(Math.abs(den)<.0001)return
 let minX=Math.max(0,Math.ceil(Math.min(x,b,e))),maxX=Math.min(w-1,Math.floor(Math.max(x,b,e)))
 let minY=Math.max(0,Math.ceil(Math.min(y,c,f))),maxY=Math.min(h-1,Math.floor(Math.max(y,c,f)))
 let dx=F/den,dy=-D/den
 for(let j=minY;j<=maxY;j++){
  let q=((minX-x)*F-(j-y)*E)/den,t=((j-y)*X-(minX-x)*D)/den
  for(let i=minX;i<=maxX;i++,q+=dx,t+=dy)
   if(q>=-1e-6&&t>=-1e-6&&q+t<=1.000001)fn(j*w+i,z+(d-z)*q+(g-z)*t,q,t)
 }
}
const packed=([r,g,b])=>(255<<24)|(b<<16)|(g<<8)|r
for(const face of faces){
 face.s=face.v.map(p=>[340+dot(lightX,p)*49,340+dot(lightY,p)*49,dot(sun,p)])
 raster(face.s,side,side,(i,z)=>{if(z>shadow[i])shadow[i]=z})
 face.c=packed(face.color)
 face.dim=packed(face.color.map((v,j)=>v*[.56,.63,.78][j]))
 face.bias=Math.max(.036,.024/Math.max(.18,Math.abs(dot(face.n,sun))))
}

let theta=0,tilt=.47,scale,cx,cy0,w,h,W,H,bx,by,bz,ratio,ids,grab,pending=false,tween
let gpu=null,ctx,img,buf,depth,dirty=true
const sky=document.getElementById('panorama'),map=document.getElementById('map')
const spin=document.getElementById('spin'),motion=matchMedia('(prefers-reduced-motion: reduce)')
const portrait=matchMedia('(max-aspect-ratio:1/1)')
let period=1,skyHeight=1,auto=false,lastTurn=null,spinTimer
function sizeSky(){
 const mh=map.clientHeight
 skyHeight=Math.ceil(mh*1.09)
 // Alternating mirrored cave walls form a continuous circular panorama.
 period=2*Math.ceil(Math.max(w+4,skyHeight*(portrait.matches?.44:1.80)))
 sky.style.setProperty('--wall',period/2+'px')
 sky.style.setProperty('--sky-height',skyHeight+'px')
}
function moveSky(){
 const turns=theta/TAU
 const x=(turns-Math.round(turns))*period
 const y=(.47-tilt)*skyHeight*.20
 sky.style.transform='translate3d(calc(-50% + '+x+'px),calc(-50% + '+y+'px),0)'
}
function restartSpin(delay=0){
 clearTimeout(spinTimer)
 lastTurn=null
 if(auto&&!map.inert&&!map.hidden&&!document.hidden){
  spinTimer=setTimeout(()=>{lastTurn=performance.now();request()},delay)
 }
 request()
}
function setSpin(value,delay){
 auto=value
 spin.setAttribute('aria-pressed',String(auto))
 spin.title=auto?'자동 회전 멈추기':'자동 회전 시작'
 restartSpin(delay)
}
spin.onclick=()=>{tween=null;setSpin(!auto)}
motion.addEventListener('change',e=>{if(e.matches)setSpin(false);request()})
portrait.addEventListener('change',()=>{dirty=true;request()})
document.addEventListener('visibilitychange',()=>restartSpin())
document.addEventListener('close',()=>restartSpin(800),true)
new MutationObserver(()=>restartSpin(2000)).observe(map,{attributes:true,attributeFilter:['hidden','inert']})
const sizes=[],wires=pins.map((pin,i)=>{
 const line=document.createElement('i')
 line.className='wire'
 line.style.color='#'+colors[i].toString(16)
 pin.parentElement.prepend(line)
 return line
})
function fallback(){
 // A WebGL canvas cannot be reused as a Canvas2D context.
 gpu=null;setSpin(false);spin.hidden=true
 const next=canvas.cloneNode(false)
 canvas.replaceWith(next);canvas=next
 canvas.dataset.renderer='canvas2d'
 ctx=canvas.getContext('2d')
 dirty=true;request()
}
try {gpu=window.makeGPU?.(canvas,faces,lamps,shadow,side)}catch{}
if(gpu){
 canvas.addEventListener('webglcontextlost',fallback,{once:true})
 setSpin(!motion.matches,2000)
}
else fallback()
function project(p){return [cx+scale*dot(p,bx),cy0-scale*dot(p,by),dot(p,bz)]}
let lastFrame=-Infinity
function render(now){
 pending=false
 if(map.hidden)return
 const active=!document.hidden&&!map.inert&&!document.querySelector('dialog[open]')
 const rotating=active&&auto&&lastTurn!==null
 if(!active)lastTurn=null
 if(gpu&&active&&(rotating||!motion.matches)){
  request()
  if(!tween&&!grab&&!dirty&&now-lastFrame<31)return
 }
 lastFrame=now
 if(rotating){theta+=Math.min(55,Math.max(0,now-lastTurn))*TAU/235000;lastTurn=now}
 if(dirty){
  w=fx.clientWidth;h=fx.clientHeight
  if(!w||!h)return
  dirty=false
  pins.forEach((p,i)=>sizes[i]=[p.offsetWidth,p.offsetHeight])
  scale=Math.min(w/11.75,(h-43)/8.23)
  cx=w/2;cy0=h/2+16
  sizeSky()
  const cw=scale*14.6,ch=scale*10.2
  Object.assign(canvas.style,{width:cw+'px',height:ch+'px',left:(cx-cw/2)+'px',top:(cy0-ch/2)+'px'})
 }
 if(tween){
  const u=Math.min(1,Math.max(0,(now-tween.start)/290)),t=1-(1-u)**3
  theta=tween.from+t*(tween.to-tween.from)
  tilt=tween.up+t*(tween.end-tween.up)
  if(u<1)request();else tween=null
 }
 ratio=gpu?Math.min(2,Math.max(1.25,window.devicePixelRatio||1),105/scale):
   grab?.moved?Math.min(1,48/scale):Math.min(2,125/scale)
 W=Math.round(scale*14.6*ratio);H=Math.round(scale*10.2*ratio)
 bx=[C(theta),0,-S(theta)]; bz=[S(theta)*C(tilt),S(tilt),C(theta)*C(tilt)];by=cross(bz,bx)
 if(gpu)gpu.draw(W,H,bx,by,bz,scale*ratio,motion.matches?0:now)
 else software()
 moveSky()
 labels()
}
function software(){
 if(!img||canvas.width!==W||canvas.height!==H){
  canvas.width=W;canvas.height=H
  img=ctx.createImageData(W,H);buf=new Uint32Array(img.data.buffer)
  depth=new Float32Array(buf.length); ids=new Int8Array(buf.length)
 }else buf.fill(0)
 depth.fill(-99);ids.fill(-1)
 const toPixel=p=>[W/2+scale*ratio*dot(p,bx),H/2-scale*ratio*dot(p,by),dot(p,bz)]
 const pts=[[0,0,0],[0,0,0],[0,0,0]],s=scale*ratio
 for(const face of faces){
  const [a,b,c]=face.s
  for(let m=0;m<3;m++){
   const p=face.v[m],v=pts[m]
   v[0]=W/2+s*dot(p,bx);v[1]=H/2-s*dot(p,by);v[2]=dot(p,bz)
  }
  // Increment barycentric coordinates in-place. No per-triangle allocations.
  const [l,m,n]=pts,x=l[0],y=l[1],X=m[0]-x,D=m[1]-y,E=n[0]-x,F=n[1]-y
  const den=X*F-D*E;if(Math.abs(den)<.0001)continue
  const minX=Math.max(0,Math.ceil(Math.min(x,m[0],n[0]))),maxX=Math.min(W-1,Math.floor(Math.max(x,m[0],n[0])))
  const minY=Math.max(0,Math.ceil(Math.min(y,m[1],n[1]))),maxY=Math.min(H-1,Math.floor(Math.max(y,m[1],n[1])))
  const du=F/den,dv=-D/den
  for(let j=minY;j<=maxY;j++){
   let u=((minX-x)*F-(j-y)*E)/den,v=((j-y)*X-(minX-x)*D)/den
   for(let col=minX,i=j*W+minX;col<=maxX;col++,i++,u+=du,v+=dv){
    const t=1-u-v
    if(u< -1e-6||v< -1e-6||t< -1e-6)continue
    const z=l[2]*t+m[2]*u+n[2]*v
    if(z<=depth[i])continue
    depth[i]=z;ids[i]=face.id;buf[i]=face.c
    if(face.lit)continue
    const sx=(a[0]*t+b[0]*u+c[0]*v+.5)|0,sy=(a[1]*t+b[1]*u+c[1]*v+.5)|0
    if(shadow[sy*side+sx]>a[2]*t+b[2]*u+c[2]*v+face.bias)buf[i]=face.dim
   }
  }
 }
 ctx.putImageData(img,0,0)
 ctx.globalCompositeOperation='lighter'
 for(let {p,r,t} of lamps){
  const [x,y,z]=toPixel(p)
  if(depth[(y|0)*W+(x|0)]>z+Math.max(.08,r*.4))continue
  let rad=scale*ratio*r,col='#'+t.toString(16).padStart(6,'0')
  let grad=ctx.createRadialGradient(x,y,0,x,y,rad)
  grad.addColorStop(0,col+'df');grad.addColorStop(.27,col+'57');grad.addColorStop(1,col+'00')
  ctx.fillStyle=grad;ctx.fillRect(x-rad,y-rad,rad*2,rad*2)
 }
 ctx.globalCompositeOperation='source-over'
}
function labels(){
 const labels=spots.map(([x,z,t],i)=>{
  const p=pins[i],dx=dot([x,0,z],bx),front=Math.min(1,Math.max(0,(dot([x,0,z],bz)-.15)/1.55))
  const [u,v]=project([x,t+.06,z]),[pw,ph]=sizes[i]
  const shift=Math.tanh(dx*1.2)*front,off=shift*Math.min(2.6*scale,pw*1.2)
  return {p,i,u,v,pw,ph,x:Math.max(pw/2+6,Math.min(w-pw/2-6,u+off)),y:Math.max(ph/2+6,v-(ph/2+16)*(1-Math.abs(shift))+scale*.32*Math.abs(shift))}
 }).sort((a,b)=>a.y-b.y)
 for(let k=0;k<labels.length;k++){
  let l=labels[k]
  for(let j=0;j<k;j++){let m=labels[j];if(Math.abs(l.x-m.x)<(l.pw+m.pw)/2+5&&Math.abs(l.y-m.y)<(l.ph+m.ph)/2+6)l.y=m.y+(l.ph+m.ph)/2+6}
  let {x,y,u,v,p,i}=l
  p.style.translate=x+'px '+y+'px'
  const line=wires[i]
  line.style.transform='translate('+u+'px,'+v+'px) rotate('+Math.atan2(y-v,x-u)+'rad)'
  line.style.setProperty('--length',Math.hypot(x-u,y-v)/128)
 }
}
function request(){if(!pending){requestAnimationFrame(render);pending=true}}
function pickAt(e){
 if(!W||(!gpu&&!ids))return -1
 const r=canvas.getBoundingClientRect(),x=Math.floor((e.clientX-r.left)*W/r.width),y=Math.floor((e.clientY-r.top)*H/r.height)
 return x<0||x>=W||y<0||y>=H?-1:gpu?gpu.pick(x,y):ids[y*W+x]
}
let hover=null
// Freeze the view before selecting a moving building or dragging the scene.
fx.parentElement.addEventListener('pointerdown',()=>{if(auto)setSpin(false)},true)
fx.parentElement.addEventListener('focusin',()=>{if(auto)setSpin(false)})
fx.onpointerdown=e=>{if(!e.isPrimary||e.button!==0)return;fx.onpointerleave();tween=null;fx.setPointerCapture(e.pointerId);grab={x:e.clientX,y:e.clientY,theta,tilt,moved:false}}
fx.onpointermove=e=>{
 if(!e.isPrimary)return
 if(!grab){
  if(!hover)requestAnimationFrame(()=>{
   if(!hover)return
   const j=pickAt(hover);hover=null;fx.style.cursor=j<0?'grab':'pointer'
   pins.forEach((p,i)=>p.classList.toggle('hovered',i===j))
  })
  hover=e;return
 }
 let dx=e.clientX-grab.x,dy=e.clientY-grab.y
 if(Math.abs(dx)+Math.abs(dy)>5)grab.moved=true
 if(grab.moved){fx.style.cursor='grabbing';theta=grab.theta-dx/(scale*4);tilt=Math.min(.66,Math.max(.30,grab.tilt+dy*.003));request()}
}
fx.onpointerleave=()=>{hover=null;pins.forEach(p=>p.classList.remove('hovered'))}
fx.onpointerup=e=>{
 if(!grab||!e.isPrimary)return
 let i=grab.moved?-1:pickAt(e);grab=null;fx.style.cursor='grab';if(i>=0)openSite(i);else request()
}
fx.onlostpointercapture=()=>{if(grab){grab=null;request()}}
const resize=new ResizeObserver(()=>{dirty=true;request()})
resize.observe(fx);pins.forEach(p=>resize.observe(p))
request()
return d=>{
 if(auto)setSpin(false)
 const to=d?(tween?.to??theta)+d*TAU/16:Math.round(theta/TAU)*TAU,end=d?tilt:.47
 if(gpu&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
  tween={start:performance.now(),from:theta,to,up:tilt,end}
 else{theta=to;tilt=end}
 request()
}
}


