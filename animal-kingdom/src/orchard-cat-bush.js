import * as T from 'three';

// 厚实的弧面围成一丛玉簪叶，叶尖向外翻，叶脊朝镜头。每片叶子绕自己的叶柄轻晃。
function blade(height,width,lean,depth){
 const rows=15,ring=12,positions=[],indices=[],spine=[];
 for(let i=0;i<=rows;i++){
  const t=i/rows;
  const spread=Math.pow(Math.sin(Math.PI*(.012+.978*t)),.70);
  const x=lean*(.48*t+.52*t*t);
  const z=depth*t*t+.080*Math.sin(Math.PI*t);
  spine.push(new T.Vector3(x,height*t,z+.070*spread));
  for(let j=0;j<ring;j++){
   const a=j*2*Math.PI/ring;
   positions.push(x+width*spread*Math.cos(a),height*t,z+.070*spread*Math.sin(a));
   if(i===rows)continue;
   const p=i*ring+j,q=i*ring+(j+1)%ring;
   indices.push(p,p+ring,q,p+ring,q+ring,q);
  }
 }
 for(let j=1;j<ring-1;j++){
  indices.push(0,j,j+1,rows*ring,rows*ring+j+1,rows*ring+j);
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 geometry.setIndex(indices);geometry.computeVertexNormals();
 return {geometry,midrib:new T.CatmullRomCurve3(spine.slice(1,-1))};
}

export function makeCatBush(parent,p){
 const root=new T.Group();
 root.name='小猫捉迷藏的玉簪叶丛';
 root.position.set(p.x,.38,p.z);parent.add(root);
 const colors=['#408369','#659b67','#87b171','#558f68','#a2bb77'];
 const materials=colors.map(color=>new T.MeshStandardMaterial({color,roughness:.82}));
 const vein=new T.MeshStandardMaterial({color:'#b4c782',roughness:.83});
 // 后层两片阔叶挡住伏低的背，前层留出叶片高低的缺口，让真耳尖从侧边冒出。
 const designs=[
  [-.17,-.12,.92,.31,-.32,-.08,0], [.18,-.11,.83,.28,.24,-.08,0],
  [-.08,-.07,1.17,.30,.04,-.05,1], [.13,.01,.84,.28,.40,.09,1],
  [-.15,.04,.81,.30,-.40,.15,3], [-.04,.06,1.06,.28,-.18,.08,2],
  [.08,.12,.84,.27,.23,.16,1], [-.15,.17,.56,.24,-.36,.19,2],
  [0,.17,.69,.23,.04,.19,3], [.15,.16,.52,.21,.31,.19,4]
 ];
 const leaves=designs.map(([x,z,h,w,lean,depth,color],index)=>{
  const {geometry,midrib}=blade(h,w,lean,depth);
  const leaf=new T.Mesh(geometry,materials[color]);
  leaf.position.set(x,0,z);leaf.castShadow=true;leaf.receiveShadow=true;root.add(leaf);
  if(index>=4){
   const rib=new T.Mesh(new T.TubeGeometry(midrib,12,.008,5,false),vein);
   leaf.add(rib);
  }
  return leaf;
 });
 return {root,tick(state){
  leaves.forEach((leaf,i)=>{
   const onSide=Math.sign(leaf.position.x)===state.side;
   const amplitude=(onSide?.086:.029)*(i%3===0?.82:1);
   leaf.rotation.z=amplitude*state.rustle;
   leaf.rotation.x=amplitude*.34*state.rustle;
  });
 }};
}
