import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';

const loader=new THREE.TextureLoader();
const maps=new Map();
function surface(id) {
  if (!maps.has(id)) {
    const get=channel=>{
      const t=loader.load('assets/surfaces/'+id+'_'+channel+'.jpg');
      t.wrapS=t.wrapT=THREE.RepeatWrapping;
      t.anisotropy=8;
      if (channel==='Diffuse') t.colorSpace=THREE.SRGBColorSpace;
      return t;
    };
    maps.set(id,{map:get('Diffuse'),roughnessMap:get('Rough'),normalMap:get('nor_gl')});
  }
  return maps.get(id);
}

// The original GLBs have no UVs. Project each triangle in model space, keeping
// texel density constant across adjacent pieces and across reload animations.
function project(mesh,period) {
  let g=mesh.geometry;
  if (g.userData.projected) return;
  if (g.index) mesh.geometry=g=g.toNonIndexed();
  const p=g.attributes.position;
  const uv=new Float32Array(p.count*2);
  const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();
  for(let i=0;i<p.count;i+=3) {
    a.fromBufferAttribute(p,i);
    b.fromBufferAttribute(p,i+1).sub(a);
    c.fromBufferAttribute(p,i+2).sub(a);
    b.cross(c);
    const x=Math.abs(b.x),y=Math.abs(b.y),z=Math.abs(b.z);
    for(let j=i;j<i+3;j++) {
      uv[j*2]=(x>y && x>z ? p.getZ(j) : p.getX(j))/period;
      uv[j*2+1]=(y>x && y>z ? p.getZ(j) : p.getY(j))/period;
    }
  }
  g.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  g.userData.projected=true;
}

const treated=new WeakSet();
export function finishModel(root,close=false) {
  root.traverse(obj=>{
    if (!obj.isMesh) return;
    const m=obj.material;
    if (!m.isMeshStandardMaterial || m.transparent || m.emissive.getHex()!==0) return;
    const name=m.name.toLowerCase();
    const concrete=name.includes('concrete');
    const textile=/weave|leather|ripstop|sandbag|nylon|glove/.test(name);
    if (!concrete && !textile && m.metalness<.24 && !/rubber|polymer|resin|seal|crate|alloy|basalt/.test(name)) return;
    const id=concrete?'cast':textile?'weave':'metal';
    project(obj,concrete ? 3.95 : textile ? .32 : close ? .24 : 1.6);
    if (treated.has(m)) return;
    treated.add(m);
    const detail=surface(id);
    m.normalMap=detail.normalMap;
    m.normalScale.setScalar(concrete?.84:textile?.48:close?.17:.37);
    m.roughnessMap=detail.roughnessMap;
    m.roughness=concrete?1:textile?.98:Math.min(.98,m.roughness+.28);
    if (concrete) {
      m.map=detail.map;
      m.color.setHex(name==='wall_concrete'?0xb4bec0:0xe4dcc7);
    } else if (textile) {
      m.map=detail.map;
      m.color.multiplyScalar(2.4);
    } else {
      m.map=detail.map;
      m.color.multiplyScalar(1.5);
    }
    if (!concrete) {
      // Preserve the paint hue while letting the scan introduce grain and wear.
      m.onBeforeCompile=shader=>{
        shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
          vec3 pigment=texture2D(map,vMapUv).rgb;
          float wear=dot(pigment,vec3(.2126,.7152,.0722));
          diffuseColor.rgb*=.56+1.28*wear;
        `);
      };
    }
    m.needsUpdate=true;
  });
}

export function asphalt() {
  const maps=surface('paving');
  for (const t of Object.values(maps)) t.repeat.set(15,100/6);
  return new THREE.MeshStandardMaterial({...maps,color:0xb9c2c6,roughness:.95,
    normalScale:new THREE.Vector2(.78,.78),metalness:.015});
}

export function industrialLight(scene,pmrem) {
  new RGBELoader().load('assets/surfaces/sky_hdri.hdr',hdr=>{
    const env=pmrem.fromEquirectangular(hdr);
    scene.environment=env.texture;
    scene.environmentIntensity=.56;
    scene.environmentRotation.y=-.85;
    hdr.dispose();
  });
}

// Thin contact shading grounds the characters even outside the shadow frustum.
const canvas=document.createElement('canvas');
canvas.width=canvas.height=128;
const ctx=canvas.getContext('2d');
const fade=ctx.createRadialGradient(64,64,0,64,64,64);
fade.addColorStop(0,'rgba(0,0,0,.82)');
fade.addColorStop(.43,'rgba(0,0,0,.43)');
fade.addColorStop(1,'rgba(0,0,0,0)');
ctx.fillStyle=fade;
ctx.fillRect(0,0,128,128);
const contactMaterial=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(canvas),depthWrite:false,transparent:true});
const plane=new THREE.PlaneGeometry(1,1);
export function contact(parent,width,depth) {
  const shadow=new THREE.Mesh(plane,contactMaterial);
  shadow.rotation.x=-Math.PI/2;
  shadow.position.y=.007;
  shadow.scale.set(width,depth,1);
  parent.add(shadow);
  return shadow;
}
