// A shared half-metre distance field routes the whole squad around moving cover.
const width = 85, height = 129, count = width * height;
const offsets = [-width, 1, width, -1];
const column = x => Math.max(0, Math.min(width-1, Math.round((x+21)*2)));
const row = z => Math.max(0, Math.min(height-1, Math.round((z+41)*2)));
const cell = p => column(p.x) + width*row(p.z);

export class YardRoutes {
  distance = new Int16Array(count);
  queue = new Int16Array(count);
  refresh = 0;

  update(dt, goal, boxes) {
    this.refresh -= dt;
    if (this.refresh > 0) return;
    this.refresh = 0.22;
    const d = this.distance;
    d.fill(-1);
    for (const {min,max} of boxes) {
      if (max.y < 0.24 || min.y > 1.9 || min.x > 21.5 || max.x < -21.5) continue;
      for (let z=row(min.z-0.32); z<=row(max.z+0.32); z++) {
        d.fill(-2, z*width+column(min.x-0.32), z*width+column(max.x+0.32)+1);
      }
    }
    let head = 0, tail = 0;
    const start = cell(goal);
    this.queue[tail++] = start;
    d[start] = 0;
    while (head < tail) {
      const i = this.queue[head++];
      for (const offset of offsets) {
        const next = i+offset;
        if (d[next] !== -1 || Math.abs(next%width-i%width)>1) continue;
        d[next] = d[i]+1;
        this.queue[tail++] = next;
      }
    }
  }

  steer(pos, out) {
    const i = cell(pos);
    let best = i, score = this.distance[i] < 0 ? Infinity : this.distance[i];
    for (const offset of offsets) {
      const next = i+offset, value = this.distance[next];
      if (value >= 0 && value < score && Math.abs(next%width-i%width)<=1) {
        best = next;
        score = value;
      }
    }
    return out.set(best%width/2-21-pos.x,0,Math.floor(best/width)/2-41-pos.z).normalize();
  }

  move(pos, delta) {
    // A crate may have rolled over a spawn or into a moving operative.
    if (this.distance[cell(pos)] < 0) {
      const x = column(pos.x), z = row(pos.z);
      for (let radius=1; radius<=8; radius++) {
        for (let dz=-radius; dz<=radius; dz++) {
          for (let dx=-radius; dx<=radius; dx++) {
            if (x+dx < 0 || x+dx >= width || z+dz < 0 || z+dz >= height) continue;
            if (this.distance[(z+dz)*width+x+dx] >= 0) {
              pos.set((x+dx)/2-21,0,(z+dz)/2-41);
              return;
            }
          }
        }
      }
      return;
    }
    if (this.distance[cell({x:pos.x+delta.x,z:pos.z})] >= 0) pos.x += delta.x;
    if (this.distance[cell({x:pos.x,z:pos.z+delta.z})] >= 0) pos.z += delta.z;
  }
}
