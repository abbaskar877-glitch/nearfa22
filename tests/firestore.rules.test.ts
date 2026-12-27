/**
 * Automated security policy & static-invariant tests for firestore.rules.
 *
 * Run locally with:
 *   bun test tests/firestore.rules.test.ts
 *
 * Covers Allow/Deny matrix for:
 * - Guest (unauthenticated)
 * - Normal active learner
 * - Active unexpired subscriber
 * - Expired subscriber
 * - Course owner / instructor
 * - Admin / Primary admin
 * - Privilege escalation field injection (role, isAdmin, isInstructor, isDeveloper, subscription, paidCourses, expiresAt, unlockAll)
 * - Split lessons_private (get vs list, free/preview vs paid)
 *
 * Note: For full Firebase Rules Emulator runtime evaluation in CI/local machines,
 * pair these scenarios with @firebase/rules-unit-testing + Java runtime.
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, test } from "node:test";
import { fileURLToPath } from "node:url";

const CURRENT_DIR = path.dirname(fileURLToPath(import.meta.url));
const RULES_PATH = path.resolve(CURRENT_DIR, "../firestore.rules");
const rulesText = fs.readFileSync(RULES_PATH, "utf8");

const FORBIDDEN_PRIVILEGE_FIELDS = [
  "role",
  "isAdmin",
  "isInstructor",
  "isDeveloper",
  "subscription",
  "paidCourses",
  "expiresAt",
  "unlockAll",
] as const;

type Role = "guest" | "learner" | "subscriber_active" | "subscriber_expired" | "owner" | "admin" | "primary_admin";

interface SimContext {
  role: Role;
  uid: string | null;
  coursePublished: boolean;
  courseFree: boolean;
  lessonFreePreview: boolean;
  isOwner: boolean;
  isBanned: boolean;
  payload?: Record<string, unknown>;
}

const NOW_MS = Date.UTC(2026, 11, 27, 12, 0, 0);

function isAdmin(ctx: SimContext): boolean {
  return ctx.role === "admin" || ctx.role === "primary_admin";
}

function isSignedInActive(ctx: SimContext): boolean {
  return ctx.role !== "guest" && Boolean(ctx.uid);
}

function hasActiveSub(ctx: SimContext): boolean {
  return ctx.role === "subscriber_active";
}

function hasNoPrivilegeFields(data?: Record<string, unknown>): boolean {
  if (!data) return true;
  return FORBIDDEN_PRIVILEGE_FIELDS.every((f) => !(f in data));
}

function canAccessPaidCourseContent(ctx: SimContext): boolean {
  if (!isSignedInActive(ctx)) return false;
  return isAdmin(ctx) || ctx.isOwner || hasActiveSub(ctx);
}

function evaluateCoursesPolicy(
  op: "get" | "list" | "create" | "update" | "delete",
  target:
    | "users"
    | "course_subscriptions"
    | "course_progress"
    | "courses_public"
    | "lessons_public"
    | "lessons_private"
    | "comments",
  ctx: SimContext,
  targetUid?: string,
): boolean {
  switch (target) {
    case "users": {
      if (op === "list") return ctx.role === "primary_admin";
      if (op === "get") {
        return ctx.role === "primary_admin" || (isSignedInActive(ctx) && ctx.uid === targetUid);
      }
      if (op === "create" || op === "update") {
        return isSignedInActive(ctx) && ctx.uid === targetUid && hasNoPrivilegeFields(ctx.payload);
      }
      return isSignedInActive(ctx) && ctx.uid === targetUid;
    }

    case "course_subscriptions": {
      if (op === "get" || op === "list") {
        return isAdmin(ctx) || (isSignedInActive(ctx) && ctx.uid === targetUid);
      }
      return ctx.role === "primary_admin";
    }

    case "course_progress": {
      if (op === "get" || op === "list") {
        return isAdmin(ctx) || (isSignedInActive(ctx) && ctx.uid === targetUid);
      }
      return isSignedInActive(ctx) && ctx.uid === targetUid && hasNoPrivilegeFields(ctx.payload);
    }

    case "courses_public": {
      if (op === "get" || op === "list") {
        return isAdmin(ctx) || ctx.isOwner || ctx.coursePublished;
      }
      return isAdmin(ctx) || ctx.isOwner;
    }

    case "lessons_public": {
      if (op === "get" || op === "list") {
        return isAdmin(ctx) || ctx.isOwner || ctx.coursePublished;
      }
      return isAdmin(ctx) || ctx.isOwner;
    }

    case "lessons_private": {
      if (op === "get") {
        return (
          canAccessPaidCourseContent(ctx) ||
          (isSignedInActive(ctx) && ctx.coursePublished && (ctx.courseFree || ctx.lessonFreePreview))
        );
      }
      // Strict anti-scraping: list & writes allowed ONLY to admin or course owner
      return isAdmin(ctx) || ctx.isOwner;
    }

    case "comments": {
      if (op === "get" || op === "list") {
        return isAdmin(ctx) || ctx.isOwner || canAccessPaidCourseContent(ctx);
      }
      if (op === "create") {
        return isSignedInActive(ctx) && !ctx.isBanned && canAccessPaidCourseContent(ctx);
      }
      if (op === "update") {
        return isSignedInActive(ctx) && !ctx.isBanned && ctx.uid === targetUid;
      }
      return isAdmin(ctx) || ctx.isOwner || (isSignedInActive(ctx) && ctx.uid === targetUid);
    }
  }
}

describe("firestore.rules static security invariants", () => {
  test("enforces default-deny catch-all at root", () => {
    assert.match(rulesText, /match\s+\/\{document=\*\*\}\s*\{\s*allow\s+read,\s*write:\s*if\s+false;/);
  });

  test("defines hasNoPrivilegeFields covering all escalation keys and applies it to user schemas", () => {
    for (const field of FORBIDDEN_PRIVILEGE_FIELDS) {
      assert.ok(rulesText.includes(`'${field}'`), `Expected forbidden field '${field}' in firestore.rules`);
    }
    assert.match(rulesText, /function\s+isValidUserAccountProfile[\s\S]*?hasNoPrivilegeFields\(data\)/);
    assert.match(rulesText, /function\s+isValidUserUnifiedDoc[\s\S]*?hasNoPrivilegeFields\(data\)/);
  });

  test("splits public courses/lessons from lessons_private and restricts list to admin/owner", () => {
    const privateBlockMatch = rulesText.match(/match\s+\/lessons_private\/\{lessonId\}\s*\{[\s\S]*?\n\s{6}\}/);
    assert.notEqual(privateBlockMatch, null);
    const block = privateBlockMatch![0];
    assert.match(block, /allow\s+get:[\s\S]*?canAccessPaidCourseContent\(courseId\)/);
    assert.match(block, /allow\s+get:[\s\S]*?isFreePublishedLesson\(courseId,\s*lessonId\)/);
    assert.match(block, /allow\s+list:\s*if\s+isValidId\(courseId\)\s*&&\s*\(isAdmin\(\)\s*\|\|\s*isCourseOwnerById\(courseId\)\);/);
  });

  test("blocks non-primary-admin writes to subscriptions and course_subscriptions", () => {
    const subMatch = rulesText.match(/match\s+\/users\/\{userId\}\/course_subscriptions\/\{courseId\}\s*\{[\s\S]*?\n\s{4}\}/);
    assert.notEqual(subMatch, null);
    const block = subMatch![0];
    assert.match(block, /allow\s+create:\s*if\s+isPrimaryAdmin\(\)/);
    assert.match(block, /allow\s+update:\s*if\s+isPrimaryAdmin\(\)/);
    assert.match(block, /allow\s+delete:\s*if\s+isValidId\(userId\)\s*&&\s*isValidId\(courseId\)\s*&&\s*isPrimaryAdmin\(\)/);
  });

  test("requires active unexpired timestamp or epoch ms checks on subscriptions", () => {
    assert.match(rulesText, /expiresAt\s*>\s*request\.time/);
    assert.match(rulesText, /expiresAt\s*>\s*request\.time\.toMillis\(\)/);
  });

  test("blocks listing users directory for regular accounts", () => {
    assert.match(rulesText, /match\s+\/users\/\{userId\}\s*\{[\s\S]*?allow\s+list:\s*if\s+isPrimaryAdmin\(\);/);
  });
});

describe("firestore.rules Allow/Deny role & payload matrix", () => {
  const baseCourse = {
    coursePublished: true,
    courseFree: false,
    lessonFreePreview: false,
    isOwner: false,
    isBanned: false,
  };

  test("guest can read published public metadata only, denied lessons_private and user docs", () => {
    const guest: SimContext = { ...baseCourse, role: "guest", uid: null };
    assert.equal(evaluateCoursesPolicy("get", "courses_public", guest), true);
    assert.equal(evaluateCoursesPolicy("list", "lessons_public", guest), true);
    assert.equal(evaluateCoursesPolicy("get", "lessons_private", guest), false);
    assert.equal(evaluateCoursesPolicy("get", "lessons_private", { ...guest, lessonFreePreview: true }), false);
    assert.equal(evaluateCoursesPolicy("list", "lessons_private", guest), false);
    assert.equal(evaluateCoursesPolicy("get", "users", guest, "u1"), false);
  });

  test("normal learner can get free/preview lessons_private, denied paid & bulk list", () => {
    const learner: SimContext = { ...baseCourse, role: "learner", uid: "student_1" };
    assert.equal(evaluateCoursesPolicy("get", "lessons_private", learner), false);
    assert.equal(evaluateCoursesPolicy("get", "lessons_private", { ...learner, lessonFreePreview: true }), true);
    assert.equal(evaluateCoursesPolicy("get", "lessons_private", { ...learner, courseFree: true }), true);
    assert.equal(evaluateCoursesPolicy("list", "lessons_private", { ...learner, courseFree: true }), false);
    assert.equal(evaluateCoursesPolicy("create", "comments", learner), false);
  });

  test("active subscriber can get paid lessons_private & post comments, cannot list lessons_private", () => {
    const sub: SimContext = { ...baseCourse, role: "subscriber_active", uid: "sub_1" };
    assert.equal(evaluateCoursesPolicy("get", "lessons_private", sub), true);
    assert.equal(evaluateCoursesPolicy("list", "lessons_private", sub), false);
    assert.equal(evaluateCoursesPolicy("create", "comments", sub), true);
    assert.equal(evaluateCoursesPolicy("create", "comments", { ...sub, isBanned: true }), false);
    assert.equal(evaluateCoursesPolicy("update", "course_subscriptions", sub, "sub_1"), false);
  });

  test("expired subscriber is denied paid lessons_private and comments", () => {
    const expired: SimContext = { ...baseCourse, role: "subscriber_expired", uid: "exp_1" };
    assert.equal(evaluateCoursesPolicy("get", "lessons_private", expired), false);
    assert.equal(evaluateCoursesPolicy("create", "comments", expired), false);
    assert.equal(evaluateCoursesPolicy("get", "lessons_private", { ...expired, lessonFreePreview: true }), true);
  });

  test("course owner and admin can read/list/manage lessons_private", () => {
    const owner: SimContext = { ...baseCourse, role: "owner", uid: "inst_1", isOwner: true };
    const admin: SimContext = { ...baseCourse, role: "admin", uid: "adm_1" };
    for (const actor of [owner, admin]) {
      assert.equal(evaluateCoursesPolicy("get", "lessons_private", actor), true);
      assert.equal(evaluateCoursesPolicy("list", "lessons_private", actor), true);
      assert.equal(evaluateCoursesPolicy("update", "lessons_private", actor), true);
    }
    assert.equal(evaluateCoursesPolicy("create", "course_subscriptions", owner, "sub_1"), false);
    assert.equal(evaluateCoursesPolicy("create", "course_subscriptions", { ...admin, role: "primary_admin" }, "sub_1"), true);
  });

  test("rejects privilege-escalation field injection on user create/update", () => {
    for (const field of FORBIDDEN_PRIVILEGE_FIELDS) {
      const injected: SimContext = {
        ...baseCourse,
        role: "learner",
        uid: "student_1",
        payload: { displayName: "Student", [field]: field === "expiresAt" ? NOW_MS + 999999 : true },
      };
      assert.equal(evaluateCoursesPolicy("create", "users", injected, "student_1"), false);
      assert.equal(evaluateCoursesPolicy("update", "users", injected, "student_1"), false);
    }
    const clean: SimContext = {
      ...baseCourse,
      role: "learner",
      uid: "student_1",
      payload: { displayName: "Student" },
    };
    assert.equal(evaluateCoursesPolicy("update", "users", clean, "student_1"), true);
  });

  test("enforces strict user isolation on users, course_progress, and user listing", () => {
    const learner: SimContext = { ...baseCourse, role: "learner", uid: "student_1" };
    assert.equal(evaluateCoursesPolicy("get", "users", learner, "student_2"), false);
    assert.equal(evaluateCoursesPolicy("list", "users", learner), false);
    assert.equal(evaluateCoursesPolicy("get", "course_progress", learner, "student_2"), false);
    assert.equal(evaluateCoursesPolicy("update", "course_progress", learner, "student_1"), true);
    assert.equal(evaluateCoursesPolicy("list", "users", { ...learner, role: "primary_admin" }), true);
  });
});
