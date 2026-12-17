import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const smooth = THREE.MathUtils.smoothstep;

export class PulseSequence {
  constructor(scene,camera,player,weapons,enemies,sound,cover,onFinish) {
    Object.assign(this,{scene,camera,player,weapons,enemies,sound,cover,onFinish});
    this.ray=new THREE.Raycaster();
    this.prompt=document.getElementById('silent-action');
    this.active=null;
    this.light=new THREE.PointLight(0x52ffda,0,1.4,1.6);
    scene.add(this.light);
  }

  async load() {
    this.hand=(await new GLTFLoader().loadAsync('assets/models/gauntlet.glb')).scene;
    this.hand.visible=false;
    this.scene.add(this.hand);
  }

  candidate() {
    const {player,camera}=this;
    if (!this.hand || !player.grounded || player.slideTimer>0 || this.weapons.isReloading) return null;
    let nearest=null, distance=2.15;
    const aim=camera.getWorldDirection(new THREE.Vector3()).setY(0).normalize();
    for (const e of this.enemies.enemies) {
      if (e.alert>0 && e.stunTimer<=0) continue;
      const to=e.root.position.clone().sub(player.position).setY(0);
      const range=to.length();
      if (range>distance || range<.26 || aim.dot(to.normalize())<.54) continue;
      const yaw=e.root.rotation.y;
      if (e.stunTimer<=0 && -Math.sin(yaw)*to.x-Math.cos(yaw)*to.z<.47) continue;
      const delta=e.root.position.clone().addScaledVector(THREE.Object3D.DEFAULT_UP,1.28*e.baseScale).sub(camera.position);
      this.ray.far=delta.length();
      this.ray.set(camera.position,delta.normalize());
      if (this.ray.intersectObjects(this.cover,false).length) continue;
      distance=range;
      nearest=e;
    }
    return nearest;
  }

  start() {
    const enemy=this.candidate();
    if (!enemy) return false;
    const {camera,player}=this;
    const offset=camera.position.clone().sub(enemy.root.position).setY(0).normalize();
    this.active={enemy,offset,time:0,start:camera.position.clone(),rotation:camera.quaternion.clone(),fov:camera.fov};
    this.enemies.retire(enemy);
    player.velocity.set(0,0,0);
    player.inSequence=true;
    this.weapons.holder.visible=false;
    this.weapons.flashlight.intensity=0;
    this.prompt.hidden=true;
    document.body.classList.add('cinematic');
    return true;
  }

  tick(dt) {
    const a=this.active;
    const {camera,hand,light}=this;
    a.time+=dt;
    const t=Math.min(1,a.time/1.38);
    const enter=smooth(t,0,.32), leave=smooth(t,.69,1), weight=enter*(1-leave);
    const fall=smooth(t,.38,.94);
    const e=a.enemy, root=e.root, scale=e.baseScale;
    const side=new THREE.Vector3(a.offset.z,0,-a.offset.x);
    const focus=root.position.clone().addScaledVector(THREE.Object3D.DEFAULT_UP,scale*(1.35-.92*fall));
    const close=root.position.clone().addScaledVector(a.offset,.86).addScaledVector(side,.15);
    close.y=1.47*scale-.42*fall;
    camera.position.lerpVectors(a.start,close,weight);
    camera.lookAt(focus);
    camera.rotateZ(weight*(-.065+.105*fall));
    camera.quaternion.slerp(a.rotation,1-weight);
    camera.fov=THREE.MathUtils.lerp(a.fov,59,weight);
    camera.updateProjectionMatrix();
    const reach=smooth(t,.1,.37)*(1-smooth(t,.43,.65));
    const contact=focus.clone().addScaledVector(a.offset,.37*scale);
    const wrist=camera.position.clone().addScaledVector(side,-.29);
    wrist.y-=.46;
    hand.position.lerpVectors(wrist,contact,reach);
    hand.quaternion.copy(camera.quaternion);
    hand.rotateY(-.24*(1-reach));
    hand.rotateX(.32*(1-reach));
    hand.visible=t>.08 && t<.64;
    light.position.copy(contact);
    light.intensity=2.6*Math.exp(-Math.pow((t-.39)/.046,2));
    if (t>=.36 && !a.pulse) {
      a.pulse=true;
      this.sound.playPulse();
    }
    if (t>.38) e.rig.collapse(fall);
    if (t>=1) {
      this.enemies.disabled.push({root,life:5});
      this.active=null;
      this.player.inSequence=false;
      this.weapons.holder.visible=true;
      this.weapons.adsFactor=0;
      this.weapons.drawAnim=.8;
      light.intensity=0;
      document.body.classList.remove('cinematic');
      this.onFinish({role:e.role,pos:root.position.clone(),takedown:true});
    }
  }
}
