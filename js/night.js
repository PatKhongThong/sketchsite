import * as THREE from 'three';

// Each sample corresponds to a pixel in the transparent Blender plate.
// Preserve the original field of view when displacing vertices along camera rays.
export async function addRefinery(scene) {
  const [samples,map]=await Promise.all([
    fetch('assets/terminal/relief.json').then(response=>response.json()),
    new THREE.TextureLoader().loadAsync('assets/terminal/refinery.png')
  ]);
  map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=8;
  const mesh=new THREE.PlaneGeometry(88,44,128,64);
  const pos=mesh.getAttribute('position');
  for(let i=0;i<pos.count;i++) {
    const depth=samples[i]/255*9;
    const ratio=1+depth/63;
    pos.setXYZ(i,pos.getX(i)*ratio,pos.getY(i)*ratio,-depth);
  }
  pos.needsUpdate=true;
  const painted=new THREE.MeshBasicMaterial({map,alphaTest:.42,fog:true,color:0x869cb5});
  for(const [x,z,yaw] of [[0,-49,0],[33,-7,-Math.PI/2],[-34,-16,Math.PI/2],[0,34,Math.PI]]) {
    const towers=new THREE.Mesh(mesh,painted);
    towers.position.set(x,11,z);
    towers.scale.y=.81;
    towers.rotation.y=yaw;
    scene.add(towers);
  }
}

