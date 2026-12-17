import * as THREE from 'three';
import {finishModel} from './surfaces.js';

const smooth=THREE.MathUtils.smoothstep;
const back=new THREE.Vector3(0,0,1);
const magazineZ={wisp:.132,rook:.132,ak47:.158,scar:.163,mp5sd:.13,p90:.14,awp:.135,m4:.22};

// Hand anchors are weapon-local. Sleeve ends stay in camera space so they follow
// the shoulders while the wrist follows the animated magazine.
export class ViewHands {
  constructor(holder) {
    this.holder=holder;
    this.group=new THREE.Group();
    holder.add(this.group);
    this.group.visible=false;
    this.end=new THREE.Vector3();
    this.dir=new THREE.Vector3();
    this.mag=new THREE.Vector3();
  }

  async load(loader) {
    const [glove,sleeve]=await Promise.all(['support_glove','field_sleeve'].map(id=>
      loader.loadAsync('assets/models/'+id+'.glb').then(asset=>asset.scene)));
    finishModel(glove,true);
    finishModel(sleeve,true);
    this.arms=[-1,1].map(side=>{
      const hand=glove.clone(), forearm=sleeve.clone();
      hand.scale.set(-side*.86,.86,.86);
      this.group.add(hand,forearm);
      return {hand,forearm,side};
    });
  }

  pose(w,progress,drop,ads) {
    if (!this.arms) return;
    this.group.visible=w.root.visible;
    if (!this.group.visible) return;
    const pistol=w.cfg.slot==='secondary';
    const grip=w.cfg.mounts.grip;
    const reach=smooth(progress,0,.22)*(1-smooth(progress,.71,.94));
    const roll=Math.sin(progress*Math.PI);
    this.mag.set(-.048,-(pistol?.086:.109)-drop*.24,-(pistol?.018:magazineZ[w.cfg.id] || .14)+.081);
    for (const {hand,forearm,side} of this.arms) {
      const left=side<0;
      if (left) {
        hand.position.set(pistol?-.054:-.046,pistol?-.085:grip.y-.051,pistol?.052:grip.z+.084);
        hand.position.lerp(this.mag,reach);
        hand.position.x-=.042*roll;
        hand.rotation.set(.09+roll*.12,-.19,-.87-.44*reach);
      } else {
        hand.position.set(.042,-.076,.078);
        hand.rotation.set(.02,.14,1.18);
      }
      this.end.set(side*(.29-.08*ads),-.36,.015).sub(this.holder.position);
      this.end.applyQuaternion(this.holder.quaternion.clone().invert());
      this.dir.subVectors(this.end,hand.position);
      forearm.position.copy(hand.position);
      forearm.scale.set(.96,.96,Math.max(.35,this.dir.length()/.35));
      forearm.quaternion.setFromUnitVectors(back,this.dir.normalize());
    }
  }
}
