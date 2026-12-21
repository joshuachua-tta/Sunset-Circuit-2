// Node-only clearance checks for rally and hybrid roads in both directions.
const source=require('./sunset-sim.cjs');
new Function('THREE','store',source+'\nconst raceLaps=()=>3;\n('+check.toString()+')()')(require('../../assets/three.min.js'),new Map());
function check(){
  for(const t of ALL_TRACKS.filter(t=>t.hybrid||t.rally)){
    useTrackData(t);
    prepareHybridSites();
    const x0=Math.min(...PX)-520,z0=Math.min(...PZ)-520;
    const water=t.theme.scenery==='city'?Math.max(...PX)+120:null;
    const start=water==null?x0:water-Math.ceil((water-x0)/10)*10;
    const cache=new Map();
    function vertex(i,j){
      const key=i*10000+j;
      if(!cache.has(key))cache.set(key,terrainHeight(start+i*10,z0+j*10,water));
      return cache.get(key);
    }
    function ground(x,z){
      const a=(x-start)/10,b=(z-z0)/10,i=Math.floor(a),j=Math.floor(b),u=a-i,v=b-j;
      return u+v<=1?vertex(i,j)*(1-u-v)+vertex(i+1,j)*u+vertex(i,j+1)*v:
        vertex(i+1,j+1)*(u+v-1)+vertex(i+1,j)*(1-v)+vertex(i,j+1)*(1-u);
    }
    let gap=Infinity,site=Infinity,wall=Infinity,idx=-1,clips=0,side;
    for(let i=0;i<SAMPLES;i++){
      wall=Math.min(wall,wallAt(i)-RW[i]);
      for(const s of hybridSites){
        const x=PX[i]-s.x,z=PZ[i]-s.z;
        site=Math.min(site,Math.hypot(Math.max(0,Math.abs(x*s.a+z*s.b)-s.w),Math.max(0,Math.abs(z*s.a-x*s.b)-s.h))-wallAt(i));
      }
      for(let j=-12;j<=12;j++){
        const d=RW[i]*j/12,x=PX[i]+NX[i]*d,z=PZ[i]+NZ[i]*d;
        const clearance=H[i]+roadRise(i,d)+.06-ground(x,z);
        if(clearance<0)clips++;
        if(clearance<gap){gap=clearance;idx=i;side=j;}
      }
    }
    console.log(t.id,gap.toFixed(2),idx,side,clips,wall.toFixed(2),site.toFixed(1));
    if(!(gap>=0&&wall>=0&&site>=0))process.exitCode=1;
  }
}
