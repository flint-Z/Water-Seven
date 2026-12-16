const packs=[["assets/84506dade284fdc72ad0.bin", 5741809, [575440, 781854, 416114, 631540, 833585, 341554, 761543, 747433, 655232]], ["assets/44a650f84f5452a1ec36.bin", 6109317, [903085, 438194, 8196, 28752, 7576, 25336, 25336, 24176, 19312, 1811520, 30092, 677916, 714148, 1612328]], ["assets/01532550691c4471c248.bin", 5042093, [440264, 683040, 367972, 1162176, 676800, 561340, 303988, 1074232]], ["assets/3525272e7566984d23bb.bin", 4510318, [1743234, 1563354, 170540, 89520, 69500, 47176, 54172, 54196, 31260, 87792, 309588, 185108, 31420, 6376, 2051820]], ["assets/d2f6f7d08fb0b5e29b33.bin", 2500257, [2874380]], ["assets/3c814852074ed3366d1e.bin", 3408434, [4626996]], ["assets/774eb8a192ee8eae4aec.bin", 2898357, [3727028, 549564, 676080]], ["assets/5976c22de924c294a59f.bin", 1528751, [2161544, 2297336]], ["assets/1ea9f23ea7bb61d93d7c.bin", 2069473, [2520180]], ["assets/63f2567955b47d4ccbaf.bin", 6126707, [10930480]], ["assets/a64cd2b0855596bc146a.bin", 966770, [2183156]], ["assets/4e2253a021608c3d2dbe.bin", 1356175, [6620948]], ["assets/ef2127b6e775f5687b19.bin", 2546472, [534404, 3120144, 1048208, 1501496]], ["assets/0b5ebc5d5722faff1569.bin", 4955860, [2293200, 14700, 29078, 7674, 7674, 7674, 7674, 18756, 16326, 12988, 15196, 3550548]], ["assets/c661032835678363852b.bin", 4711442, [6392040]], ["assets/98d4b2926af563319906.bin", 2236611, [4376512]], ["assets/8f94276c9476deaf6ca5.bin", 15525658, [20381400]], ["assets/cad4532eb7a9dc8ea7c1.bin", 949549, [112684, 112604, 112684, 112870, 16135, 5164, 112870, 112870, 110310, 70604, 21441, 28800, 1507, 2029, 83564]], ["assets/d29ab7651e5c5b5221f2.bin", 4954793, [15029564]]];
(async () => {
 const label=document.querySelector('#phase'), bar=document.querySelector('progress');
 try {
  const blocks=[], total=packs.reduce((s,p)=>s+p[1],0);
  let next=0, received=0;
  bar.max=total;bar.value=0;
  async function worker(){
   while(next<packs.length){
    const i=next++, [name,size,lengths]=packs[i];
    const r=await fetch('./'+name);
    if(!r.ok)throw Error(name);
    let count=0;
    const stream=r.body.pipeThrough(new TransformStream({transform(chunk,c){
     count+=chunk.length;received+=chunk.length;bar.value=received;
     label.textContent='正在载入水之都 · '+Math.floor(100*received/total)+'%';
     c.enqueue(chunk);
    }})).pipeThrough(new DecompressionStream('gzip'));
    const blob=await new Response(stream).blob();
    if(count!==size||blob.size!==lengths.reduce((a,b)=>a+b,0))throw Error(name);
    blocks[i]=[];let pos=0;
    for(const n of lengths){
     const value=await new Promise((resolve,reject)=>{
      const f=new FileReader();f.onerror=reject;f.onload=()=>resolve(f.result.split(',')[1]);
      f.readAsDataURL(blob.slice(pos,pos+n));
     });
     blocks[i].push(value);pos+=n;
    }
   }
  }
  await Promise.all(Array.from({length:4},worker));
  window.__water=blocks.flat();
  bar.max=10;bar.value=1;label.textContent='准备港口和街区';
  const s=document.createElement('script');s.src='./game.js';
  s.onerror=()=>{label.textContent='游戏脚本加载失败，请刷新重试'};
  document.body.append(s);
 } catch(e){console.error(e);label.textContent='加载失败，请用新版浏览器打开网址并刷新重试';}
})();