export function lightYard(scene,floor) {
  // Continuous wetness drives albedo, microfacet roughness and the lamp reflections.
  floor.material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 yardWorld;\n'+shader.vertexShader.replace('#include <worldpos_vertex>',
      '#include <worldpos_vertex>\nyardWorld=(modelMatrix*vec4(transformed,1.)).xyz;');
    shader.fragmentShader=`
      varying vec3 yardWorld;
      float grain(vec2 v) {
        vec3 q=fract(vec3(v.xyx)*vec3(.1031,.11369,.13787));
        q+=dot(q,q.yzx+19.19);
        return fract((q.x+q.y)*q.z);
      }
      float field(vec2 q) {
        vec2 i=floor(q), f=fract(q); f=f*f*(3.-2.*f);
        return mix(mix(grain(i),grain(i+vec2(1,0)),f.x),
                   mix(grain(i+vec2(0,1)),grain(i+vec2(1)),f.x),f.y);
      }
    `+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      vec2 st=yardWorld.xz;
      float small=field(st*vec2(17.,41.));
      float puddle=smoothstep(.48,.63,field(st*.51)*.68+field(st*2.1)*.27+small*.09);
      roughnessFactor=mix(.32+.55*roughnessFactor+.10*small,.095+.13*roughnessFactor,puddle);
      diffuseColor.rgb*=mix(.92,.55,puddle);
      vec3 viewRay=reflect(normalize(yardWorld-cameraPosition),vec3(0.,1.,0.));
      vec2 ceiling=st+viewRay.xz*4.94/max(.055,viewRay.y);
      ceiling.y+=.6*(small-.5);
      float lane=abs(mod(ceiling.y-2.+8.,16.)-8.);
      float bar=abs(mod(ceiling.x+3.,6.)-3.);
      float shine=exp(-lane*lane*.65)*(1.-smoothstep(0.01,2.35,bar));
      vec3 tint=mix(vec3(.29,.5,.62),vec3(.58,.29,.11),step(12.,-ceiling.y));
      totalEmissiveRadiance+=tint*shine*(.016+.13*puddle)*step(abs(ceiling.x),21.);
    `);
  };
  const lampMaterial=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,
    uniforms:{tint:{value:new THREE.Color(0x7cdfff)}},
    vertexShader:`varying vec2 v;
      void main(){v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v; uniform vec3 tint;
      void main(){
        float a=pow(max(0.,1.-abs(v.x*2.-1.)),2.)*pow(v.y,2.);
        gl_FragColor=vec4(tint,.14*a);
      }`
  });
  const warm=lampMaterial.clone();
  warm.uniforms.tint.value.setHex(0xff758d);
  const shaft=new THREE.PlaneGeometry(1,4.84);
  const v=shaft.attributes.position;
  for(let i=0;i<v.count;i++) v.setX(i,v.getX(i)*(v.getY(i)>0?3.3:7.6));
  for (const z of [10,-6,-20,-36]) {
    for(const x of [-18,-12,-6,0,6,12,18]) {
      const cone=new THREE.Mesh(shaft,z<-12?warm:lampMaterial);
      cone.position.set(x,2.48,z);
      scene.add(cone);
    }
  }
  // Subtle suspended dust, rendered as a single batch.
  const points=new Float32Array(2400);
  for(let i=0;i<points.length;i+=3) {
    points[i]=Math.random()*42-21;
    points[i+1]=Math.random()*5;
    points[i+2]=Math.random()*64-41;
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.BufferAttribute(points,3));
  const dust=new THREE.Points(geo,new THREE.PointsMaterial({color:0xb9e8ff,size:.018,transparent:true,opacity:.36,depthWrite:false}));
  scene.add(dust);
  return t=>{
    dust.position.x=Math.sin(t*.28)*.54;
    dust.position.y=Math.sin(t*.49)*.16;
  };
}

// Coolant banks form two blind corners and leave a walkable outside lane.
export function addCoolantBanks(scene,colliders,hitMeshes,physics) {
  const alloy=new THREE.MeshStandardMaterial({color:0x586b78,roughness:.36,metalness:.71});
  const seal=new THREE.MeshStandardMaterial({color:0x172532,roughness:.56,metalness:.42});
  const light=new THREE.MeshStandardMaterial({color:0x89ffee,emissive:0x2bffd2,emissiveIntensity:1.8});
  const tank=new THREE.Group();
  function mount(geo,mat,x,y,z) {
    const obj=new THREE.Mesh(geo,mat);
    obj.position.set(x,y,z);
    obj.castShadow=obj.receiveShadow=true;
    tank.add(obj);
    return obj;
  }
  const profile=[[0,.12],[.8,.12],[1.08,.19],[1.22,.34],[1.25,.55],[1.25,2.83],
    [1.23,3.02],[1.14,3.18],[.94,3.35],[.57,3.5],[.29,3.53],[.29,3.68],[0,3.68]];
  mount(new THREE.LatheGeometry(profile.map(([x,y])=>new THREE.Vector2(x,y)),56),alloy,0,0,0);
  const hoop=new THREE.TorusGeometry(1.25,.043,8,52);
  for (const y of [.49,.88,2.54,2.85]) mount(hoop,seal,0,y,0).rotation.x=Math.PI/2;
  mount(new THREE.CylinderGeometry(1.257,1.257,.055,52),light,0,2.7,0);
  mount(new THREE.CylinderGeometry(1.17,1.21,.22,48),seal,0,.11,0);
  for(const side of [-1,1]) {
    const path=new THREE.CatmullRomCurve3([
      new THREE.Vector3(.2*side,3.48,0),new THREE.Vector3(.2*side,3.96,0),
      new THREE.Vector3(.59*side,4.21,0),new THREE.Vector3(2.3*side,4.24,0),
      new THREE.Vector3(2.8*side,4.24,-.48),new THREE.Vector3(2.8*side,4.24,-4)]);
    mount(new THREE.TubeGeometry(path,40,.13,16,false),seal,0,0,0);
  }
  for(const [x,z] of [[-15,1],[15,1],[-17,-18],[17,-18],[-11,-33],[11,-33]]) {
    const bank=tank.clone();
    bank.position.set(x,0,z);
    scene.add(bank);
    bank.traverse(obj=>{if(obj.isMesh)hitMeshes.push(obj);});
    // Overlapping slices approximate the circular footprint for navigation.
    for (const [w,d] of [[1.23,.49],[.94,.94],[.49,1.23]]) {
      const center=new THREE.Vector3(x,1.7,z);
      const half=new THREE.Vector3(w,1.7,d);
      colliders.push(new THREE.Box3(center.clone().sub(half),center.clone().add(half)));
      if (physics.ready) physics.createStaticBox(center,half);
    }
  }
}
