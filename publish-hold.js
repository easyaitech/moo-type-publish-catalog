/**
 * Temporary board hold: while either Christmas cut is still waiting,
 * hide every other unpublished item. Published cards stay visible.
 * After both Christmas cuts have a publish link, the hold lifts itself.
 */

export const CHRISTMAS_HOLD_JOB_IDS = [
  "job-zora1798003166t385299", // INTJ × INFJ 圣诞节特别篇
  "job-zora1798010343t878419", // INFJ 绿老头圣诞树
];

export const CHRISTMAS_HOLD_NOTICE =
  "现在先发两条圣诞成片。这两条都发出去之后，其余待发布会再出现。";

function jobId(video) {
  return String(video?.job_id || "");
}

function isPublished(video) {
  return Boolean(video?.publish_link);
}

function isWaiting(video) {
  return !isPublished(video) && (video?.stage || "WAITING_MANUAL_PUBLISH") === "WAITING_MANUAL_PUBLISH";
}

function publicationSynced(options) {
  return options?.synced !== false;
}

/** True while at least one Christmas cut is still on the board and unpublished. */
export function christmasHoldActive(videos, options) {
  if (!publicationSynced(options)) return false;
  const list = Array.isArray(videos) ? videos : [];
  const byId = new Map(list.map((video) => [jobId(video), video]));
  return CHRISTMAS_HOLD_JOB_IDS.some((id) => {
    const video = byId.get(id);
    return Boolean(video) && !isPublished(video);
  });
}

/** Unpublished items that are not one of the two Christmas cuts. */
export function isHeldBack(video, videos, options) {
  if (!christmasHoldActive(videos, options)) return false;
  if (isPublished(video)) return false;
  return !CHRISTMAS_HOLD_JOB_IDS.includes(jobId(video));
}

export function listedVideos(videos, options) {
  const list = Array.isArray(videos) ? videos : [];
  return list.filter((video) => !isHeldBack(video, list, options));
}

export function holdNotice(videos, options) {
  return christmasHoldActive(videos, options) ? CHRISTMAS_HOLD_NOTICE : "";
}

/**
 * Counts the friend should see while the hold is on.
 * Catalog size stays the real total; waiting and "全部" follow the visible list.
 * Without synchronized publish links, keep the full catalog so copy and downloads stay reachable.
 */
export function boardSummary(videos, summarize, options) {
  const list = Array.isArray(videos) ? videos : [];
  const full = summarize(list);
  const listed = listedVideos(list, options);
  return {
    ...full,
    listed_total: listed.length,
    waiting_manual_publish: listed.filter(isWaiting).length,
  };
}
