import * as THREE from 'three';

// One shared bridge model, with a different painted identifier for each lane.
export function buildYard(scene, bridge) {
  const sectors = [
    [10, '01', 'RECEIVING', '#62dccc'],
    [-6, '02', 'TRANSFER', '#ff8044'],
    [-20, '03', 'FOUNDRY', '#ffc150'],
    [-36, '04', 'DISPATCH', '#78b9ff']
  ];
  bridge.traverse(child => {
    if (child.isMesh) child.castShadow = child.receiveShadow = true;
  });
  const plate = new THREE.PlaneGeometry(5.6, 1.4);
  const line = new THREE.BoxGeometry(1, 1, 1);
  const paint = new THREE.MeshStandardMaterial({ color: 0xd3b473, roughness: 0.86 });
  const markings = new THREE.InstancedMesh(line, paint, 2 * 30 + 4 * 2);
  let index = 0;
  function stripe(x,z,width,length) {
    markings.setMatrixAt(index++, new THREE.Matrix4().makeScale(width,0.003,length).setPosition(x,0.002,z));
  }
  for (const side of [-1,1]) {
    for (let i=0; i<30; i++) stripe(side*2.25,18-i*2,0.105,1.26);
  }
  for (const [z,number,name,color] of sectors) {
    const truss = bridge.clone();
    truss.position.z = z;
    scene.add(truss);
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#11191e';
    ctx.fillRect(0,0,1024,256);
    ctx.fillStyle = color;
    ctx.fillRect(0,0,260,256);
    ctx.fillStyle = '#10181b';
    ctx.font = '900 178px Arial';
    ctx.fillText(number,30,192);
    ctx.fillStyle = color;
    ctx.font = 'bold 34px monospace';
    ctx.fillText('YARD   /   NORTH TERMINAL',310,76);
    ctx.fillStyle = '#f4f2e9';
    ctx.font = '900 105px Arial';
    ctx.fillText(name,304,195,684);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    const sign = new THREE.MeshBasicMaterial({map});
    for (const side of [-1,1]) {
      const panel = new THREE.Mesh(plate,sign);
      panel.position.set(0,6,z+side*0.91);
      panel.rotation.y = side === 1 ? 0 : Math.PI;
      scene.add(panel);
      stripe(11*side,z,21,0.11);
    }
  }
  scene.add(markings);
  // Distant industrial silhouette. All buildings sit outside the play area.
  const skyline = new THREE.InstancedMesh(line, new THREE.MeshStandardMaterial({color:0x384955}), 36);
  for (let i=0; i<36; i++) {
    const h = 6 + (i*17 % 13);
    const x = i<12 ? -44+i*8 : i<24 ? -36 : 36;
    const z = i<12 ? -55 : -49+(i%12)*8;
    skyline.setMatrixAt(i,new THREE.Matrix4().makeScale(7.6,h,7.6).setPosition(x,h/2,z));
  }
  scene.add(skyline);
}

export function createStudio(camera) {
  const canvas = document.createElement('canvas');
  canvas.width = 1600;
  canvas.height = 900;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(800,410,0,800,410,880);
  gradient.addColorStop(0,'#526468');
  gradient.addColorStop(0.62,'#203038');
  gradient.addColorStop(1,'#0b1116');
  ctx.fillStyle = gradient;
  ctx.fillRect(0,0,1600,900);
  ctx.fillStyle = '#ffffff20';
  for(let x=0;x<1600;x+=32) for(let y=0;y<900;y+=32) ctx.fillRect(x,y,2,2);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const back = new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map, fog:false}));
  back.position.z = -4;
  back.layers.set(1);
  camera.add(back);
  const light = new THREE.PointLight(0xffebcf,1.2,3);
  light.position.set(-0.45,0.65,-0.25);
  light.layers.set(1);
  camera.add(light);
  let previousAspect = 0;
  return (enabled) => {
    camera.layers.set(enabled ? 1 : 0);
    if (enabled && camera.aspect !== previousAspect) {
      previousAspect = camera.aspect;
      const height = 8 * Math.tan(THREE.MathUtils.degToRad(camera.fov/2));
      back.scale.set(height*camera.aspect*1.01,height*1.01,1);
    }
  };
}
