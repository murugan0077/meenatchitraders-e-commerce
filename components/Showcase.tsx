import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { PRODUCT_SUGGESTIONS as names } from '../constants';

const colors = ['#32614f','#eee6d4','#bad5ce','#d99945','#9b6035','#e6ede7'];

function label(index: number) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 768;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fff9ea';
  ctx.fillRect(0,0,1024,768);
  ctx.fillStyle = '#b08a46';
  ctx.fillRect(0,20,1024,5);
  ctx.fillRect(0,740,1024,5);
  ctx.textAlign = 'center';
  ctx.font = '82px Georgia';
  ctx.fillText('✦',512,136);
  ctx.font = 'bold 41px Arial';
  ctx.fillText('M E E N A T C H I',512,205);
  ctx.fillStyle = '#1a4237';
  const words = names[index].split(' ');
  ctx.font = 'bold 116px Georgia';
  words.forEach((w,i)=>ctx.fillText(w,512,words.length===1 ? 434 : 365+i*114));
  ctx.fillStyle = colors[index];
  for(let i=0;i<10;i++){
    ctx.beginPath();
    ctx.ellipse(466+i*9,675-i*13,58,15,i%2 ? -0.5 : 0.55,0,Math.PI*2);
    ctx.fill();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 2;
  return texture;
}

function bottle(index: number) {
  const group = new THREE.Group();
  const powder = index===1 || index===2;
  const pump = index===3 || index===4;
  const radius = powder ? .86 : pump ? .55 : .73;
  const height = powder ? 1.48 : pump ? 2.03 : 2.62;
  const cap = powder ? '#294b40' : '#1a332e';
  function part(geometry: THREE.BufferGeometry, color:string, y:number, metalness=0) {
    const mesh = new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color, metalness, roughness:.32}));
    mesh.position.y=y;
    group.add(mesh);
    return mesh;
  }
  const profile = powder ? [[0,0],[radius-.06,0],[radius,.06],[radius,height],[0,height]] : [[0,0],[radius-.08,0],[radius-.02,.03],[radius,.1],[radius,height],
    [radius-.02,height+.09],[radius-.08,height+.16],[.33,height+.27],[.29,height+.32],[.29,height+.48],[0,height+.48]];
  part(new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),96),colors[index],0);
  const capR = powder ? radius+.015 : .32;
  const top = height+(powder ? .14 : .47);
  const tube = (r:number,h:number,y:number,c=cap)=>part(new THREE.CylinderGeometry(r,r,h,80),c,y);
  tube(capR,powder ? .34 : .39,top);
  tube(capR+.006,.045,top-.135,'#c09c5a').material.metalness=.42;
  if(pump) {
    tube(.1,.34,top+.31);
    part(new THREE.BoxGeometry(.78,.12,.19),cap,top+.49).position.x=.23;
  }
  const wrap = new THREE.CylinderGeometry(radius+.004,radius+.004,height*.77,96,1,true,-1.42,2.84);
  const paper=part(wrap,'white',height*.52);
  paper.material.map=label(index);
  return group;
}

