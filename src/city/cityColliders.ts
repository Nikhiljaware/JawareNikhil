import * as THREE from 'three';

export interface BoxCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface CircleCollider {
  x: number;
  z: number;
  r: number;
}

export interface DynamicObstacle {
  x: number;
  z: number;
  r: number;
}

/**
 * Spatial collision registry preventing the player's vehicle from passing through
 * buildings, stadiums, trees, market stalls, streetlights, or traffic vehicles.
 */
export class CityColliderRegistry {
  public readonly boxes: BoxCollider[] = [];
  public readonly circles: CircleCollider[] = [];

  public addBox(cx: number, cz: number, width: number, depth: number, rotY = 0) {
    const absCos = Math.abs(Math.cos(rotY));
    const absSin = Math.abs(Math.sin(rotY));
    const halfW = (width * absCos + depth * absSin) * 0.5;
    const halfD = (width * absSin + depth * absCos) * 0.5;
    this.boxes.push({
      minX: cx - halfW,
      maxX: cx + halfW,
      minZ: cz - halfD,
      maxZ: cz + halfD,
    });
  }

  public addCircle(x: number, z: number, r: number) {
    this.circles.push({ x, z, r });
  }

  /**
   * Resolves vehicle collisions against all static boxes, static circles, and live traffic
   * using a 2-circle bumper capsule (front + rear) with zero per-frame allocations.
   */
  public resolveVehicle(
    car: { x: number; z: number; heading: number; speed: number },
    dynamicObstacles: DynamicObstacle[] = [],
    ignoreDynamicObstacles = false
  ): boolean {
    let hit = false;
    const sinH = Math.sin(car.heading);
    const cosH = Math.cos(car.heading);
    const bumperOffset = 1.05;
    const bumperRadius = 1.02;

    for (let iter = 0; iter < 2; iter += 1) {
      for (let bSide = -1; bSide <= 1; bSide += 2) {
        const bx = car.x + sinH * bumperOffset * bSide;
        const bz = car.z + cosH * bumperOffset * bSide;

        // 1. Static AABB Colliders (Buildings, Stadiums, Market Stalls, Parked Cars)
        for (let i = 0; i < this.boxes.length; i += 1) {
          const box = this.boxes[i];
          const closestX = bx < box.minX ? box.minX : bx > box.maxX ? box.maxX : bx;
          const closestZ = bz < box.minZ ? box.minZ : bz > box.maxZ ? box.maxZ : bz;
          let dx = bx - closestX;
          let dz = bz - closestZ;
          const distSq = dx * dx + dz * dz;

          if (distSq < bumperRadius * bumperRadius) {
            hit = true;
            if (distSq > 1e-6) {
              const dist = Math.sqrt(distSq);
              const pen = bumperRadius - dist;
              const nx = dx / dist;
              const nz = dz / dist;
              car.x += nx * pen;
              car.z += nz * pen;

              // Damp head-on impact velocity while keeping wall-slide smooth
              const forwardDot = sinH * nx + cosH * nz;
              if (car.speed * forwardDot < 0) {
                car.speed *= 0.45;
              }
            } else {
              // Deep inside box fallback: push out along nearest edge
              const dLeft = Math.abs(bx - box.minX);
              const dRight = Math.abs(box.maxX - bx);
              const dTop = Math.abs(bz - box.minZ);
              const dBot = Math.abs(box.maxZ - bz);
              const m = Math.min(dLeft, dRight, dTop, dBot);
              if (m === dLeft) car.x = box.minX - bumperRadius - sinH * bumperOffset * bSide;
              else if (m === dRight) car.x = box.maxX + bumperRadius - sinH * bumperOffset * bSide;
              else if (m === dTop) car.z = box.minZ - bumperRadius - cosH * bumperOffset * bSide;
              else car.z = box.maxZ + bumperRadius - cosH * bumperOffset * bSide;
              car.speed *= 0.25;
            }
          }
        }

        // 2. Static Circle Colliders (Trees, Streetlights, Hoops, Bikes)
        for (let i = 0; i < this.circles.length; i += 1) {
          const c = this.circles[i];
          const dx = bx - c.x;
          const dz = bz - c.z;
          const minR = bumperRadius + c.r;
          const distSq = dx * dx + dz * dz;
          if (distSq < minR * minR && distSq > 1e-6) {
            hit = true;
            const dist = Math.sqrt(distSq);
            const pen = minR - dist;
            const nx = dx / dist;
            const nz = dz / dist;
            car.x += nx * pen;
            car.z += nz * pen;

            const forwardDot = sinH * nx + cosH * nz;
            if (car.speed * forwardDot < 0) {
              car.speed *= 0.55;
            }
          }
        }

        // 3. Dynamic Traffic Cars & Moving 2-Wheelers (skipped when parked in bay or reading district info)
        if (!ignoreDynamicObstacles) {
          for (let i = 0; i < dynamicObstacles.length; i += 1) {
            const d = dynamicObstacles[i];
            const dx = bx - d.x;
            const dz = bz - d.z;
            const minR = bumperRadius + d.r;
            const distSq = dx * dx + dz * dz;
            if (distSq < minR * minR && distSq > 1e-6) {
              hit = true;
              const dist = Math.sqrt(distSq);
              const pen = minR - dist;
              const nx = dx / dist;
              const nz = dz / dist;
              car.x += nx * pen;
              car.z += nz * pen;
              const forwardDot = sinH * nx + cosH * nz;
              if (car.speed * forwardDot < 0) {
                car.speed *= 0.2;
              }
            }
          }
        }
      }
    }

    // Clamp to outer drivable city bounds (including West Outer Blvd & Waterfall Parking Bay)
    car.x = THREE.MathUtils.clamp(car.x, -110, 84);
    car.z = THREE.MathUtils.clamp(car.z, -142.5, 119);
    return hit;
  }

