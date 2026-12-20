// Pack existing aligned WebP frames. Runtime uses the same row-major order.
const path=require('node:path');
let sharp;
try{sharp=require('sharp')}catch{sharp=require(path.join(require('node:os').homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/sharp'))}
const root=path.resolve(__dirname,'..');
const names=['idle','alert','dash','bear'].map(p=>'hero-'+p+'-v2');
for(let i=0;i<8;i++)names.push('hero-walk-v2-'+i);
for(const kind of ['boss','chat','request']){
  names.push('npc-'+kind+'-idle-v2');
  for(let i=0;i<4;i++)names.push('npc-'+kind+'-walk-v2-'+i);
}
for(const kind of [0,1,2,'hero'])for(let i=0;i<2;i++)names.push('typing-'+kind+'-'+i+'-v5');
(async()=>{
  const width=216,height=288;
  const frames=await Promise.all(names.map(async(name,i)=>{
    const src=sharp(path.join(root,'assets',name+'.webp'));
    const meta=await src.metadata();
    if(meta.width!==384||meta.height!==512||!meta.hasAlpha)throw Error(name);
    return {input:await src.resize(width,height).png().toBuffer(),left:i%6*width,top:Math.floor(i/6)*height};
  }));
  await sharp({create:{width:width*6,height:height*6,channels:4,background:'#00000000'}})
    .composite(frames).webp({quality:92,alphaQuality:100}).toFile(path.join(root,'assets','actors-v61.webp'));
})().catch(e=>{console.error(e);process.exitCode=1});
