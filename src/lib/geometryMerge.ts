import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";

export interface BakedGeometryPart {
  geo: THREE.BufferGeometry;
  matrix: THREE.Matrix4;
  /** Optional uniform vertex color tint applied to all vertices of this part */
  tint?: THREE.Color;
}

const _tempPos = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _posV = new THREE.Vector3();
const _scaleV = new THREE.Vector3();
const _midV = new THREE.Vector3();
const _dirV = new THREE.Vector3();
const _upY = new THREE.Vector3(0, 1, 0);

/**
 * Normalizes a list of geometry parts into a single INDEXED BufferGeometry with
 * preserved smooth vertex normals, UVs, and vertex colors (1 draw call per bone/muscle).
 *
 * CRITICAL: Never calls computeVertexNormals() after toNonIndexed(), which previously
 * destroyed smooth shading and inflated vertex counts 3x–6x!
 */
export function mergeBakedParts(parts: BakedGeometryPart[]): THREE.BufferGeometry {
  if (parts.length === 0) {
    return new THREE.BufferGeometry();
  }

  const normalized: THREE.BufferGeometry[] = [];

  for (const part of parts) {
    // Ensure geometry is indexed and has smooth normals BEFORE transforming
    let g = part.geo.clone();
    if (!g.index) {
      // Weld duplicate vertices on ExtrudeGeometry / non-indexed meshes so shading is smooth
      g = mergeVertices(g, 1e-5);
    }
    if (!g.getAttribute("normal")) {
      g.computeVertexNormals();
    }

    // applyMatrix4 transforms both positions and normals cleanly via normalMatrix
    g.applyMatrix4(part.matrix);

    const posAttr = g.getAttribute("position");
    const vertCount = posAttr.count;

    if (!g.getAttribute("uv")) {
      const uvs = new Float32Array(vertCount * 2);
      for (let i = 0; i < vertCount; i++) {
        _tempPos.fromBufferAttribute(posAttr, i);
        uvs[i * 2] = _tempPos.x * 4 + _tempPos.z * 2;
        uvs[i * 2 + 1] = _tempPos.y * 4;
      }
      g.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
    }

    const existingColor = g.getAttribute("color");
    if (!existingColor) {
      const colors = new Float32Array(vertCount * 3);
      const r = part.tint ? part.tint.r : 1;
      const gr = part.tint ? part.tint.g : 1;
      const b = part.tint ? part.tint.b : 1;
      for (let i = 0; i < vertCount; i++) {
        colors[i * 3] = r;
        colors[i * 3 + 1] = gr;
        colors[i * 3 + 2] = b;
      }
      g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    } else if (part.tint) {
      const tr = part.tint.r;
      const tg = part.tint.g;
      const tb = part.tint.b;
      for (let i = 0; i < vertCount; i++) {
        existingColor.setXYZ(
          i,
          existingColor.getX(i) * tr,
          existingColor.getY(i) * tg,
          existingColor.getZ(i) * tb,
        );
      }
    }

    for (const key of Object.keys(g.attributes)) {
      if (key !== "position" && key !== "normal" && key !== "uv" && key !== "color") {
        g.deleteAttribute(key);
      }
    }

    // Ensure matching Uint32/Uint16 index type across merged parts
    normalized.push(g);
  }

  const merged = mergeGeometries(normalized, false);
  for (const g of normalized) g.dispose();

  if (!merged) {
    return new THREE.BufferGeometry();
  }
  merged.computeBoundingBox();
  merged.computeBoundingSphere();
  return merged;
}

export interface LoftStation {
  pos: THREE.Vector3;
  rx: number;
  rz: number;
  /** Optional cross-section shape modulation */
  triangular?: number; // 0..0.35 (creates sharp anterior crest like tibia / ulna)
  bilobed?: number; // 0..0.35 (creates twin condyles groove like distal femur / humerus / gastrocnemius)
  ridge?: number; // 0..0.35 (posterior ridge like linea aspera or scapular crest)
  flattenFront?: number; // 0..0.6 (flattens +front side)
  flattenBack?: number; // 0..0.6 (flattens -back side)
  twist?: number; // radians twist around path tangent
  tint?: THREE.Color; // Baked AO / tendon color
}

