export type HandFacing = "palm" | "back" | "side";
export type ThumbState = "out" | "up" | "across" | "tuck" | "pinch" | "curled";
export type FingerCurl = 0 | 0.35 | 0.65 | 1; // 0 = closed fist, 0.35 = hooked/bent, 0.65 = curved (C/O), 1 = fully extended

export interface FingerSpec {
  ext: FingerCurl;
  spread?: number; // degrees relative to vertical (-24 to +24)
  cross?: boolean; // crosses adjacent finger (e.g. R)
  touchThumb?: boolean; // tip meets thumb tip (e.g. F, O, D, 9, 8, 7, 6)
  bentBase?: boolean; // straight finger bent forward at knuckle (e.g. K, P, H, N, M)
}

export type SignMotionType =
  | "none"
  | "arc-j"
  | "zig-z"
  | "wave"
  | "nod"
  | "tap-chin"
  | "forward-chin"
  | "tap-forehead"
  | "circle-chest"
  | "tap-chest"
  | "push-out"
  | "pull-in"
  | "shake"
  | "twist"
  | "flick-up"
  | "two-hands-meet"
  | "circle-flat";

export type BodyZone =
  | "neutral"
  | "forehead"
  | "cheek"
  | "chin"
  | "chest"
  | "two-hands";

export interface SecondaryHandSpec {
  facing: HandFacing;
  rotation?: number; // degrees (-180 to 180)
  pitch?: number; // wrist X pitch degrees
  yaw?: number; // wrist Y yaw degrees
  thumb: ThumbState;
  index: FingerSpec;
  middle: FingerSpec;
  ring: FingerSpec;
  pinky: FingerSpec;
  handedness?: "left" | "right";
  position?: [number, number, number];
  handRotation?: [number, number, number];
  primaryOffset?: [number, number, number];
  primaryTilt?: [number, number, number];
}

export interface HandPose {
  facing: HandFacing;
  rotation?: number; // degrees (-180 to 180)
  pitch?: number; // wrist X pitch degrees
  yaw?: number; // wrist Y yaw degrees
  thumb: ThumbState;
  index: FingerSpec;
  middle: FingerSpec;
  ring: FingerSpec;
  pinky: FingerSpec;
  bodyZone?: BodyZone;
  motion?: SignMotionType;
  motionHintAr?: string;
  secondaryPose?: SecondaryHandSpec;
}

export type SignCategory =
  | "asl"
  | "arsl"
  | "number"
  | "greeting"
  | "family"
  | "daily"
  | "question"
  | "world-alphabet"
  | "international";

export interface SignEntry {
  id: string;
  category: SignCategory;
  languageId?: string;
  symbol: string;
  labelAr: string;
  labelEn?: string;
  shapeAr: string;
  stepsAr: string[];
  tipAr?: string;
  pose: HandPose;
}

export interface SignModule {
  id: string;
  number: number;
  titleAr: string;
  subtitleAr: string;
  descriptionAr: string;
  signIds: string[];
}

export type WorldSignRegion =
  | "arab-mideast"
  | "europe"
  | "americas"
  | "asia-pacific"
  | "africa"
  | "global";

export type SignHandSystemType = "one-handed" | "two-handed" | "mixed";

export interface SignAlphabetSystem {
  id: string;
  nameAr: string;
  nativeName: string;
  shortCode: string;
  iso639_3: string;
  region: WorldSignRegion;
  handType: SignHandSystemType;
  scriptDirection: "ltr" | "rtl";
  scriptNameAr: string;
  familyAr: string;
  authenticityNoteAr: string;
  sampleWords: string[];
  entries: SignEntry[];
}

export interface WorldSignLanguageMeta {
  id: string;
  countryAr: string;
  nameAr: string;
  nativeName: string;
  code: string;
  iso639_3: string;
  region: WorldSignRegion;
  familyAr: string;
  handType: SignHandSystemType;
  alphabetSystemId: string;
  historicalNoteAr: string;
}
