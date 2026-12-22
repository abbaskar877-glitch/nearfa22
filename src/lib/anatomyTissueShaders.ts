import * as THREE from "three";

export type TissueShaderPreset =
  | "muscle_striated"
  | "neural_tissue"
  | "myocardium"
  | "vessel_wall"
  | "lung_lobular"
  | "cartilage"
  | "renal_capsule"
  | "pancreas_lobular"
  | "gland_vascular"
  | "mucosa_smooth"
  | "skin_epidermis"
  | "skin_dermis"
  | "skin_adipose";

const PRESET_CODE: Record<TissueShaderPreset, number> = {
  muscle_striated: 1,
  neural_tissue: 2,
  myocardium: 3,
  vessel_wall: 4,
  lung_lobular: 5,
  cartilage: 6,
  renal_capsule: 7,
  pancreas_lobular: 8,
  gland_vascular: 9,
  mucosa_smooth: 10,
  skin_epidermis: 11,
  skin_dermis: 12,
  skin_adipose: 13,
};

const GLSL_NOISE_HELPERS = /* glsl */ `
varying vec3 vTissuePos;
uniform float uTissueIntensity;

float tHash31(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}

float tNoise3(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(
      mix(tHash31(i + vec3(0.0, 0.0, 0.0)), tHash31(i + vec3(1.0, 0.0, 0.0)), f.x),
      mix(tHash31(i + vec3(0.0, 1.0, 0.0)), tHash31(i + vec3(1.0, 1.0, 0.0)), f.x),
      f.y
    ),
    mix(
      mix(tHash31(i + vec3(0.0, 0.0, 1.0)), tHash31(i + vec3(1.0, 0.0, 1.0)), f.x),
      mix(tHash31(i + vec3(0.0, 1.0, 1.0)), tHash31(i + vec3(1.0, 1.0, 1.0)), f.x),
      f.y
    ),
    f.z
  );
}

float tFbm(vec3 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 3; i++) {
    v += a * tNoise3(p);
    p = p * 2.03 + vec3(13.7, 7.3, 19.1);
    a *= 0.5;
  }
  return v;
}

// Fast 3D cellular edge distance (0 at cell ridge/septa, 1 at cell center)
float tCellEdge(vec3 p) {
  vec3 n = floor(p);
  vec3 f = fract(p);
  float d1 = 8.0;
  float d2 = 8.0;
  for (int k = -1; k <= 1; k++) {
    for (int j = -1; j <= 1; j++) {
      for (int i = -1; i <= 1; i++) {
        vec3 g = vec3(float(i), float(j), float(k));
        vec3 o = vec3(
          tHash31(n + g),
          tHash31(n + g + vec3(17.1, 31.7, 11.3)),
          tHash31(n + g + vec3(43.2, 13.9, 27.5))
        );
        vec3 r = g + o - f;
        float d = dot(r, r);
        if (d < d1) {
          d2 = d1;
          d1 = d;
        } else if (d < d2) {
          d2 = d;
        }
      }
    }
  }
  return clamp((sqrt(d2) - sqrt(d1)) * 2.2, 0.0, 1.0);
}
`;

