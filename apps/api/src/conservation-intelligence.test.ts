import {describe,expect,it} from "vitest";
import {canTransitionIncident,compareObservationWindows} from "./conservation-intelligence.js";
describe("observation monitoring comparisons",()=>{
 it("compares recorded observation counts without implying population estimates",()=>{
  expect(compareObservationWindows(15,10)).toMatchObject({deltaPercent:50,trend:"rising"});
  expect(compareObservationWindows(8,10)).toMatchObject({deltaPercent:-20,trend:"falling"});
  expect(compareObservationWindows(10,10).trend).toBe("stable");
 });
 it("does not calculate a percentage without a baseline",()=>{
  expect(compareObservationWindows(3,0)).toMatchObject({deltaPercent:null,trend:"no_baseline"});
  expect(compareObservationWindows(0,0).trend).toBe("no_activity");
 });
});
describe("incident response lifecycle",()=>{
 it("requires ordered review and action before closure",()=>{
  expect(canTransitionIncident("reported","under_review")).toBe(true);
  expect(canTransitionIncident("under_review","actioned")).toBe(true);
  expect(canTransitionIncident("actioned","resolved")).toBe(true);
  expect(canTransitionIncident("reported","closed")).toBe(false);
  expect(canTransitionIncident("closed","resolved")).toBe(false);
 });
});