  /**
   * Lightweight single-circle collision resolver for the player walking on foot.
   */
  public resolvePedestrian(
    actor: { x: number; z: number },
    radius = 0.45,
    parkedCar?: { x: number; z: number }
  ): boolean {
    let hit = false;

    for (let iter = 0; iter < 2; iter += 1) {
      for (let i = 0; i < this.boxes.length; i += 1) {
        const box = this.boxes[i];
        const closestX = actor.x < box.minX ? box.minX : actor.x > box.maxX ? box.maxX : actor.x;
        const closestZ = actor.z < box.minZ ? box.minZ : actor.z > box.maxZ ? box.maxZ : actor.z;
        const dx = actor.x - closestX;
        const dz = actor.z - closestZ;
        const distSq = dx * dx + dz * dz;

        if (distSq < radius * radius) {
          hit = true;
          if (distSq > 1e-6) {
            const dist = Math.sqrt(distSq);
            const pen = radius - dist;
            actor.x += (dx / dist) * pen;
            actor.z += (dz / dist) * pen;
          } else {
            const dLeft = Math.abs(actor.x - box.minX);
            const dRight = Math.abs(box.maxX - actor.x);
            const dTop = Math.abs(actor.z - box.minZ);
            const dBot = Math.abs(box.maxZ - actor.z);
            const m = Math.min(dLeft, dRight, dTop, dBot);
            if (m === dLeft) actor.x = box.minX - radius;
            else if (m === dRight) actor.x = box.maxX + radius;
            else if (m === dTop) actor.z = box.minZ - radius;
            else actor.z = box.maxZ + radius;
          }
        }
      }

      for (let i = 0; i < this.circles.length; i += 1) {
        const c = this.circles[i];
        const dx = actor.x - c.x;
        const dz = actor.z - c.z;
        const minR = radius + c.r;
        const distSq = dx * dx + dz * dz;
        if (distSq < minR * minR && distSq > 1e-6) {
          hit = true;
          const dist = Math.sqrt(distSq);
          const pen = minR - dist;
          actor.x += (dx / dist) * pen;
          actor.z += (dz / dist) * pen;
        }
      }

      if (parkedCar) {
        const dx = actor.x - parkedCar.x;
        const dz = actor.z - parkedCar.z;
        const minR = radius + 1.45;
        const distSq = dx * dx + dz * dz;
        if (distSq < minR * minR && distSq > 1e-6) {
          hit = true;
          const dist = Math.sqrt(distSq);
          const pen = minR - dist;
          actor.x += (dx / dist) * pen;
          actor.z += (dz / dist) * pen;
        }
      }
    }

    // Allow walking onto the sandy beach strip, West Outer Blvd, mountain waterfall overlook plaza, and Port Quay / Finger Piers
    const onPortPier =
      (actor.z >= 75.3 && actor.z <= 79.1) || (actor.z >= 98.9 && actor.z <= 102.7);
    const inPortQuay = actor.z >= 73.8 && actor.z <= 104.2;
    const maxPedX = onPortPier ? 118.2 : inPortQuay ? 88.2 : 86.2;
    actor.x = THREE.MathUtils.clamp(actor.x, -110, maxPedX);
    actor.z = THREE.MathUtils.clamp(actor.z, -144.5, 119);
    return hit;
  }
}
