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
  const paint = new THREE.MeshStandardMaterial({ color: 0x716651, roughness: 0.86,transparent:true,opacity:.45 });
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
  const skyline = new THREE.InstancedMesh(line, new THREE.MeshStandardMaterial({color:0x162236}), 36);
  for (let i=0; i<36; i++) {
    const h = 4 + (i*17 % 7);
    const x = i<12 ? -44+i*8 : i<24 ? -36 : 36;
    const z = i<12 ? -55 : -49+(i%12)*8;
    skyline.setMatrixAt(i,new THREE.Matrix4().makeScale(7.6,h,7.6).setPosition(x,h/2,z));
  }
  scene.add(skyline);
  // Lit windows and edge lighting share geometry and use two draw calls.
  const windows = new THREE.InstancedMesh(line,new THREE.MeshBasicMaterial({color:0x88beee}),36*8);
  const beacons = new THREE.InstancedMesh(line,new THREE.MeshBasicMaterial({color:0xff395a}),36);
  const transform = new THREE.Matrix4();
  for (let i=0;i<36;i++) {
    skyline.getMatrixAt(i,transform);
    const x = transform.elements[12], z = transform.elements[14], h = transform.elements[5];
    beacons.setMatrixAt(i,new THREE.Matrix4().makeScale(0.15,0.32,0.15).setPosition(x,h+0.15,z));
    for (let j=0;j<8;j++) {
      const offset = -2.6+(j*7+i*3)%13*0.41;
      const px = i<12 ? x+offset : x-Math.sign(x)*3.83;
      const pz = i<12 ? z+3.83 : z+offset;
      windows.setMatrixAt(i*8+j,new THREE.Matrix4().makeScale(i<12?0.62:0.04,0.24,i<12?0.04:0.62)
        .setPosition(px,h-1-(j%4)*1.12,pz));
    }
  }
  scene.add(windows,beacons);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(108,40,18),new THREE.ShaderMaterial({
    side:THREE.BackSide, depthWrite:false,
    vertexShader:`varying vec3 dir;
      void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 dir;
      void main(){
        vec3 n=normalize(dir);
        vec3 c=mix(vec3(.045,.105,.15),vec3(.002,.005,.021),smoothstep(.0,.55,n.y));
        float d=distance(n,normalize(vec3(.52,.46,-1.)));
        c+=vec3(.5,.82,1.)*(.14*exp(-d*9.)+1.4*(1.-smoothstep(.041,.043,d)));
        gl_FragColor=vec4(c,1.);
      }`
  }));
  sky.renderOrder=-1;
  scene.add(sky);
}

export function createStudio(camera) {
  const canvas = document.createElement('canvas');
  canvas.width = 1600;
  canvas.height = 900;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(800,410,0,800,410,880);
  gradient.addColorStop(0,'#283f48');
  gradient.addColorStop(0.62,'#0d1a25');
  gradient.addColorStop(1,'#05090f');
  ctx.fillStyle = gradient;
  ctx.fillRect(0,0,1600,900);
  ctx.fillStyle = '#a9fff01c';
  for(let x=0;x<1600;x+=32) for(let y=0;y<900;y+=32) ctx.fillRect(x,y,2,2);
  ctx.save();
  ctx.translate(800,450);
  ctx.transform(1,0,-0.32,1,0,0);
  ctx.fillStyle = '#8affef08';
  for (let i=-1;i<2;i++) ctx.fillRect(i*119-43,-269,86,538);
  ctx.restore();
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const back = new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map, fog:false}));
  back.position.z = -4;
  back.layers.set(1);
  camera.add(back);
  const light = new THREE.PointLight(0xc2faff,1.65,3);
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
