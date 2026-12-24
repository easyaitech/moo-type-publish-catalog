import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { summarize } from "../merge.js";
import {
  CHRISTMAS_HOLD_JOB_IDS,
  CHRISTMAS_HOLD_NOTICE,
  boardSummary,
  christmasHoldActive,
  holdNotice,
  isHeldBack,
  listedVideos,
} from "../publish-hold.js";

const christmasA = {
  job_id: "job-zora1798003166t385299",
  folder_title: "INTJ × INFJ 圣诞节特别篇",
  stage: "WAITING_MANUAL_PUBLISH",
  publish_link: "",
};
const christmasB = {
  job_id: "job-zora1798010343t878419",
  folder_title: "INFJ 绿老头圣诞树",
  stage: "WAITING_MANUAL_PUBLISH",
  publish_link: "",
};
const otherWaiting = {
  job_id: "job-zora1797856035t237969",
  folder_title: "当 ISFP 想存钱时",
  stage: "WAITING_MANUAL_PUBLISH",
  publish_link: "",
};
const alreadyPublished = {
  job_id: "job-zora1797224024t351659",
  folder_title: "恋爱显眼包",
  stage: "PUBLISHED",
  publish_link: "https://www.tiktok.com/@moo/video/1",
};

function published(video) {
  return {
    ...video,
    stage: "PUBLISHED",
    publish_link: `https://www.tiktok.com/@moo/video/${video.job_id.slice(-4)}`,
  };
}

test("catalog last two entries are the Christmas cuts named in the hold", () => {
  const catalog = JSON.parse(readFileSync(new URL("../catalog.json", import.meta.url), "utf8"));
  const lastTwo = catalog.videos.slice(-2);
  assert.deepEqual(
    lastTwo.map((video) => video.job_id),
    CHRISTMAS_HOLD_JOB_IDS,
  );
  assert.deepEqual(
    lastTwo.map((video) => video.folder_title),
    ["INTJ × INFJ 圣诞节特别篇", "INFJ 绿老头圣诞树"],
  );
});

test("while either Christmas cut is waiting, other unpublished items stay hidden", () => {
  const videos = [alreadyPublished, otherWaiting, christmasA, christmasB];
  assert.equal(christmasHoldActive(videos), true);
  assert.equal(holdNotice(videos), CHRISTMAS_HOLD_NOTICE);
  assert.equal(isHeldBack(otherWaiting, videos), true);
  assert.equal(isHeldBack(christmasA, videos), false);
  assert.equal(isHeldBack(alreadyPublished, videos), false);
  assert.deepEqual(
    listedVideos(videos).map((video) => video.job_id),
    [alreadyPublished.job_id, christmasA.job_id, christmasB.job_id],
  );
  const summary = boardSummary(videos, summarize);
  assert.equal(summary.total, 4);
  assert.equal(summary.listed_total, 3);
  assert.equal(summary.waiting_manual_publish, 2);
  assert.equal(summary.published_with_link, 1);
});

test("publishing only one Christmas cut keeps the other waiting items hidden", () => {
  const videos = [alreadyPublished, otherWaiting, published(christmasA), christmasB];
  assert.equal(christmasHoldActive(videos), true);
  assert.deepEqual(
    listedVideos(videos).map((video) => video.folder_title),
    ["恋爱显眼包", "INTJ × INFJ 圣诞节特别篇", "INFJ 绿老头圣诞树"],
  );
  assert.equal(boardSummary(videos, summarize).waiting_manual_publish, 1);
});

test("after both Christmas cuts are published, the rest of the waiting list comes back", () => {
  const videos = [alreadyPublished, otherWaiting, published(christmasA), published(christmasB)];
  assert.equal(christmasHoldActive(videos), false);
  assert.equal(holdNotice(videos), "");
  assert.equal(isHeldBack(otherWaiting, videos), false);
  assert.deepEqual(
    listedVideos(videos).map((video) => video.job_id),
    videos.map((video) => video.job_id),
  );
  const summary = boardSummary(videos, summarize);
  assert.equal(summary.listed_total, 4);
  assert.equal(summary.waiting_manual_publish, 1);
  assert.equal(summary.published_with_link, 3);
});

test("without synchronized publish links, the hold stays off so copy and downloads remain reachable", () => {
  const catalogOnly = [
    { ...alreadyPublished, stage: "WAITING_MANUAL_PUBLISH", publish_link: "" },
    otherWaiting,
    christmasA,
    christmasB,
  ];
  const unsynced = { synced: false };
  assert.equal(christmasHoldActive(catalogOnly, unsynced), false);
  assert.equal(holdNotice(catalogOnly, unsynced), "");
  assert.equal(isHeldBack(otherWaiting, catalogOnly, unsynced), false);
  assert.deepEqual(
    listedVideos(catalogOnly, unsynced).map((video) => video.job_id),
    catalogOnly.map((video) => video.job_id),
  );
  const summary = boardSummary(catalogOnly, summarize, unsynced);
  assert.equal(summary.listed_total, 4);
  assert.equal(summary.waiting_manual_publish, 4);
});

test("the page uses the hold for the list, waiting count, and a short notice", () => {
  const app = readFileSync(new URL("../app.js", import.meta.url), "utf8");
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  assert.match(app, /listedVideos/);
  assert.match(app, /boardSummary/);
  assert.match(app, /holdNotice/);
  assert.match(app, /synced: state\.apiOk/);
  assert.match(html, /app\.js\?v=20261224b/);
});
