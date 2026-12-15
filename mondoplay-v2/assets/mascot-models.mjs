/* Import production GLB models independently of the reward engine.
 * A model is accepted only if its full scene loads and has a finite bounding box.
 * Only same-origin packaged, self-contained GLB files are supported.
 */
export async function loadMascot(T,url,pet){
 const u=new URL(url,location.href);
 if(u.origin!==location.origin||!u.pathname.endsWith('.glb'))throw Error('Expected a local GLB');
 const {GLTFLoader}=await import('./vendor/GLTFLoader.js');
 const manager=new T.LoadingManager();manager.setURLModifier(value=>{
  const next=new URL(value,u);
  if(next.protocol==='blob:'||next.protocol==='data:'||next.origin===location.origin)return value;
  throw Error('External model resource is not allowed');
 });
 const response=await fetch(u,{credentials:'same-origin'});
 if(!response.ok)throw Error('GLB unavailable');
 const bytes=await response.arrayBuffer();
 if(bytes.byteLength>35*1024*1024||bytes.byteLength<20||new DataView(bytes).getUint32(0,true)!==0x46546c67)throw Error('Invalid GLB');
 const gltf=await new GLTFLoader(manager).parseAsync(bytes,new URL('.',u).href);
 const model=gltf.scene,wrapper=new T.Group();
 model.updateMatrixWorld(true);
 const bounds=new T.Box3().setFromObject(model),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());
 if(!Number.isFinite(size.length())||Math.min(size.x,size.y,size.z)<=0)throw Error('Empty model');
 const scale=Math.min(1.88/size.x,2.35/size.y,1.70/size.z);
 const normalized=new T.Group();normalized.scale.setScalar(scale);normalized.position.set(-center.x*scale,-bounds.min.y*scale,-center.z*scale);normalized.add(model);wrapper.add(normalized);
 model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
 const mixer=new T.AnimationMixer(model);
 const actions=new Map(gltf.animations.map(clip=>[clip.name.trim().toLowerCase(),mixer.clipAction(clip)]));
 let current=null,currentKey='';
 const alias={idle:['idle','breathing'],attack:['attack','swipe'],steal:['steal','run'],shield:['shield','laugh'],blocked:['blocked','recoil'],hit:['hit','hurt'],combo:['combo','attack'],gift:['celebrate','happy'],points:['happy','celebrate'],energy:['happy','celebrate']};
 function play(kind){
  const choices=alias[kind]||alias.idle,match=choices.find(k=>actions.has(k))||alias.idle.find(k=>actions.has(k));
  if(!match||match===currentKey)return;
  const next=actions.get(match);next.reset().setEffectiveWeight(1).setEffectiveTimeScale(1);next.setLoop(T.LoopRepeat,Infinity);next.play();if(current)current.crossFadeTo(next,.15,false);current=next;currentKey=match;
 }
 wrapper.visible=false;pet.root.add(wrapper);play('idle');
 return {wrapper,mixer,play,clips:[...actions.keys()]};
}
