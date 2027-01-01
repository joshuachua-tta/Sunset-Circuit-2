// Node-only. Run --solo or --grid. --references rewrites HARD_CORNER_SPEED. Optional --track=id.
const fs = require('node:fs'), path = require('node:path');
const {Worker, isMainThread, parentPort, workerData} = require('node:worker_threads');
const task = process.argv[2], only = process.argv.find(x=>x.startsWith('--track='))?.slice(8);
const baked = path.join(__dirname,'../tracks/baked-lines.js');
if (isMainThread) {
  if (!['--references','--solo','--grid'].includes(task) || (only && task==='--references')) throw Error('Invalid task');
  const count = only ? 1 : 8, rows = [];
  let done = 0;
  for(let id=0;id<count;id++) {
    const worker = new Worker(__filename,{workerData:{id,count,task,only}});
    worker.on('message', row => {
      rows.push(row);
      if(task!=='--references') console.log(JSON.stringify(row));
    });
    worker.on('exit',code=>{
      if(code) throw Error('Simulation failed');
      if(++done!==count || task!=='--references') return;
      if(rows.length!==60) throw Error('Missing layouts');
      const refs = Object.fromEntries(rows.sort((a,b)=>a.order-b.order).map(r=>[r.id,r.ref]));
      const s=fs.readFileSync(baked,'utf8');
      fs.writeFileSync(baked,s.replace(/const HARD_CORNER_SPEED = .*;/,'const HARD_CORNER_SPEED = '+JSON.stringify(refs)+';'));
      console.log('Generated '+rows.length+' Hard profiles');
    });
  }
} else {
  const setup = fs.readFileSync(path.join(__dirname,'../game/race-setup.js'),'utf8');
  const grid = ['chooseField','gridGap','gridRoll','gridReset'].map(name=>setup.match(new RegExp('function '+name+'[^]*?\\n}'))[0]).join('\n');
  let source = require('./sunset-sim.cjs');
  // Observe the offset requested at the forward target, not the car's
  // current position. The simulation never writes these fields in-game.
  if(workerData.task==='--solo'){
    const target='aimD = clamp(aimD, -edge, edge);';
    if(!source.includes(target))throw Error('Missing steering target');
    source=source.replace(target,target+'car.targetIndex=j;car.targetD=aimD;');
  }
  if(workerData.task==='--references') source=source.replace('const reference = hardPack &&','const reference = false &&');
  new Function('THREE','store','job','send',source+'\n'+grid+'\n'+
    simulate.toString().slice(simulate.toString().indexOf('{')+1,-1))(
    require('../../assets/three.min.js'),new Map(),workerData,r=>parentPort.postMessage(r));
}

