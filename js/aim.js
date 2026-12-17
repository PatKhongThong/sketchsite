import * as THREE from 'three';

const center = new THREE.Vector2(0,0);

// The camera's optical axis defines the hit. The muzzle only anchors effects.
export function sightRay(raycaster,camera) {
  camera.updateWorldMatrix(true,false);
  raycaster.setFromCamera(center,camera);
  return raycaster.ray.direction;
}

// Opposite pairs in camera space keep the pattern centered, even during lean.
export function pelletDirection(axis,right,up,index,count,spread,phase) {
  const direction=axis.clone();
  if (count<=1 || (count%2 && index===count-1)) return direction;
  const pair=Math.floor(index/2);
  const pairs=Math.floor(count/2);
  const angle=phase+pair*Math.PI/pairs;
  const radius=(index%2 ? -1 : 1)*spread*.5*Math.sqrt((pair+.5)/pairs);
  return direction.addScaledVector(right,radius*Math.cos(angle))
    .addScaledVector(up,radius*Math.sin(angle)).normalize();
}
