export const LAYER_NON_MOVING = 0;
export const LAYER_MOVING = 1;
const NUM_OBJECT_LAYERS = 2;

export class JoltPhysicsWorld {
  constructor() {
    this.Jolt = null;
    this.joltInterface = null;
    this.physicsSystem = null;
    this.bodyInterface = null;
    this.dynamicBodies = [];
    this.ready = false;
  }

  async init() {
    try {
      await Promise.race([
        this._init(),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Jolt init timed out')), 8000))
      ]);
    } catch (err) {
      console.warn('[physics] Jolt unavailable, falling back to lightweight physics:', err);
      this.ready = false;
    }
  }

  async _init() {
    const mod = await import('./vendor/jolt/jolt-physics.wasm.js');
    const initJolt = mod.default || mod;
    this.Jolt = await initJolt({
      locateFile: (path) => `./js/vendor/jolt/${path}`
    });

    const Jolt = this.Jolt;
    const settings = new Jolt.JoltSettings();
    settings.mMaxBodies = 2048;
    settings.mMaxBodyPairs = 4096;
    settings.mMaxContactConstraints = 2048;

    const objectFilter = new Jolt.ObjectLayerPairFilterTable(NUM_OBJECT_LAYERS);
    objectFilter.EnableCollision(LAYER_NON_MOVING, LAYER_MOVING);
    objectFilter.EnableCollision(LAYER_MOVING, LAYER_MOVING);

    const bpInterface = new Jolt.BroadPhaseLayerInterfaceTable(NUM_OBJECT_LAYERS, 2);
    bpInterface.MapObjectToBroadPhaseLayer(LAYER_NON_MOVING, new Jolt.BroadPhaseLayer(0));
    bpInterface.MapObjectToBroadPhaseLayer(LAYER_MOVING, new Jolt.BroadPhaseLayer(1));

    settings.mObjectLayerPairFilter = objectFilter;
    settings.mBroadPhaseLayerInterface = bpInterface;
    settings.mObjectVsBroadPhaseLayerFilter = new Jolt.ObjectVsBroadPhaseLayerFilterTable(
      bpInterface,
      2,
      objectFilter,
      NUM_OBJECT_LAYERS
    );

    this.joltInterface = new Jolt.JoltInterface(settings);
    Jolt.destroy(settings);

    this.physicsSystem = this.joltInterface.GetPhysicsSystem();
    this.bodyInterface = this.physicsSystem.GetBodyInterface();
    this.physicsSystem.SetGravity(new Jolt.Vec3(0, -18.0, 0));

    // Static ground slab
    this.createStaticBox({ x: 0, y: -0.5, z: 0 }, { x: 60, y: 0.5, z: 60 });

    // Smoke test: if any Jolt call below throws, init() catches it and the game
    // falls back to the lightweight non-Jolt animations instead of breaking mid-fight.
    const fakeMesh = {
      quaternion: { set() {} },
      position: { set() {} },
      translateY() {}
    };
    const probe = this.createDynamicBox(
      fakeMesh,
      { x: 0.1, y: 0.1, z: 0.1 },
      { x: 0, y: 5, z: 0 },
      { x: 0, y: 0, z: 0 },
      { x: 0, y: 0, z: 0 },
      { mass: 1 }
    );
    this._step(1 / 60, null);
    this.removeEntry(probe, null);
    this.ready = true;
  }

  createStaticBox(center, halfExtents, rotY = 0) {
    if (!this.ready && !this.bodyInterface) return null;
    const Jolt = this.Jolt;
    const shape = new Jolt.BoxShape(new Jolt.Vec3(halfExtents.x, halfExtents.y, halfExtents.z), 0.02);
    const pos = new Jolt.RVec3(center.x, center.y, center.z);
    const quat = Jolt.Quat.prototype.sRotation(new Jolt.Vec3(0, 1, 0), rotY);
    const creation = new Jolt.BodyCreationSettings(
      shape,
      pos,
      quat,
      Jolt.EMotionType_Static,
      LAYER_NON_MOVING
    );
    const body = this.bodyInterface.CreateBody(creation);
    this.bodyInterface.AddBody(body.GetID(), Jolt.EActivation_DontActivate);
    Jolt.destroy(creation);
    return body;
  }

  createDynamicBox(mesh, halfExtents, pos, linVel = { x: 0, y: 0, z: 0 }, angVel = { x: 0, y: 0, z: 0 }, opts = {}) {
    const Jolt = this.Jolt;
    const shape = new Jolt.BoxShape(new Jolt.Vec3(halfExtents.x, halfExtents.y, halfExtents.z), Math.min(0.01, halfExtents.x/2, halfExtents.y/2, halfExtents.z/2));
    const rpos = new Jolt.RVec3(pos.x, pos.y, pos.z);
    const quat = opts.quat
      ? new Jolt.Quat(opts.quat.x, opts.quat.y, opts.quat.z, opts.quat.w)
      : Jolt.Quat.prototype.sIdentity();

    const creation = new Jolt.BodyCreationSettings(
      shape,
      rpos,
      quat,
      Jolt.EMotionType_Dynamic,
      LAYER_MOVING
    );
    creation.mRestitution = opts.restitution ?? 0.35;
    creation.mFriction = opts.friction ?? 0.55;
    creation.mLinearDamping = opts.linearDamping ?? 0.08;
    creation.mAngularDamping = opts.angularDamping ?? 0.12;
    if (opts.mass) {
      creation.mOverrideMassProperties = Jolt.EOverrideMassProperties_CalculateInertia;
      creation.mMassPropertiesOverride.mMass = opts.mass;
    }

    const body = this.bodyInterface.CreateBody(creation);
    const id = body.GetID();
    this.bodyInterface.AddBody(id, Jolt.EActivation_Activate);
    this.bodyInterface.SetLinearVelocity(id, new Jolt.Vec3(linVel.x, linVel.y, linVel.z));
    this.bodyInterface.SetAngularVelocity(id, new Jolt.Vec3(angVel.x, angVel.y, angVel.z));
    Jolt.destroy(creation);

    const entry = {
      body,
      id,
      mesh,
      offset: opts.meshOffset || { x: 0, y: 0, z: 0 },
      mass: opts.mass ?? 1,
      life: opts.life ?? null
    };
    this.dynamicBodies.push(entry);
    return entry;
  }

