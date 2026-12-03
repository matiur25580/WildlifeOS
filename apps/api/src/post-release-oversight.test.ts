import assert from "node:assert/strict";
import {describe,it} from "node:test";
import {summarizePostReleaseMonitoring} from "./post-release-oversight.js";
describe("post-release monitoring oversight",()=>{
 it("summarizes reviewed and pending observations without inventing a baseline",()=>{
  assert.deepEqual(summarizePostReleaseMonitoring({releasedCases:8,observations:12,pendingReview:3,verified:6,followUpRequired:3,healthy:7,needsFollowUp:3,unobserved:1,deceased:1}),{releasedCases:8,observations:12,pendingReview:3,verified:6,followUpRequired:3,healthy:7,needsFollowUp:3,unobserved:1,deceased:1,reviewed:9,coveragePercent:75});
 });
 it("returns null coverage when no observations exist",()=>{
  assert.equal(summarizePostReleaseMonitoring({releasedCases:0,observations:0,pendingReview:0,verified:0,followUpRequired:0,healthy:0,needsFollowUp:0,unobserved:0,deceased:0}).coveragePercent,null);
 });
 it("bounds review coverage to observed records",()=>{
  assert.equal(summarizePostReleaseMonitoring({releasedCases:1,observations:2,pendingReview:0,verified:8,followUpRequired:1,healthy:0,needsFollowUp:0,unobserved:0,deceased:0}).coveragePercent,100);
 });
});