function simulate(){
  const mode='race',state='race',raceLaps=()=>3,rolling=()=>false,countLaps=()=>{};
  const testGhostLook=()=>{},placeModel=()=>{},clearSkids=()=>{},carType=BUILT_CARS[0];
  let cars=[],difficulty,player={},sunsetDuel=null,raceTime=0,fieldSize,allRivals,cupOn=false,cupSlot=null;
  const gridMode=job.task==='--grid', refMode=job.task==='--references';
  const hz=120;
  for(const [order,t] of ALL_TRACKS.entries()){
    if(order%job.count!==job.id || (job.only && t.id!==job.only))continue;
    if(HARD_LINES[t.id] && HARD_LINES[t.id].d.length!==t.data.n)throw Error(t.id);
    const row={id:t.id,order,name:t.name,test:HARD_LINES[t.id]?.t ?? null};
    for(const level of refMode?['Hard']:gridMode?['Easy','Medium','Hard']:['Easy','Medium','Hard','Apex']){
      difficulty=level==='Apex'?'Hard':level;
      sunsetDuel=level==='Apex'?{apex:true}:null;
      useTrackData(t);
      const times=[],sums=new Float64Array(SAMPLES),counts=new Uint16Array(SAMPLES);
      let passes=0,wide=0,boost=0,stuck=0;
      if(gridMode){
        // Fill the player slot with a pace-matched AI so the whole grid moves.
        const slot=()=>({model:{design:carType.design,group:{},flames:[]}});
        allRivals=Array.from({length:23},slot);player=slot();
        chooseField();gridReset();
        Object.assign(player,{pace:cars.at(-2).pace,bias:1,spread:0,lanePref:.5,packAssist:0,recovery:0});
        for(const c of cars){delete c.model;c.goal=c.prog+SAMPLES;c.still=0;}
      }else{
        buildRacingLine();
        const spec=rivalSpec(carType);
        const c={...trackPoint(0,4.5),prog:0,idx:0,d:4.5,speed:0,bias:1,spread:0,pace:1,wallHits:0,spec,plan:rivalPlan(spec)};
        resetDrive(c);c.launch=gridLaunch(0,4.5);cars=[c];
      }
      const solo = !gridMode && !refMode;
      const requested = new Float64Array(SAMPLES), requests = new Uint32Array(SAMPLES);
      let last=0;
      for(let step=1;step<=hz*(gridMode?240:650);step++){
        raceTime=step/hz;
        if(gridMode){backmarker=backmarkerFactor();updatePackGaps();}
        else player.prog=cars[0].prog;
        for(const c of cars){
          updateRival(c,1/hz);
          if(!Number.isFinite(c.speed+c.prog))throw Error(t.id+' invalid speed');
          if(c.done)continue;
          if(Math.abs(c.d)>RW[c.idx]+KERB)wide++;
          if(c.nitroOn)boost++;
          if(gridMode){
            if(c.pass && c.pass !== c.attempt){c.attempt=c.pass;c.watching=true;}
            if(c.watching && raceTime <= c.attempt.until && loopDelta(c.prog-c.attempt.other.prog)*SEG>5){
              passes++;c.watching=false;
            }
            c.still=c.speed<2?c.still+1:0;stuck=Math.max(stuck,c.still);
            if(c.prog>=c.goal){times.push(raceTime);c.done=true;}
          }else{
            if(solo && times.length){
              sums[c.idx]+=c.d; counts[c.idx]++;
              requested[c.targetIndex]+=c.targetD; requests[c.targetIndex]++;
            }
            if(refMode && times.length){sums[c.idx]+=c.speed;counts[c.idx]++;}
            if(c.prog>=(times.length+1)*SAMPLES){times.push((step-last)/hz);last=step;}
          }
        }
        if(gridMode)collideCars();
        if(times.length===(gridMode?cars.length:3))break;
      }
      // Cutting inside a hairpin can step over one track sample (Frozen Divide,
      // sample 170). Fill a lone gap from its neighbours; longer gaps still fail.
      if(!gridMode)for(let i=0;i<SAMPLES;i++){
        const a=wrap(i-1),b=wrap(i+1);
        if(!counts[i] && counts[a] && counts[b]){sums[i]=(sums[a]/counts[a]+sums[b]/counts[b])/2;counts[i]=1;}
      }
      if(refMode){
        if(times.length!==3||counts.includes(0))throw Error(t.id+' incomplete profile');
        row.ref=Array.from(sums,(v,i)=>Math.round(100*v/counts[i]));
      }else{
        const round=x=>+x.toFixed(3);
        row[level]={lap:round(gridMode?times[0]||0:(times[1]+times[2])/2),hits:cars.reduce((n,c)=>n+c.wallHits,0),wide:round(wide/hz),boost:round(boost/hz)};
        if(solo){
          if(times.length!==3 || counts.includes(0) || !requests.some(Boolean)) throw Error(t.id+' incomplete lap');
          // Lookahead may skip samples. Interpolate between the nearest
          // targets on the closed loop before comparing two flying laps.
          const error = Array.from(sums,(sum,i)=>{
            let goal = requested[i]/requests[i];
            if(!requests[i]){
              let l=1,r=1;
              while(!requests[wrap(i-l)])l++;
              while(!requests[wrap(i+r)])r++;
              const a=wrap(i-l), b=wrap(i+r);
              goal=lerp(requested[a]/requests[a],requested[b]/requests[b],l/(l+r));
            }
            return Math.abs(sum/counts[i]-goal);
          });
          let peak=0,start=0;
          const w=Math.round(60/SEG);
          for(let i=0;i<SAMPLES;i++){
            let total=0;
            for(let j=0;j<w;j++)total+=error[wrap(i+j)];
            if(total/w>peak){ peak=total/w; start=i; }
          }
          Object.assign(row[level],{deviation:round(peak),startMetres:Math.round(start*SEG)});
        }
        if(gridMode)Object.assign(row[level],{passes,finished:times.length,spread:round(times.at(-1)-times[0]),slow:round(stuck/hz)});
      }
    }
    send(row);
  }
}

