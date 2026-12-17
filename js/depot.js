import * as THREE from 'three';

// Gabled service sheds sit behind the existing solid walls. Group repeated
// mullions, siding and glazing by material so they cost one draw per finish.
export function buildDepot(scene) {
  const batches=new Map();
  const paint=(name,color,metalness=.32,roughness=.58)=>new THREE.MeshStandardMaterial({name,color,metalness,roughness});
  const sheet=paint('oxide',0x694033), steel=paint('old steel',0x394449,.68);
  const slate=paint('cladding',0x33454c), plaster=paint('concrete',0xb6b5ac,.02);
  const cool=paint('glass',0x142632,.36,.16);
  const warm=paint('glass',0x4e3825,.14,.38);
  warm.emissive.setHex(0xf49244); warm.emissiveIntensity=.86;
  const sodium=paint('lamp',0xffe4ad); sodium.emissive.setHex(0xffd691);sodium.emissiveIntensity=3;
  const matrix=new THREE.Matrix4(), orient=new THREE.Quaternion();
  function block(m,x,y,z,w,h,d,roll=0) {
    const items=batches.get(m) || [];
    orient.setFromAxisAngle(new THREE.Vector3(0,0,1),roll);
    items.push(matrix.compose(new THREE.Vector3(x,y,z),orient,new THREE.Vector3(w,h,d)).clone());
    batches.set(m,items);
  }
  function building(x,z,width,height,skin,seed) {
    const face=z+3.2;
    block(plaster,x,1.85,z,width,3.7,6.4);
    block(skin,x,height/2+1.82,z,width,height-3.64,6.4);
    const rise=width*.116;
    const angle=Math.atan2(rise,width*.5);
    for (const side of [-1,1]) {
      block(steel,x+side*width*.25,height+rise*.5,z,width*.54,.19,7.3,-side*angle);
      block(steel,x+side*(width*.5-.1),height*.5,face+.13,.18,height,.26);
    }
    for(let i=0;i<width*5;i++) {
      const dx=-width/2+(i+.5)*.2;
      const top=height+rise-Math.abs(dx)*.232;
      block(skin,x+dx,(top+height)/2-.025,face-.12,.21,Math.max(.05,top-height+.1),.24);
      block(skin,x+dx,(3.65+top)*.5,face+.024,.042,top-3.65,.065);
    }
    const bays=Math.floor(width/3.6);
    const spacing=width/bays;
    for(let i=0;i<bays;i++) {
      const bx=x+(i-(bays-1)*.5)*spacing;
      const by=height-1.39;
      block(steel,bx,by,face+.071,3.14,1.95,.16);
      for(let j=0;j<6;j++)for(let k=0;k<3;k++) {
        const lit=((i*31+seed)%7<3 && (j+k*3+i)%9!==1);
        block(lit?warm:cool,bx+(j-2.5)*.5,by+(k-1)*.59,face+.17,.465,.556,.055);
      }
      block(steel,bx,by-1,face+.18,3.25,.075,.42);
      if (i%2===0) {
        block(steel,bx,3.52,face+.28,3.2,.16,1.3);
        block(sodium,bx,3.41,face+.68,1.14,.081,.16);
      }
    }
    for (const side of [-1,1]) {
      const px=x+(width/2-.38)*side;
      const drain=new THREE.Mesh(new THREE.CylinderGeometry(.086,.086,height,14),steel);
      drain.position.set(px,height/2,face+.22);
      scene.add(drain);
      for(let y=1;y<height;y+=1.65)block(steel,px,y,face+.21,.24,.052,.38);
    }
  }
  building(-15.7,-13.64,8,7.35,sheet,3);
  building(15.7,-13.64,8,5.94,slate,7);
  building(-14,-27.7,12,6.4,slate,8);
  building(14,-27.7,12,8.2,sheet,2);
  building(0,-45.7,20,8.9,slate,4);
  for(const [material,items] of batches) {
    const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(),material,items.length);
    items.forEach((m,i)=>mesh.setMatrixAt(i,m));
    mesh.castShadow=mesh.receiveShadow=true;
    scene.add(mesh);
  }
  // Catenary drops and ceramic insulators along the service line.
  for(let i=0;i<4;i++) {
    const path=new THREE.CatmullRomCurve3(Array.from({length:17},(_,k)=>{
      const t=k/16;
      return new THREE.Vector3(-12+24*t,6.75-.92*t-(1.05+i*.19)*4*t*(1-t),-9.47+i*.17);
    }));
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(path,36,.019,7,false),steel));
  }
  for(const [x,z] of [[-13.7,-9.1],[17.7,-9.1],[10,-23.1]]) {
    const lamp=new THREE.PointLight(0xffb56a,25,9,2);
    lamp.position.set(x,3.24,z);
    scene.add(lamp);
  }
}
