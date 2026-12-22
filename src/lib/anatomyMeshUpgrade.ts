import * as THREE from "three";

/**
 * Performs 1-level Loop-style midpoint triangle subdivision with gentle manifold
 * vertex relaxation so low-poly anatomical meshes (e.g. kidneys, vessels, testes,
 * parathyroids, adrenals) render as smooth, realistic organic surfaces.
 */
export function subdivideAndSmoothGeometry(
  sourceGeo: THREE.BufferGeometry,
  options?: {
    maxSourceTriangles?: number;
    smoothFactor?: number;
    iterations?: number;
  },
): THREE.BufferGeometry {
  const maxTris = options?.maxSourceTriangles ?? 4500;
  const smoothFactor = options?.smoothFactor ?? 0.65;
  const iterations = Math.max(1, Math.min(2, options?.iterations ?? 1));

  let current = sourceGeo;

  for (let iter = 0; iter < iterations; iter++) {
    const posAttr = current.getAttribute("position");
    if (!posAttr) return current;

    const indexAttr = current.getIndex();
    const triCount = indexAttr
      ? Math.floor(indexAttr.count / 3)
      : Math.floor(posAttr.count / 3);

    if (triCount === 0 || triCount > maxTris) {
      return current;
    }

    const vCount = posAttr.count;
    // Build spatial weld map so vertices sharing coordinates move cohesively
    const spatialKeyToCanonical = new Map<string, number>();
    const canonicalOf = new Int32Array(vCount);
    const canonicalCoords: number[] = [];
    let canonicalCount = 0;

    for (let i = 0; i < vCount; i++) {
      const x = posAttr.getX(i);
      const y = posAttr.getY(i);
      const z = posAttr.getZ(i);
      const key = `${Math.round(x * 10000)},${Math.round(y * 10000)},${Math.round(z * 10000)}`;
      let cid = spatialKeyToCanonical.get(key);
      if (cid === undefined) {
        cid = canonicalCount++;
        spatialKeyToCanonical.set(key, cid);
        canonicalCoords.push(x, y, z);
      }
      canonicalOf[i] = cid;
    }

    const getIdx = (k: number) => (indexAttr ? indexAttr.getX(k) : k);

    // Collect neighbors per canonical vertex + edge opposite vertices for Loop midpoint
    const neighborSets: Array<Set<number>> = Array.from(
      { length: canonicalCount },
      () => new Set<number>(),
    );
    interface EdgeInfo {
      cA: number;
      cB: number;
      opposites: number[];
      newVertIndex: number;
    }
    const edgeMap = new Map<string, EdgeInfo>();

    const makeEdgeKey = (a: number, b: number) =>
      a < b ? `${a}_${b}` : `${b}_${a}`;

    for (let t = 0; t < triCount; t++) {
      const i0 = getIdx(t * 3);
      const i1 = getIdx(t * 3 + 1);
      const i2 = getIdx(t * 3 + 2);
      const c0 = canonicalOf[i0];
      const c1 = canonicalOf[i1];
      const c2 = canonicalOf[i2];

      neighborSets[c0].add(c1);
      neighborSets[c0].add(c2);
      neighborSets[c1].add(c0);
      neighborSets[c1].add(c2);
      neighborSets[c2].add(c0);
      neighborSets[c2].add(c1);

      const pairs: Array<[number, number, number]> = [
        [c0, c1, c2],
        [c1, c2, c0],
        [c2, c0, c1],
      ];
      for (const [ea, eb, opp] of pairs) {
        const ek = makeEdgeKey(ea, eb);
        let info = edgeMap.get(ek);
        if (!info) {
          info = {
            cA: Math.min(ea, eb),
            cB: Math.max(ea, eb),
            opposites: [opp],
            newVertIndex: -1,
          };
          edgeMap.set(ek, info);
        } else {
          info.opposites.push(opp);
        }
      }
    }

    // Detect boundary vertices (any incident edge has only 1 adjacent triangle)
    const isBoundary = new Uint8Array(canonicalCount);
    for (const edge of edgeMap.values()) {
      if (edge.opposites.length < 2) {
        isBoundary[edge.cA] = 1;
        isBoundary[edge.cB] = 1;
      }
    }

    // Compute relaxed even (existing) canonical positions
    const newPositions: number[] = [];
    for (let c = 0; c < canonicalCount; c++) {
      const cx = canonicalCoords[c * 3];
      const cy = canonicalCoords[c * 3 + 1];
      const cz = canonicalCoords[c * 3 + 2];

      if (isBoundary[c]) {
        newPositions.push(cx, cy, cz);
        continue;
      }

      const nSet = neighborSets[c];
      const n = nSet.size;
      if (n < 3) {
        newPositions.push(cx, cy, cz);
        continue;
      }

      const cosTerm = 0.375 + 0.25 * Math.cos((2 * Math.PI) / n);
      const beta = ((0.625 - cosTerm * cosTerm) / n) * smoothFactor;
      const selfW = 1 - n * beta;

      let sx = cx * selfW;
      let sy = cy * selfW;
      let sz = cz * selfW;
      for (const nb of nSet) {
        sx += canonicalCoords[nb * 3] * beta;
        sy += canonicalCoords[nb * 3 + 1] * beta;
        sz += canonicalCoords[nb * 3 + 2] * beta;
      }
      newPositions.push(sx, sy, sz);
    }

    // Compute Loop odd (edge midpoint) positions
    for (const edge of edgeMap.values()) {
      const ax = canonicalCoords[edge.cA * 3];
      const ay = canonicalCoords[edge.cA * 3 + 1];
      const az = canonicalCoords[edge.cA * 3 + 2];
      const bx = canonicalCoords[edge.cB * 3];
      const by = canonicalCoords[edge.cB * 3 + 1];
      const bz = canonicalCoords[edge.cB * 3 + 2];

      edge.newVertIndex = newPositions.length / 3;

      if (edge.opposites.length === 2) {
        const o1 = edge.opposites[0];
        const o2 = edge.opposites[1];
        const wEnd = 0.5 - 0.125 * smoothFactor;
        const wOpp = 0.125 * smoothFactor;
        newPositions.push(
          (ax + bx) * wEnd + (canonicalCoords[o1 * 3] + canonicalCoords[o2 * 3]) * wOpp,
          (ay + by) * wEnd + (canonicalCoords[o1 * 3 + 1] + canonicalCoords[o2 * 3 + 1]) * wOpp,
          (az + bz) * wEnd + (canonicalCoords[o1 * 3 + 2] + canonicalCoords[o2 * 3 + 2]) * wOpp,
        );
      } else {
        newPositions.push((ax + bx) * 0.5, (ay + by) * 0.5, (az + bz) * 0.5);
      }
    }

    // Build 4-way subdivided triangles
    const newIndices: number[] = [];
    for (let t = 0; t < triCount; t++) {
      const c0 = canonicalOf[getIdx(t * 3)];
      const c1 = canonicalOf[getIdx(t * 3 + 1)];
      const c2 = canonicalOf[getIdx(t * 3 + 2)];
      if (c0 === c1 || c1 === c2 || c2 === c0) continue;

      const e01 = edgeMap.get(makeEdgeKey(c0, c1))!.newVertIndex;
      const e12 = edgeMap.get(makeEdgeKey(c1, c2))!.newVertIndex;
      const e20 = edgeMap.get(makeEdgeKey(c2, c0))!.newVertIndex;

      newIndices.push(c0, e01, e20);
      newIndices.push(e01, c1, e12);
      newIndices.push(e20, e12, c2);
      newIndices.push(e01, e12, e20);
    }

    const nextGeo = new THREE.BufferGeometry();
    nextGeo.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(newPositions, 3),
    );
    nextGeo.setIndex(newIndices);
    nextGeo.computeVertexNormals();
    nextGeo.computeBoundingBox();
    nextGeo.computeBoundingSphere();

    if (current !== sourceGeo) {
      current.dispose();
    }
    current = nextGeo;
  }

  return current;
}