export default function Showcase({index}:{index:number}) {
  const host=useRef<HTMLDivElement>(null);
  const angle=useRef(0);
  const select=useRef<(index:number)=>void>(()=>{});
  const redraw=useRef<()=>void>(()=>{});
  const start=useRef<number|null>(null);
  const [fallback,setFallback]=useState(false);
  useEffect(()=>{
    const el=host.current!;
    const canvas=document.createElement('canvas');
    if(!canvas.getContext('webgl2',{alpha:true,antialias:true})){setFallback(true);return;}
    const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));
    el.append(canvas);
    const scene=new THREE.Scene();
    const camera=new THREE.OrthographicCamera(-3,3,2.3,-2.3,.1,50);
    camera.position.set(0,3.23,13);
    camera.lookAt(0,1.64,0);
    scene.add(new THREE.HemisphereLight(0xfffdf8,0xded5b9,1.7));
    const key=new THREE.DirectionalLight(0xfff8e8,2.15);
    key.position.set(-4,7,4);
    const rim=new THREE.DirectionalLight(0xffffff,2.3);
    rim.position.set(4,4,-3);
    scene.add(key,rim);
    const models=[new THREE.Group(),new THREE.Group(),new THREE.Group()];
    const cache=new Map<number,THREE.Group>();
    models[0].position.set(0,0,-.35);
    models[1].position.set(-1.29,0,.74);
    models[2].position.set(1.32,0,.48);
    models[1].scale.setScalar(.87);
    models[2].scale.setScalar(.9);
    const base=new THREE.Mesh(new THREE.CylinderGeometry(2.64,2.66,.32,128),new THREE.MeshStandardMaterial({color:0xf9f1de}));
    base.position.y=-.165;
    scene.add(base,...models);
    const shade=document.createElement('canvas');
    shade.width=shade.height=128;
    const ctx=shade.getContext('2d')!;
    const fade=ctx.createRadialGradient(64,64,0,64,64,64);
    fade.addColorStop(0,'#291d11ca');fade.addColorStop(1,'#291d1100');
    ctx.fillStyle=fade;ctx.fillRect(0,0,128,128);
    const shadow=new THREE.CanvasTexture(shade);
    models.forEach(m=>{
      const mesh=new THREE.Mesh(new THREE.PlaneGeometry(2.6,2.5),new THREE.MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false}));
      mesh.rotation.x=-Math.PI/2;
      mesh.position.set(m.position.x,.003,m.position.z);
      scene.add(mesh);
    });
    let frame=0;
    angle.current=0;
    const render=()=>{
      models.forEach((m,i)=>m.rotation.y=angle.current+[0,.24,-.28][i]);
      renderer.render(scene,camera);
    };
    const resize=new ResizeObserver(()=>{
      const w=el.clientWidth,h=el.clientHeight;
      if(!w||!h)return;
      renderer.setSize(w,h);
      const width=Math.max(5.9,4.8*w/h);
      camera.left=-width/2; camera.right=width/2;
      camera.top=width*h/w/2; camera.bottom=-camera.top;
      camera.updateProjectionMatrix();
      render();
    });
    resize.observe(el);
    const update=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(render)};
    redraw.current=update;
    select.current=(selected)=>{
      angle.current=0;
      models.forEach(m=>m.clear());
      [selected,(selected+1)%6,(selected+3)%6].forEach((id,i)=>{
        if(!cache.has(id)) cache.set(id,bottle(id));
        models[i].add(cache.get(id)!);
      });
      update();
    };
    return ()=>{
      cancelAnimationFrame(frame);
      resize.disconnect();
      redraw.current=()=>{};
      select.current=()=>{};
      cache.forEach(model=>scene.add(model));
      scene.traverse(obj=>{
        if(obj instanceof THREE.Mesh){
          obj.geometry.dispose();obj.material.map?.dispose();obj.material.dispose();
        }
      });
      renderer.dispose();canvas.remove();
    };
  },[]);
  useEffect(()=>select.current(index),[index]);
  const turn=(by:number)=>{
    angle.current+=by;
    redraw.current();
  };
  return <div className="display-case">
    <div className="models" ref={host} role="group" aria-label={names[index]+' collection. Use left and right arrows to rotate.'}
      tabIndex={fallback ? -1 : 0}
      onKeyDown={e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft')turn(e.key==='ArrowRight'?.3:-.3)}}
      onPointerDown={e=>{start.current=e.clientX;e.currentTarget.setPointerCapture(e.pointerId)}}
      onLostPointerCapture={()=>start.current=null}
      onPointerMove={e=>{if(start.current!==null){turn((e.clientX-start.current)*.014);start.current=e.clientX}}}>
      {fallback && <img src="/banner.png" alt="Meenatchi cleaning supplies" />}
    </div>
    {!fallback && <div className="rotation">
      <button aria-label="Rotate left" onClick={()=>turn(-.5)}>↶</button>
      <span>Drag to rotate</span>
      <button aria-label="Rotate right" onClick={()=>turn(.5)}>↷</button>
    </div>}
  </div>
}