export function createAnatomicalTissueMaterial(
  preset: TissueShaderPreset,
  opts?: {
    color?: THREE.Color | string;
    roughness?: number;
    metalness?: number;
    clearcoat?: number;
    clearcoatRoughness?: number;
    sheen?: number;
    sheenColor?: string;
    sheenRoughness?: number;
    bumpScale?: number;
    polygonOffset?: boolean;
    polygonOffsetFactor?: number;
    polygonOffsetUnits?: number;
    side?: THREE.Side;
    intensity?: number;
  },
): THREE.MeshPhysicalMaterial {
  const defaults = getPresetPbrDefaults(preset);
  const mat = new THREE.MeshPhysicalMaterial({
    color: opts?.color !== undefined ? new THREE.Color(opts.color) : new THREE.Color("#ffffff"),
    roughness: opts?.roughness ?? defaults.roughness,
    metalness: opts?.metalness ?? defaults.metalness,
    clearcoat: opts?.clearcoat ?? defaults.clearcoat,
    clearcoatRoughness: opts?.clearcoatRoughness ?? defaults.clearcoatRoughness,
    sheen: opts?.sheen ?? defaults.sheen,
    sheenColor: new THREE.Color(opts?.sheenColor ?? defaults.sheenColor),
    sheenRoughness: opts?.sheenRoughness ?? defaults.sheenRoughness,
    ior: 1.4,
    reflectivity: 0.55,
    polygonOffset: opts?.polygonOffset ?? false,
    polygonOffsetFactor: opts?.polygonOffsetFactor ?? 0,
    polygonOffsetUnits: opts?.polygonOffsetUnits ?? 0,
    side: opts?.side ?? THREE.FrontSide,
  });

  const presetId = PRESET_CODE[preset];
  const bumpScale = opts?.bumpScale ?? defaults.bumpScale;
  const intensityUniform = { value: opts?.intensity ?? 1.0 };
  mat.userData.tissueIntensityUniform = intensityUniform;

  mat.customProgramCacheKey = () => `nearfa-tissue-${preset}`;

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTissueIntensity = intensityUniform;

    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying vec3 vTissuePos;",
      )
      .replace(
        "#include <project_vertex>",
        `#include <project_vertex>
#ifdef USE_BATCHING
  vTissuePos = (batchingMatrix * vec4(transformed, 1.0)).xyz;
#else
  vTissuePos = (modelMatrix * vec4(transformed, 1.0)).xyz;
#endif`,
      );

    const fragBody = buildTissueFragEval(presetId);

    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${GLSL_NOISE_HELPERS}`)
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
vec3 tissueColorMul = vec3(1.0);
float tissueBumpH = 0.0;
float tissueRoughMod = 0.0;
vec3 tissueSssTint = vec3(0.0);
${fragBody}
diffuseColor.rgb *= mix(vec3(1.0), tissueColorMul, clamp(uTissueIntensity, 0.0, 1.0));
`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
roughnessFactor = clamp(roughnessFactor + tissueRoughMod * uTissueIntensity, 0.08, 0.94);
`,
      )
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
{
  float bScale = ${bumpScale.toFixed(4)} * uTissueIntensity;
  if (bScale > 0.0001) {
    vec3 dPosX = dFdx(-vViewPosition);
    vec3 dPosY = dFdy(-vViewPosition);
    vec3 r1 = cross(dPosY, normal);
    vec3 r2 = cross(normal, dPosX);
    float fDet = dot(dPosX, r1);
    if (abs(fDet) > 1e-10) {
      float dHx = dFdx(tissueBumpH) * bScale;
      float dHy = dFdy(tissueBumpH) * bScale;
      vec3 surfGrad = sign(fDet) * (dHx * r1 + dHy * r2);
      normal = normalize(abs(fDet) * normal - surfGrad);
    }
  }
}
`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
{
  float rimNdotV = clamp(abs(dot(normal, normalize(vViewPosition))), 0.0, 1.0);
  float rimFactor = pow(1.0 - rimNdotV, 2.35);
  totalEmissiveRadiance += tissueSssTint * rimFactor * uTissueIntensity;
}
`,
      );
  };

  return mat;
}

function getPresetPbrDefaults(preset: TissueShaderPreset) {
  switch (preset) {
    case "muscle_striated":
      return {
        roughness: 0.44,
        metalness: 0.02,
        clearcoat: 0.34,
        clearcoatRoughness: 0.32,
        sheen: 0.45,
        sheenColor: "#fda4af",
        sheenRoughness: 0.55,
        bumpScale: 0.14,
      };
    case "neural_tissue":
      return {
        roughness: 0.34,
        metalness: 0.02,
        clearcoat: 0.62,
        clearcoatRoughness: 0.2,
        sheen: 0.35,
        sheenColor: "#e0e7ff",
        sheenRoughness: 0.45,
        bumpScale: 0.11,
      };
    case "myocardium":
      return {
        roughness: 0.32,
        metalness: 0.02,
        clearcoat: 0.78,
        clearcoatRoughness: 0.14,
        sheen: 0.45,
        sheenColor: "#fb7185",
        sheenRoughness: 0.45,
        bumpScale: 0.13,
      };
    case "vessel_wall":
      return {
        roughness: 0.3,
        metalness: 0.03,
        clearcoat: 0.68,
        clearcoatRoughness: 0.18,
        sheen: 0.3,
        sheenColor: "#fca5a5",
        sheenRoughness: 0.4,
        bumpScale: 0.08,
      };
    case "lung_lobular":
      return {
        roughness: 0.38,
        metalness: 0.01,
        clearcoat: 0.64,
        clearcoatRoughness: 0.22,
        sheen: 0.38,
        sheenColor: "#fbcfe8",
        sheenRoughness: 0.5,
        bumpScale: 0.15,
      };
    case "cartilage":
      return {
        roughness: 0.28,
        metalness: 0.01,
        clearcoat: 0.7,
        clearcoatRoughness: 0.16,
        sheen: 0.45,
        sheenColor: "#bae6fd",
        sheenRoughness: 0.35,
        bumpScale: 0.05,
      };
    case "renal_capsule":
      return {
        roughness: 0.26,
        metalness: 0.02,
        clearcoat: 0.84,
        clearcoatRoughness: 0.12,
        sheen: 0.4,
        sheenColor: "#fda4af",
        sheenRoughness: 0.42,
        bumpScale: 0.09,
      };
    case "pancreas_lobular":
      return {
        roughness: 0.38,
        metalness: 0.01,
        clearcoat: 0.52,
        clearcoatRoughness: 0.25,
        sheen: 0.35,
        sheenColor: "#fde68a",
        sheenRoughness: 0.5,
        bumpScale: 0.18,
      };
    case "gland_vascular":
      return {
        roughness: 0.34,
        metalness: 0.02,
        clearcoat: 0.6,
        clearcoatRoughness: 0.2,
        sheen: 0.38,
        sheenColor: "#fecdd3",
        sheenRoughness: 0.48,
        bumpScale: 0.12,
      };
    case "mucosa_smooth":
      return {
        roughness: 0.32,
        metalness: 0.02,
        clearcoat: 0.68,
        clearcoatRoughness: 0.18,
        sheen: 0.42,
        sheenColor: "#fecaca",
        sheenRoughness: 0.44,
        bumpScale: 0.1,
      };
    case "skin_epidermis":
      return {
        roughness: 0.46,
        metalness: 0.01,
        clearcoat: 0.22,
        clearcoatRoughness: 0.48,
        sheen: 0.38,
        sheenColor: "#fed7aa",
        sheenRoughness: 0.58,
        bumpScale: 0.12,
      };
    case "skin_dermis":
      return {
        roughness: 0.4,
        metalness: 0.01,
        clearcoat: 0.42,
        clearcoatRoughness: 0.28,
        sheen: 0.36,
        sheenColor: "#fda4af",
        sheenRoughness: 0.52,
        bumpScale: 0.14,
      };
    case "skin_adipose":
      return {
        roughness: 0.34,
        metalness: 0.01,
        clearcoat: 0.58,
        clearcoatRoughness: 0.22,
        sheen: 0.3,
        sheenColor: "#fef08a",
        sheenRoughness: 0.46,
        bumpScale: 0.2,
      };
  }
}

function buildTissueFragEval(presetCode: number): string {
  switch (presetCode) {
    case 1: // muscle_striated
      return /* glsl */ `
{
  // Differentiate pale collagen tendons/aponeuroses from striated red muscle bellies
  float redness = clamp((diffuseColor.r - diffuseColor.g) * 3.2, 0.0, 1.0);
  vec3 fp = vTissuePos * vec3(190.0, 26.0, 190.0);
  float bundle = tFbm(fp + vec3(0.0, tNoise3(vTissuePos * 28.0) * 1.4, 0.0));
  float microFiber = sin((vTissuePos.x * 320.0 + vTissuePos.z * 320.0) + bundle * 7.0) * 0.5 + 0.5;
  float sarcomere = sin(vTissuePos.y * 540.0 + bundle * 3.5) * 0.5 + 0.5;
  float fiberPattern = mix(0.65 * bundle + 0.35 * microFiber, 0.72 * microFiber + 0.28 * sarcomere, redness);
  tissueBumpH = fiberPattern * mix(0.45, 1.0, redness);
  tissueColorMul = mix(
    vec3(0.92 + 0.14 * bundle),
    vec3(0.78 + 0.38 * fiberPattern, 0.72 + 0.30 * fiberPattern, 0.74 + 0.28 * fiberPattern),
    redness
  );
  tissueRoughMod = mix(-0.14, 0.08 * (1.0 - fiberPattern), redness);
  tissueSssTint = mix(vec3(0.02, 0.015, 0.01), vec3(0.11, 0.018, 0.016), redness);
}
`;
    case 2: // neural_tissue
      return /* glsl */ `
{
  float macroF = tFbm(vTissuePos * 42.0);
  float fineG = tFbm(vTissuePos * 145.0);
  // Subtle sulcal/vascular micro-capillary tint in crevices + cerebellar folia hint
  float folia = sin(vTissuePos.y * 280.0 + macroF * 4.0) * 0.5 + 0.5;
  float isCortex = clamp(1.0 - abs(diffuseColor.b - diffuseColor.r) * 1.4, 0.0, 1.0);
  float capNet = smoothstep(0.42, 0.56, abs(tNoise3(vTissuePos * 85.0) - 0.5) * 2.0);
  tissueBumpH = mix(fineG * 0.55 + folia * 0.25, macroF * 0.7 + fineG * 0.3, isCortex);
  vec3 warmVasc = mix(vec3(0.84, 0.76, 0.74), vec3(1.06, 1.03, 1.01), capNet);
  tissueColorMul = warmVasc * (0.90 + 0.18 * fineG);
  tissueRoughMod = (0.5 - fineG) * 0.10;
  tissueSssTint = vec3(0.07, 0.04, 0.055);
}
`;
    case 3: // myocardium
      return /* glsl */ `
{
  vec3 hp = vTissuePos * vec3(130.0, 48.0, 130.0);
  float helical = tFbm(hp + vec3(vTissuePos.y * 35.0));
  float capLine = smoothstep(0.12, 0.22, abs(tNoise3(vTissuePos * 95.0) - 0.5));
  tissueBumpH = helical * 0.78 + (1.0 - capLine) * 0.22;
  tissueColorMul = vec3(0.84 + 0.28 * helical, 0.78 + 0.22 * helical, 0.78 + 0.20 * helical);
  tissueColorMul *= mix(vec3(0.82, 0.55, 0.52), vec3(1.0), capLine);
  tissueRoughMod = -0.06 * helical;
  tissueSssTint = vec3(0.13, 0.022, 0.02);
}
`;
    case 4: // vessel_wall
      return /* glsl */ `
{
  float longGrain = tFbm(vTissuePos * vec3(45.0, 18.0, 45.0));
  float micro = tNoise3(vTissuePos * 160.0);
  tissueBumpH = 0.65 * longGrain + 0.35 * micro;
  tissueColorMul = vec3(0.90 + 0.18 * longGrain);
  tissueRoughMod = (0.5 - micro) * 0.08;
  tissueSssTint = diffuseColor.r > diffuseColor.b
    ? vec3(0.11, 0.018, 0.018)
    : vec3(0.02, 0.035, 0.10);
}
`;
    case 5: // lung_lobular
      return /* glsl */ `
{
  // Authentic secondary pulmonary lobule polygonal septa marbling
  float lobule = tCellEdge(vTissuePos * 58.0);
  float alveoli = tFbm(vTissuePos * 170.0);
  float septa = smoothstep(0.0, 0.26, lobule);
  tissueBumpH = septa * 0.68 + alveoli * 0.32;
  vec3 septaCol = vec3(0.66, 0.62, 0.66);
  vec3 lobuleCol = vec3(1.04, 0.96, 0.97) * (0.92 + 0.14 * alveoli);
  tissueColorMul = mix(septaCol, lobuleCol, septa);
  tissueRoughMod = mix(0.12, -0.04, septa);
  tissueSssTint = vec3(0.10, 0.038, 0.045);
}
`;
    case 6: // cartilage
      return /* glsl */ `
{
  float pearl = tFbm(vTissuePos * 60.0);
  tissueBumpH = pearl * 0.35;
  tissueColorMul = vec3(0.94 + 0.10 * pearl);
  tissueRoughMod = -0.04 * pearl;
  tissueSssTint = vec3(0.04, 0.07, 0.09);
}
`;
    case 7: // renal_capsule
      return /* glsl */ `
{
  float cortex = tFbm(vTissuePos * 75.0);
  float fine = tNoise3(vTissuePos * 185.0);
  tissueBumpH = cortex * 0.6 + fine * 0.4;
  tissueColorMul = vec3(0.86 + 0.24 * cortex);
  tissueRoughMod = (0.5 - cortex) * 0.06;
  tissueSssTint = vec3(0.12, 0.025, 0.02);
}
`;
    case 8: // pancreas_lobular
      return /* glsl */ `
{
  // Distinct cobblestone pancreatic acinar lobules
  float acini = tCellEdge(vTissuePos * 105.0);
  float dome = smoothstep(0.0, 0.55, acini);
  tissueBumpH = dome;
  tissueColorMul = mix(vec3(0.76, 0.64, 0.52), vec3(1.08, 1.02, 0.94), dome);
  tissueRoughMod = mix(0.14, -0.05, dome);
  tissueSssTint = vec3(0.09, 0.06, 0.025);
}
`;
    case 9: // gland_vascular
      return /* glsl */ `
{
  float lob = tCellEdge(vTissuePos * 72.0);
  float gran = tFbm(vTissuePos * 140.0);
  float mixVal = 0.55 * lob + 0.45 * gran;
  tissueBumpH = mixVal;
  tissueColorMul = vec3(0.84 + 0.26 * mixVal);
  tissueRoughMod = (0.5 - mixVal) * 0.08;
  tissueSssTint = vec3(0.10, 0.035, 0.03);
}
`;
    case 10: // mucosa_smooth
      return /* glsl */ `
{
  float rugae = tFbm(vTissuePos * 68.0);
  float micro = tNoise3(vTissuePos * 165.0);
  tissueBumpH = 0.72 * rugae + 0.28 * micro;
  tissueColorMul = vec3(0.88 + 0.20 * rugae);
  tissueRoughMod = -0.05 * rugae;
  tissueSssTint = vec3(0.10, 0.03, 0.035);
}
`;
    case 11: // skin_epidermis
      return /* glsl */ `
{
  // Skin pores & dermatoglyphic Langer micro-creases
  float pores = tCellEdge(vTissuePos * 135.0);
  float fine = tFbm(vTissuePos * 82.0);
  float crease = smoothstep(0.05, 0.35, pores);
  tissueBumpH = crease * 0.68 + fine * 0.32;
  tissueColorMul = mix(vec3(0.84, 0.78, 0.74), vec3(1.04, 1.01, 0.98), crease) * (0.94 + 0.10 * fine);
  tissueRoughMod = (0.5 - crease) * 0.08;
  tissueSssTint = vec3(0.09, 0.045, 0.028);
}
`;
    case 12: // skin_dermis
      return /* glsl */ `
{
  float collagen = tFbm(vTissuePos * 95.0);
  float elastin = tNoise3(vTissuePos * 200.0);
  tissueBumpH = 0.6 * collagen + 0.4 * elastin;
  tissueColorMul = vec3(0.88 + 0.22 * collagen);
  tissueRoughMod = (0.5 - collagen) * 0.08;
  tissueSssTint = vec3(0.10, 0.035, 0.035);
}
`;
    case 13: // skin_adipose
    default:
      return /* glsl */ `
{
  // Golden globular subcutaneous fat lobules
  float lobule = tCellEdge(vTissuePos * 46.0);
  float dome = pow(smoothstep(0.0, 0.75, lobule), 0.75);
  tissueBumpH = dome;
  tissueColorMul = mix(vec3(0.76, 0.56, 0.34), vec3(1.10, 1.04, 0.92), dome);
  tissueRoughMod = mix(0.14, -0.10, dome);
  tissueSssTint = vec3(0.09, 0.065, 0.018);
}
`;
  }
}

export function setTissueMaterialHighlightMode(
  mat: THREE.MeshPhysicalMaterial,
  highlightedOrDim: boolean,
) {
  const u = mat.userData.tissueIntensityUniform as { value: number } | undefined;
  if (u) {
    u.value = highlightedOrDim ? 0.35 : 1.0;
  }
}