  createDynamicSphere(mesh, radius, pos, linVel = { x: 0, y: 0, z: 0 }, opts = {}) {
    const Jolt = this.Jolt;
    const shape = new Jolt.SphereShape(radius);
    const rpos = new Jolt.RVec3(pos.x, pos.y, pos.z);
    const creation = new Jolt.BodyCreationSettings(
      shape,
      rpos,
      Jolt.Quat.prototype.sIdentity(),
      Jolt.EMotionType_Dynamic,
      LAYER_MOVING
    );
    creation.mRestitution = opts.restitution ?? 0.5;
    creation.mFriction = opts.friction ?? 0.5;
    if (opts.mass) {
      creation.mOverrideMassProperties = Jolt.EOverrideMassProperties_CalculateInertia;
      creation.mMassPropertiesOverride.mMass = opts.mass;
    }

    const body = this.bodyInterface.CreateBody(creation);
    const id = body.GetID();
    this.bodyInterface.AddBody(id, Jolt.EActivation_Activate);
    this.bodyInterface.SetLinearVelocity(id, new Jolt.Vec3(linVel.x, linVel.y, linVel.z));
    Jolt.destroy(creation);

    const entry = {
      body,
      id,
      mesh,
      offset: { x: 0, y: 0, z: 0 },
      mass: opts.mass ?? 1,
      life: opts.life ?? null
    };
    this.dynamicBodies.push(entry);
    return entry;
  }

  applyImpulse(entry, impulse, point = null) {
    if (!entry || !this.bodyInterface) return;
    const Jolt = this.Jolt;
    this.bodyInterface.ActivateBody(entry.id);
    const imp = new Jolt.Vec3(impulse.x, impulse.y, impulse.z);
    if (point) {
      const at = new Jolt.RVec3(point.x, point.y, point.z);
      this.bodyInterface.AddImpulse(entry.id, imp, at);
      Jolt.destroy(at);
    } else {
      this.bodyInterface.AddImpulse(entry.id, imp);
    }
    Jolt.destroy(imp);
  }

  applyExplosionImpulse(origin, radius = 9.0, strength = 650) {
    if (!this.ready) return;
    const Jolt = this.Jolt;
    for (const entry of this.dynamicBodies) {
      const p = entry.body.GetCenterOfMassPosition();
      const dx = p.GetX() - origin.x;
      const dy = p.GetY() - origin.y + 0.6;
      const dz = p.GetZ() - origin.z;
      const dist = Math.hypot(dx, dy, dz);
      if (dist < radius && dist > 0.01) {
        const falloff = 1 - dist / radius;
        const scale = Math.min(strength, entry.mass * 14) * falloff / dist;
        this.bodyInterface.ActivateBody(entry.id);
        this.applyImpulse(entry, { x: dx * scale, y: Math.max(0, dy * scale), z: dz * scale });
      }
    }
  }

  removeEntry(entry, scene = null) {
    if (!entry) return;
    const idx = this.dynamicBodies.indexOf(entry);
    if (idx !== -1) this.dynamicBodies.splice(idx, 1);
    if (this.bodyInterface) {
      this.bodyInterface.RemoveBody(entry.id);
      this.bodyInterface.DestroyBody(entry.id);
    }
    if (scene && entry.mesh) {
      scene.remove(entry.mesh);
    }
  }

  step(dt, scene) {
    if (!this.ready) return;
    try {
      this._step(dt, scene);
    } catch (err) {
      console.warn('[physics] step failed, disabling Jolt:', err);
      this.ready = false;
    }
  }

  _step(dt, scene) {
    const tick = 1 / 120;
    this.accumulator = Math.min((this.accumulator || 0) + dt, 0.1);
    while (this.accumulator >= tick) {
      this.joltInterface.Step(tick, 1);
      this.accumulator -= tick;
    }

    for (let i = this.dynamicBodies.length - 1; i >= 0; i--) {
      const entry = this.dynamicBodies[i];
      if (entry.life !== null) {
        entry.life -= dt;
        if (entry.life <= 0) {
          this.removeEntry(entry, scene);
          continue;
        }
      }

      const pos = entry.body.GetCenterOfMassPosition();
      const rot = entry.body.GetRotation();
      entry.mesh.quaternion.set(rot.GetX(), rot.GetY(), rot.GetZ(), rot.GetW());
      entry.mesh.position.set(pos.GetX(), pos.GetY(), pos.GetZ());
      if (entry.offset.y !== 0) {
        // Apply local center-of-mass offset so ground-pivoted meshes align with Jolt box center
        entry.mesh.translateY(entry.offset.y);
      }
      if (entry.collider) entry.collider.setFromObject(entry.mesh);
    }
  }
}
