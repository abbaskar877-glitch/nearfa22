import { AXIAL_UNIVERSITY_BONES, type UniversityBoneDetail } from "./boneUniversityCore";
import { APPENDICULAR_UNIVERSITY_BONES } from "./boneUniversityLimbs";
import { SUB_BONE_UNIVERSITY_MAP } from "./boneUniversitySubBones";

export type { UniversityBoneDetail } from "./boneUniversityCore";

export const UNIVERSITY_BONE_MAP: Record<string, UniversityBoneDetail> = {
  ...AXIAL_UNIVERSITY_BONES,
  ...APPENDICULAR_UNIVERSITY_BONES,
};

/**
 * Resolves the deepest university-level medical anatomy dossier for a bone or specific GLB mesh.
 * E.g. clicking "right-scaphoid" returns the specific Scaphoid dossier; clicking "atlas-c1" returns Atlas C1;
 * clicking "right-femur" returns Femur.
 */
export function getUniversityBoneDetail(
  boneId: string,
  meshName?: string,
): UniversityBoneDetail | null {
  if (meshName) {
    const exact = SUB_BONE_UNIVERSITY_MAP[meshName];
    if (exact) return exact;

    const sideStripped = meshName.replace(/^(right|left)-/, "");
    const bySideStripped = SUB_BONE_UNIVERSITY_MAP[sideStripped];
    if (bySideStripped) return bySideStripped;
  }
  return UNIVERSITY_BONE_MAP[boneId] ?? null;
}