const _loftTangent = new THREE.Vector3();
const _loftUpRef = new THREE.Vector3(0, 0, 1);
const _loftAltRef = new THREE.Vector3(1, 0, 0);
const _loftSide = new THREE.Vector3();
const _loftFront = new THREE.Vector3();
const _loftVert = new THREE.Vector3();

/**
 * Generates an organic, asymmetric, smooth-shaded indexed anatomical mesh along 3D stations.
 * Supports triangular shafts, bilobed condyles, posterior ridges, front/back flattening, and twist.
 */
export function createLoftedGeometry(
  stations: LoftStation[],
  radialSegs = 14,
  closedCaps = true,
  uvRepeatV = 2,
): THREE.BufferGeometry {
  if (stations.length < 2) return new THREE.BufferGeometry();

  const stationCount = stations.length;
  const totalRingVerts = stationCount * radialSegs;
  const capVerts = closedCaps ? 2 : 0;
  const vertCount = totalRingVerts + capVerts;

  const positions = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const colors = new Float32Array(vertCount * 3);
  const indices: number[] = [];

  for (let i = 0; i < stationCount; i++) {
    const st = stations[i];
    if (i === 0) {
      _loftTangent.subVectors(stations[1].pos, st.pos);
    } else if (i === stationCount - 1) {
      _loftTangent.subVectors(st.pos, stations[i - 1].pos);
    } else {
      _loftTangent.subVectors(stations[i + 1].pos, stations[i - 1].pos);
    }
    if (_loftTangent.lengthSq() < 1e-8) _loftTangent.set(0, 1, 0);
    _loftTangent.normalize();

    const ref = Math.abs(_loftTangent.dot(_loftUpRef)) > 0.92 ? _loftAltRef : _loftUpRef;
    _loftSide.crossVectors(_loftTangent, ref).normalize();
    _loftFront.crossVectors(_loftSide, _loftTangent).normalize();

    const vCoord = i / (stationCount - 1);
    const c = st.tint;
    const cr = c ? c.r : 1;
    const cg = c ? c.g : 1;
    const cb = c ? c.b : 1;
    const tw = st.twist ?? 0;

    for (let j = 0; j < radialSegs; j++) {
      const uCoord = j / radialSegs;
      const a = uCoord * Math.PI * 2 + tw;
      let mod = 1.0;
      if (st.triangular) {
        mod += st.triangular * Math.cos(3 * a - Math.PI * 0.5);
      }
      if (st.bilobed) {
        mod += st.bilobed * Math.cos(2 * a);
      }
      if (st.ridge && Math.sin(a) < 0) {
        mod += st.ridge * Math.pow(-Math.sin(a), 3);
      }

      let xLocal = Math.cos(a) * st.rx * mod;
      let zLocal = Math.sin(a) * st.rz * mod;

      if (st.flattenFront && zLocal > 0) {
        zLocal *= 1 - st.flattenFront;
      }
      if (st.flattenBack && zLocal < 0) {
        zLocal *= 1 - st.flattenBack;
      }

      _loftVert
        .copy(st.pos)
        .addScaledVector(_loftSide, xLocal)
        .addScaledVector(_loftFront, zLocal);

      const vIdx = i * radialSegs + j;
      positions[vIdx * 3] = _loftVert.x;
      positions[vIdx * 3 + 1] = _loftVert.y;
      positions[vIdx * 3 + 2] = _loftVert.z;

      uvs[vIdx * 2] = uCoord;
      uvs[vIdx * 2 + 1] = vCoord * uvRepeatV;

      // Subtle circumferential AO darkening on deeper posterior aspect for crisp separation
      const shade = 0.93 + 0.07 * Math.sin(a);
      colors[vIdx * 3] = cr * shade;
      colors[vIdx * 3 + 1] = cg * shade;
      colors[vIdx * 3 + 2] = cb * shade;
    }
  }

  for (let i = 0; i < stationCount - 1; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const nextJ = (j + 1) % radialSegs;
      const a = i * radialSegs + j;
      const b = (i + 1) * radialSegs + j;
      const c = (i + 1) * radialSegs + nextJ;
      const d = i * radialSegs + nextJ;
      indices.push(a, b, d, b, c, d);
    }
  }

  if (closedCaps) {
    const startCenterIdx = totalRingVerts;
    const st0 = stations[0];
    positions[startCenterIdx * 3] = st0.pos.x;
    positions[startCenterIdx * 3 + 1] = st0.pos.y;
    positions[startCenterIdx * 3 + 2] = st0.pos.z;
    uvs[startCenterIdx * 2] = 0.5;
    uvs[startCenterIdx * 2 + 1] = 0;
    colors[startCenterIdx * 3] = st0.tint?.r ?? 1;
    colors[startCenterIdx * 3 + 1] = st0.tint?.g ?? 1;
    colors[startCenterIdx * 3 + 2] = st0.tint?.b ?? 1;
    for (let j = 0; j < radialSegs; j++) {
      const nextJ = (j + 1) % radialSegs;
      indices.push(startCenterIdx, nextJ, j);
    }

    const endCenterIdx = totalRingVerts + 1;
    const stN = stations[stationCount - 1];
    const baseRing = (stationCount - 1) * radialSegs;
    positions[endCenterIdx * 3] = stN.pos.x;
    positions[endCenterIdx * 3 + 1] = stN.pos.y;
    positions[endCenterIdx * 3 + 2] = stN.pos.z;
    uvs[endCenterIdx * 2] = 0.5;
    uvs[endCenterIdx * 2 + 1] = uvRepeatV;
    colors[endCenterIdx * 3] = stN.tint?.r ?? 1;
    colors[endCenterIdx * 3 + 1] = stN.tint?.g ?? 1;
    colors[endCenterIdx * 3 + 2] = stN.tint?.b ?? 1;
    for (let j = 0; j < radialSegs; j++) {
      const nextJ = (j + 1) % radialSegs;
      indices.push(endCenterIdx, baseRing + j, baseRing + nextJ);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export interface SheetSample {
  pos: THREE.Vector3;
  normal: THREE.Vector3;
  halfThick: number;
  color?: THREE.Color;
  uvScaleU?: number;
  uvScaleV?: number;
}

/**
 * Generates a closed, smoothly rounded volumetric anatomical sheet over a (u, v) parametric grid.
 * Front and back faces share smoothly welded perimeter vertices at tapered edges, creating
 * museum-grade curved muscle sheets (pectoralis, obliques, trapezius, rectus abdominis, latissimus)
 * and curved flat bones (ilium wing, scapula blade, sacrum, sternum) with zero primitive seams.
 */
export function createAnatomicalSheetGeometry(
  uSegs: number,
  vSegs: number,
  sampleFn: (u: number, v: number, out: SheetSample) => void,
  edgeTaper = 0.12,
): THREE.BufferGeometry {
  const cols = uSegs + 1;
  const rows = vSegs + 1;
  const gridVerts = cols * rows;
  // Front shell + back shell (perimeter edges welded smoothly by pulling halfThick -> 0 at boundary)
  const totalVerts = gridVerts * 2;

  const positions = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);
  const colors = new Float32Array(totalVerts * 3);
  const indices: number[] = [];

  const sample: SheetSample = {
    pos: new THREE.Vector3(),
    normal: new THREE.Vector3(0, 0, 1),
    halfThick: 0.01,
    color: new THREE.Color(1, 1, 1),
  };

  for (let r = 0; r <= vSegs; r++) {
    const v = r / vSegs;
    const edgeV = Math.min(v, 1 - v);
    const taperV = edgeV < edgeTaper ? Math.sin((edgeV / edgeTaper) * Math.PI * 0.5) : 1;

    for (let c = 0; c <= uSegs; c++) {
      const u = c / uSegs;
      const edgeU = Math.min(u, 1 - u);
      const taperU = edgeU < edgeTaper ? Math.sin((edgeU / edgeTaper) * Math.PI * 0.5) : 1;

      sample.color?.setRGB(1, 1, 1);
      sample.uvScaleU = 1;
      sample.uvScaleV = 2;
      sampleFn(u, v, sample);

      const n = sample.normal.normalize();
      // Smooth rounded margin bevel; exact 0 at u=0,1 or v=0,1 seals the shell cleanly!
      const isBorder = r === 0 || r === vSegs || c === 0 || c === uSegs;
      const ht = isBorder ? 0 : sample.halfThick * Math.sqrt(Math.max(0, taperU * taperV));

      const idxF = r * cols + c;
      const idxB = gridVerts + idxF;

      positions[idxF * 3] = sample.pos.x + n.x * ht;
      positions[idxF * 3 + 1] = sample.pos.y + n.y * ht;
      positions[idxF * 3 + 2] = sample.pos.z + n.z * ht;

      positions[idxB * 3] = sample.pos.x - n.x * ht;
      positions[idxB * 3 + 1] = sample.pos.y - n.y * ht;
      positions[idxB * 3 + 2] = sample.pos.z - n.z * ht;

      const su = sample.uvScaleU ?? 1;
      const sv = sample.uvScaleV ?? 2;
      uvs[idxF * 2] = u * su;
      uvs[idxF * 2 + 1] = v * sv;
      uvs[idxB * 2] = u * su;
      uvs[idxB * 2 + 1] = v * sv;

      const cr = sample.color?.r ?? 1;
      const cg = sample.color?.g ?? 1;
      const cb = sample.color?.b ?? 1;
      // Darken underside subtly for depth separation
      const borderShade = isBorder ? 0.84 : 1.0;

      colors[idxF * 3] = cr * borderShade;
      colors[idxF * 3 + 1] = cg * borderShade;
      colors[idxF * 3 + 2] = cb * borderShade;

      colors[idxB * 3] = cr * 0.82;
      colors[idxB * 3 + 1] = cg * 0.82;
      colors[idxB * 3 + 2] = cb * 0.82;
    }
  }

  // Front faces (CCW outward along +normal)
  for (let r = 0; r < vSegs; r++) {
    for (let c = 0; c < uSegs; c++) {
      const a = r * cols + c;
      const b = a + 1;
      const d = (r + 1) * cols + c;
      const e = d + 1;
      indices.push(a, b, d, b, e, d);

      // Back faces (reversed winding along -normal)
      const ba = gridVerts + a;
      const bb = gridVerts + b;
      const bd = gridVerts + d;
      const be = gridVerts + e;
      indices.push(ba, bd, bb, bb, bd, be);
    }
  }

  let geo: THREE.BufferGeometry = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geo.setIndex(indices);
  // Weld perimeter seam vertices so border normals roll smoothly across front->back
  geo = mergeVertices(geo, 1e-5);
  geo.computeVertexNormals();
  return geo;
}

export function composeMatrix(
  pos: [number, number, number],
  rotEuler?: [number, number, number],
  scale?: [number, number, number],
): THREE.Matrix4 {
  _euler.set(rotEuler?.[0] ?? 0, rotEuler?.[1] ?? 0, rotEuler?.[2] ?? 0);
  _quat.setFromEuler(_euler);
  _posV.set(pos[0], pos[1], pos[2]);
  _scaleV.set(scale?.[0] ?? 1, scale?.[1] ?? 1, scale?.[2] ?? 1);
  return _mat4.clone().compose(_posV, _quat, _scaleV);
}

export function composeLimbMatrix(
  pA: THREE.Vector3,
  pB: THREE.Vector3,
  extraScale?: [number, number, number],
): THREE.Matrix4 {
  _midV.addVectors(pA, pB).multiplyScalar(0.5);
  _dirV.subVectors(pB, pA);
  const len = _dirV.length();
  _quat.identity();
  if (len > 1e-5) {
    _quat.setFromUnitVectors(_upY, _dirV.divideScalar(len));
  }
  _scaleV.set(extraScale?.[0] ?? 1, extraScale?.[1] ?? 1, extraScale?.[2] ?? 1);
  return _mat4.clone().compose(_midV, _quat, _scaleV);
}
