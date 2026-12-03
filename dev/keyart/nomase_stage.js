function stage(s){
  const P=window.__ph, G=P.G; for(const p of G.projs){ if(p.mesh) p.mesh.parent&&p.mesh.parent.remove(p.mesh); } G.projs.length=0; window.__freeze=true; window.__pfreeze=true; G.clock=s.clock||22;
  G.fighters.forEach((f,i)=>{ if(!s.pos[i]){ f.pos.x=200+i*5; f.pos.z=200; f.pos.y=P.surfaceAt(f.pos.x,f.pos.z,0.5); } else { const [x,z,yaw]=s.pos[i]; f.pos.x=x; f.pos.z=z; f.pos.y=P.surfaceAt(x,z,0.5); f.yaw=yaw; f.vel.x=f.vel.z=0; f.hidden=false; f.alive=true; f.model.g.visible=true; f.drunk=s.drunk?s.drunk[i]||0:0; f.cd=0; f.rcd=0; } });
  window.__camFix=[s.cam,s.look]; window.__pscale=s.ps||1; G.items.forEach(it=>it.g.visible=false); if(s.fov){P.camera.fov=s.fov;P.camera.updateProjectionMatrix();}
  const go=(list)=>{ for(const [a,bb,kind] of list){ const f=G.fighters[a], t=G.fighters[bb]; const tgt={x:t.pos.x,y:t.pos.y+1.25,z:t.pos.z};
    if(kind==='rocket'){ f.rockets=3; f.rcd=0; P.throwRocket(f,tgt);} else { if(kind) { try{f.setWeapon(kind);}catch(e){} } f.cd=0; P.throwDrink(f,tgt);} } };
  // 投げてから steps[i] 秒ぶん進める(投げた順に時間差)
  const L=(s.throws||[]).map((th,i)=>[th,s.adv[i]||0]).sort((a,b)=>b[1]-a[1]);
  L.forEach(([th,a],i)=>{ go([th]); const next=i+1<L.length?L[i+1][1]:0; const n=Math.round((a-next)/0.02); for(let k=0;k<n;k++) P.stepProj(0.02); });
  if(s.rs) for(const p of G.projs) if(p.rocket&&p.mesh) p.mesh.scale.multiplyScalar(s.rs);
}
