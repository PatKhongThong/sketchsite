import * as THREE from 'three';

const standard = {id:'stock',label:'Standard',note:'Balanced handling',length:0,noise:31};
const hush = {id:'hush',label:'Hush',note:'Quiet shots · slower aim',length:0.14,noise:6,ads:0.89,quiet:true};
const brake = {id:'brake',label:'Brake',note:'Less kick · louder report',length:0.064,noise:44,kick:0.68};
const drift = {id:'drift',label:'Drift',note:'Faster aim · wider hip spread',length:0.038,noise:24,ads:1.26,spread:1.27};
const focus = {id:'focus',label:'Focus',note:'Tighter spread · slower aim',length:0.096,noise:30,ads:0.91,spread:0.59};
const integrated = {id:'stock',label:'Integral',note:'Quiet factory barrel',length:0,noise:7,quiet:true};

export function configureArmory(configs,options) {
  for (const compact of [true,false]) {
    const id = compact ? 'wisp' : 'rook';
    configs[id] = {
      ...configs.ak47, id, name:compact ? 'WISP / 9' : 'ROOK / 12',
      modelPath:'assets/models/'+id+'.glb',
      caliber:compact ? 'PDW   /   FULL AUTO' : 'MARKSMAN   /   SEMI AUTO',
      automatic:compact, rpm:compact ? 960 : 350, damage:compact ? 28 : 68,
      reloadTime:compact ? 1.28 : 1.72, magSize:compact ? 32 : 14,
      recoilPitch:compact ? 0.014 : 0.047, recoilYaw:compact ? 0.006 : 0.011,
      kickBack:compact ? 0.016 : 0.046,
      hipPos:new THREE.Vector3(0.21,-0.195,compact ? -0.32 : -0.41),
      adsPos:new THREE.Vector3(0,-0.079,-0.285),
      muzzleLocal:new THREE.Vector3(0,0.019,compact ? -0.294 : -0.466),
      mounts:{
        optic:new THREE.Vector3(0,0.079,-0.095),
        grip:new THREE.Vector3(0,-0.016,compact ? -0.20 : -0.28),
        rail:new THREE.Vector3(0.026,0.017,compact ? -0.206 : -0.34)
      }
    };
    options[id] = {...options.ak47,
      optic:options.scar.optic.filter(o=>o.id!=='clean').sort((a,b)=>
        Number(b.id===(compact?'reddot':'acog'))-Number(a.id===(compact?'reddot':'acog'))),
      underbarrel:[{id:'none',label:'Standard'},...options.ak47.underbarrel.slice(1)]};
  }
  for (const [id,cfg] of Object.entries(configs)) {
    options[id].barrel = cfg.suppressed
      ? [integrated,{...focus,quiet:true,noise:8,note:'Quiet · tighter spread'}]
      : id==='wisp' ? [hush,standard,brake,drift]
      : id==='m4' ? [standard,focus,brake]
      : [standard,hush,brake,drift,focus];
  }
}

const shell = new THREE.MeshStandardMaterial({color:0x222933,metalness:0.63,roughness:0.39});
const rim = new THREE.MeshStandardMaterial({color:0x53606a,metalness:0.78,roughness:0.29});
const bore = new THREE.MeshBasicMaterial({color:0x05070c});
const accent = new THREE.MeshBasicMaterial({color:0x50ffcc});

export function buildBarrel(cfg,mod) {
  const group = new THREE.Group();
  group.position.copy(cfg.muzzleLocal);
  if (!mod.length) return group;
  const radius = mod.quiet ? 0.023 : mod.id==='drift' ? 0.015 : 0.019;
  function sleeve(r,from,to,material) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r,r,to-from,32),material);
    mesh.rotation.x = Math.PI/2;
    mesh.position.z = -(from+to)/2;
    group.add(mesh);
  }
  sleeve(radius,-0.014,mod.length,shell);
  sleeve(radius*1.08,-0.012,0.004,rim);
  sleeve(radius*1.02,0.006,0.009,accent);
  const ribs = mod.id==='brake' ? 4 : mod.quiet ? 8 : 2;
  for (let i=0; i<ribs; i++) {
    const z = 0.013+(mod.length-0.023)*i/ribs;
    sleeve(radius*1.035,z,z+0.002,mod.id==='brake' ? bore : rim);
  }
  sleeve(radius*0.63,mod.length,mod.length+0.0005,bore);
  return group;
}
