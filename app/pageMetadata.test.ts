// @vitest-environment node
import { describe, expect, it } from "vitest";
import { metadata as battles } from "./(raids)/battles/page";
import { metadata as raids } from "./(raids)/raids/page";
import { metadata as research } from "./research/page";

describe("page metadata", () => {
  it.each([
    ["raids", raids, "Current Raid Bosses | ProfessorWillow"],
    ["battles", battles, "Max Battles | ProfessorWillow"],
    ["research", research, "Research Tasks & Rewards | ProfessorWillow"],
  ])("gives /%s its own tab title and canonical URL", (path, metadata, title) => {
    expect(metadata.title).toBe(title);
    expect(metadata.openGraph?.url).toBe(`https://professorwillow.me/${path}`);
    expect(metadata.description).toBeTruthy();
  });
});
