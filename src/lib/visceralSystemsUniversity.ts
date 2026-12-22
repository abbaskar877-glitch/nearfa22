import {
  VISCERAL_UNIVERSITY_PART1,
  type UniversityVisceralDetail,
} from "./visceralUniversityPart1";
import { VISCERAL_UNIVERSITY_PART2 } from "./visceralUniversityPart2";

export type { UniversityVisceralDetail };

export const VISCERAL_UNIVERSITY_BY_ID: Record<string, UniversityVisceralDetail> = {
  ...VISCERAL_UNIVERSITY_PART1,
  ...VISCERAL_UNIVERSITY_PART2,
};

export function getUniversityVisceralDetail(
  id: string,
): UniversityVisceralDetail | null {
  return VISCERAL_UNIVERSITY_BY_ID[id] ?? null;
}
