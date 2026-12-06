import * as T from 'three';
import {slidePoint,slideYaw,slideWidth} from './rainforest-slide.js';
import {branch} from './grove-diorama.js';

// 一段剖开、磨光的倒木。内槽、树皮和两端的圆边属于同一个封闭的截面。
export function makeRainforestSlide(root,groundAt){
  const materials=['#e8b575','#a66a42','#805239','#cc9158'].map(color=>
    new T.MeshStandardMaterial({color,roughness:.84,side:T.DoubleSide}));
  const section=[[-1,.042],[-.91,.068],[-.75,.012],[-.54,0],[0,0],[.54,0],[.75,.012],
    [.91,.068],[1,.042],[1,-.037],[.87,-.13],[.50,-.22],[0,-.25],[-.50,-.22],[-.87,-.13],[-1,-.037]];
  const segments=46,n=section.length,pos=[],indices=[];
  for(let j=0;j<=segments;j++){
    const t=j/segments,u=-1.48+3.44*t;
    const round=Math.min(1,.77+4.2*Math.min(t,1-t));
    for(const [side,dy] of section){
      const p=slidePoint(u,side*slideWidth*round,groundAt);
      pos.push(p.x,p.y+dy*round+.007,p.z);
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  for(let i=0;i<n;i++){
    const first=indices.length;
    for(let j=0;j<segments;j++){
      const a=j*n+i,b=j*n+(i+1)%n;indices.push(a,a+n,b,b,a+n,b+n);
    }
    geometry.addGroup(first,indices.length-first,i<8?(i===0||i===7?3:0):i===8||i===15?1:2);
  }
  const endStart=indices.length;
  for(let i=1;i<n-1;i++){
    indices.push(0,i,i+1,segments*n,segments*n+i+1,segments*n+i);
  }
  geometry.addGroup(endStart,indices.length-endStart,3);
  geometry.setIndex(indices);geometry.computeVertexNormals();
  const trunk=new T.Mesh(geometry,materials);root.add(trunk);trunk.castShadow=trunk.receiveShadow=true;
  function add(shape,mat,p,sx,sy,sz){
    const mesh=new T.Mesh(shape,mat);root.add(mesh);mesh.position.set(p.x,p.y,p.z);
    mesh.rotation.y=slideYaw;mesh.scale.set(sx,sy,sz);mesh.castShadow=mesh.receiveShadow=true;return mesh;
  }
  function base(u,v,h){
    const p=slidePoint(u,v,groundAt);
    return [p.x,groundAt(p.x,p.z)+h,p.z];
  }
  branch(root,[base(-.22,.03,-.10),base(-.20,.02,.22),base(-.06,0,.45),base(.12,0,.62)],.36,.25);
  branch(root,[base(-.14,.02,.25),base(-.44,-.16,.12),base(-.69,-.31,.037),base(-.82,-.35,-.015)],.15,.022);
  branch(root,[base(-.12,-.02,.24),base(.16,-.25,.12),base(.47,-.31,.042),base(.74,-.34,-.012)],.17,.025);
  // 踏点与细长木纹紧贴木面，走动时不必跨越凸起的横档。
  function inlay(points){
    const vertices=[],faces=[];
    for(const [i,[u,v,halfWidth,crosswise]] of points.entries()){
      for(const side of [-1,1]){
        const p=slidePoint(u+(crosswise?side*halfWidth:0),v+(crosswise?0:side*halfWidth),groundAt);
        vertices.push(p.x,p.y+.017,p.z);
      }
      const a=i*2;
      if(i)faces.push(a-2,a-1,a,a-1,a+1,a);
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    g.setIndex(faces);g.computeVertexNormals();root.add(new T.Mesh(g,materials[3]));
  }
  for(const u of [-1.15,-.94,-.73,-.52]){
    inlay(Array.from({length:13},(_,i)=>[u+.016*Math.cos(i*Math.PI/6),(i-6)*.040,.002+.018*Math.sin(i*Math.PI/12),true]));
  }
  for(const [v,start,end] of [[-.29,.02,1.24],[.30,.46,1.72],[-.21,1.29,1.73]]){
    inlay(Array.from({length:25},(_,i)=>{const t=i/24;
      return [start+(end-start)*t,v+.018*Math.sin(t*Math.PI*2),.001+.009*Math.sin(t*Math.PI),false];}));
  }
  const leafMat=['#d1a243','#ca7950','#829c50'].map(color=>new T.MeshStandardMaterial({color,roughness:.85,side:T.DoubleSide}));
  const leafGeometry=new T.ShapeGeometry(new T.Shape()
    .moveTo(0,0).quadraticCurveTo(.11,.13,0,.26).quadraticCurveTo(-.10,.14,0,0));
  leafGeometry.rotateX(-Math.PI/2);
  const litter=[[-.39,2.07],[.18,2.17],[-.11,2.36]].map(([v,u],i)=>{
    const p=slidePoint(u,v,groundAt);p.y=groundAt(p.x,p.z)+.039;
    const leaf=add(leafGeometry,leafMat[i],p,1.14,1,1.05);
    return {leaf,p};
  });
  return {trunk,targets:[.65,-.08,1.30,1.76,-.64,-1.18].map(u=>slidePoint(u,0,groundAt)),
    tick({leafKick:k}){
      litter.forEach(({leaf,p},i)=>{
        leaf.position.set(p.x+.055*k,p.y+k*(.16+i*.037),p.z+k*(i-1)*.070);
        leaf.rotation.set(.12*k,slideYaw+i*2+.61*k,.42*k);
      });
    }};
}
