import * as THREE from 'three';

const damp = THREE.MathUtils.damp;

export class Sentinel {
  constructor(root,role) {
    this.root = root;
    this.joints = {};
    root.traverse(o => { this.joints[o.name]=o; });
    this.time = Math.random()*6;
    this.phase = 0;
    this.speed = this.aim = this.duck = this.recoil = 0;
    this.legs = ['left','right'].map(side=>['hip','knee','ankle'].map(j=>this.joints[side+'_'+j]));
    const {spine,left_shoulder,right_shoulder}=this.joints;
    if (role==='juggernaut') {
      spine.scale.set(1.12,1,1.09);
      left_shoulder.scale.x=right_shoulder.scale.x=1.13;
    } else if (role==='rusher') spine.scale.set(.89,1,.93);
  }

  update(e,dt,travel,dx,dz,playerY) {
    const j = this.joints;
    const awake = e.alert>0;
    const stunned = e.stunTimer>0;
    this.time+=dt;
    this.speed=damp(this.speed,Math.min(1,travel/Math.max(.001,dt)/3.4),13,dt);
    this.phase+=travel*4.75;
    this.aim=damp(this.aim,awake && e.sees && !stunned ? 1 : 0,9,dt);
    this.duck=damp(this.duck,stunned ? 1 : awake && e.blocked ? .48 : 0,6,dt);
    this.recoil*=Math.exp(-17*dt);
    const breath=Math.sin(this.time*2.6);
    const stride=Math.sin(this.phase)*this.speed;
    const bend=.54*this.duck;
    j.hips.position.y=.925-.12*this.duck+.019*Math.abs(stride);
    j.hips.rotation.y=.11*stride;
    this.legs.forEach(([hip,knee,foot],i)=>{
      const lift=Math.max(0,Math.cos(this.phase+i*Math.PI))*this.speed;
      hip.rotation.x=bend+.51*stride*(i?-1:1)+lift*.36;
      knee.rotation.x=-bend*2-lift*.79;
      foot.rotation.x=-hip.rotation.x-knee.rotation.x+.19*lift;
    });
    const tilt=Math.atan2(playerY-e.root.position.y-1.48*e.baseScale,Math.hypot(dx,dz));
    j.spine.rotation.set(-.08*this.speed-.31*this.duck+.014*breath+.19*this.recoil+tilt*this.aim*.55,
      -.09*stride,-.065*stride+.08*e.flashTimer);
    j.head.rotation.set(.03*breath+tilt*this.aim*.45-.5*this.duck,
      awake ? .06*stride : .54*Math.sin(this.time*1.48),stunned ? .19 : 0);
    const low=.49*(1-this.aim)+.54*this.duck;
    j.left_shoulder.rotation.x=j.right_shoulder.rotation.x=-low*.54+.04*stride;
    j.right_elbow.rotation.x=j.left_elbow.rotation.x=-low*.46+.05*this.recoil;
    // Brief radio check when investigating a sound with no visual contact.
    const radio=awake && !e.sees ? Math.max(0,1-Math.abs(e.alert-4.3)*1.6) : 0;
    this.signal=damp(this.signal || 0,radio,12,dt);
    j.left_shoulder.rotation.x+=this.signal*.45;
    j.left_elbow.rotation.x+=this.signal*1.45;
    j.left_elbow.rotation.z=this.signal*.44;
    j.head.rotation.z+=this.signal*.12;
  }

  collapse(t) {
    const j=this.joints;
    const kneel=THREE.MathUtils.smoothstep(t,0,.61);
    const fold=THREE.MathUtils.smoothstep(t,.31,1);
    j.hips.position.y=.925-.45*kneel-.29*fold;
    j.spine.rotation.x=.18*Math.sin(t*Math.PI*2)-1.38*fold;
    j.spine.rotation.z=-.33*fold;
    j.head.rotation.x=-.44*kneel;
    j.right_shoulder.rotation.x=-.88*kneel;
    j.left_shoulder.rotation.x=-.9*kneel;
    for (const [hip,knee,ankle] of this.legs) {
      hip.rotation.x=1.28*kneel-.52*fold;
      knee.rotation.x=-2.18*kneel;
      ankle.rotation.x=.8*kneel;
    }
  }
}