/**
 * Sculpts the raw rectangular skin block meshes in /models/skin.glb into an organic,
 * physiologically curved anatomical skin wedge with bevelled corners, papillary
 * undulation, and globular subcutaneous adipose fat lobules (eliminating boxy cube corners).
 */
export function sculptOrganicSkinSpecimen(
  sourceGeo: THREE.BufferGeometry,
  rawMeshName: string,
): THREE.BufferGeometry {
  // Ensure layered slabs have enough vertices for smooth curvature & adipose lobules
  let geo = subdivideAndSmoothGeometry(sourceGeo, {
    maxSourceTriangles: 6500,
    smoothFactor: 0.25,
    iterations: 1,
  });

  if (geo === sourceGeo) {
    geo = sourceGeo.clone();
  }

  const pos = geo.getAttribute("position");
  if (!pos) return geo;

  const isHypodermis = rawMeshName === "hypodermis";
  const isEpidermis = rawMeshName === "epidermis";
  const isDermis =
    rawMeshName === "papillary-dermis" || rawMeshName === "reticular-dermis";
  const isSlab = isHypodermis || isDermis || isEpidermis;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Gentle anatomical forearm/torso surface curvature across the entire specimen
    const curveDrop = 0.068 * x * x + 0.025 * z * z;
    y -= curveDrop;

    if (isSlab) {
      // Softly round sharp vertical box corners into an organic surgical tissue wedge
      const nx = x / 2.2;
      const nz = z / 1.6;
      const rSq = nx * nx + nz * nz;
      if (rSq > 0.72) {
        const cornerPull = Math.min(0.22, (rSq - 0.72) * 0.14);
        x *= 1 - cornerPull * 0.55;
        z *= 1 - cornerPull * 0.55;
        // Soften top/bottom slab edge lip
        y -= cornerPull * 0.08 * Math.sign(y + 1.1);
      }
    }

    if (isEpidermis) {
      // Subtle dermatoglyphic skin pore / ridge micro-undulation on the upper surface
      if (y > -0.25) {
        const ridge =
          Math.sin(x * 7.5 + z * 2.2) * 0.008 +
          Math.cos(z * 9.0 - x * 1.5) * 0.006;
        y += ridge;
      }
    } else if (isHypodermis) {
      // Sculpt real 3D globular subcutaneous adipose lobules so fat looks organic, not a brick
      const fatCell1 = Math.sin(x * 4.8) * Math.cos(z * 4.8) * Math.sin(y * 5.5);
      const fatCell2 = Math.sin(x * 8.3 + 1.1) * Math.cos(z * 7.9 + 0.7);
      const amp = 0.055;
      const radialLen = Math.hypot(x, z) || 1;
      const outward = amp * (0.65 * fatCell1 + 0.35 * fatCell2);
      if (Math.abs(x) > 1.75 || Math.abs(z) > 1.18) {
        x += (x / radialLen) * outward;
        z += (z / radialLen) * outward;
      }
      if (y < -2.1) {
        y += outward * 0.7;
      }
    }

    pos.setXYZ(i, x, y, z);
  }

  pos.needsUpdate = true;
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}
