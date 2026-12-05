import { test } from "node:test";
import assert from "node:assert/strict";
import { isIconName } from "@/components/ui/icon-paths";
import { navGroupsFor } from "./nav-rules";
import { modulesFor, tabItems } from "./modules";
import type { Role } from "./types";

const ROLES: readonly Role[] = ["STUDENT", "SCHOOL_ADMIN", "SUPER_ADMIN", "REGION_ADMIN", "SPONSOR"];

test("setiap ikon di modules & nav-rules adalah IconName yang dikenal", () => {
  const unknown: string[] = [];
  for (const role of ROLES) {
    for (const entry of modulesFor(role)) if (!isIconName(entry.icon)) unknown.push(`modul ${role}/${entry.key}: ${entry.icon}`);
    for (const tab of tabItems(role)) if (!isIconName(tab.icon)) unknown.push(`tab ${role}/${tab.key}: ${tab.icon}`);
    for (const group of navGroupsFor(role, undefined, { schoolSelected: true, demo: false })) {
      for (const item of group.items) if (!isIconName(item.icon)) unknown.push(`nav ${role}/${item.key}: ${item.icon}`);
    }
  }
  assert.deepEqual(unknown, []);
});
