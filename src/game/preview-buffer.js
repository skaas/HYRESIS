import { makeEvidenceKey } from "./evidence-normalization.js?v=20260905-evidence-normalization";

/** PREVIEW BUFFER 렌더러: 생활 기록의 증거 구절을 링크 버튼으로 치환해 출력한다. */

function getFileNameFromPath(path) {
  var text = String(path || "");
  var lastSlash = text.lastIndexOf("/");
  return lastSlash >= 0 ? text.slice(lastSlash + 1) : text;
}

function formatPreviewLineNumber(index) {
  var safeIndex = Math.max(1, Number(index) || 1);
  return String(safeIndex).padStart(2, "0");
}

function extractLeadingPreviewMeta(lines) {
  var safeLines = Array.isArray(lines) ? lines : [];
  var cursor = 0;
  var meta = {
    fragment: "",
    sourceTrace: "",
    projectionClass: "",
  };

  while (cursor < safeLines.length) {
    var text = String(safeLines[cursor] || "").trim();
    if (text.indexOf("fragment ") === 0 && !meta.fragment) {
      meta.fragment = text;
      cursor += 1;
      continue;
    }
    if (text.indexOf("source trace:") === 0 && !meta.sourceTrace) {
      meta.sourceTrace = text.slice("source trace:".length).trim();
      cursor += 1;
      continue;
    }
    if (text.indexOf("projection class:") === 0 && !meta.projectionClass) {
      meta.projectionClass = text.slice("projection class:".length).trim();
      cursor += 1;
      continue;
    }
    break;
  }

  return {
    meta: meta,
    bodyLines: safeLines.slice(cursor),
  };
}

function getPreviewLineKind(line, inProjectionNote) {
  var text = String(line || "").trim();

  if (!text) {
    return inProjectionNote ? "note-gap" : "blank";
  }
  if (text === "state projection note") {
    return "note-head";
  }
  if (text.indexOf("hashline=") === 0) {
    return "hashline";
  }
  if (/^\[[0-9.]+초 정적\]$/.test(text)) {
    return "cue";
  }
  if (text.indexOf("fragment ") === 0 || text.indexOf("source trace:") === 0 || text.indexOf("projection class:") === 0) {
    return "meta";
  }
  if (/^[^:]{1,24}:\s*"/.test(text)) {
    return "dialogue";
  }
  if (/[=⇒∧]/.test(text)) {
    return "formula";
  }
  if (inProjectionNote) {
    return "note";
  }
  return "body";
}

function renderPreviewDialogueLine(container, line, candidates, sourcePath, collectedTags, evidenceProgressByTag, selectedEvidenceKey, profileMap, selectedProfileId) {
  var text = String(line || "");
  var colonIndex = text.indexOf(":");
  var speaker = "";
  var dialogue = "";
  var speakerNode = null;
  var dividerNode = null;
  var bodyNode = null;
  var safeProfiles = profileMap || {};
  var activeProfileId = String(selectedProfileId || "");
  var speakerProfile = null;

  if (colonIndex === -1) {
    return renderPreviewLineWithLinks(container, line, candidates, sourcePath, collectedTags, evidenceProgressByTag, selectedEvidenceKey);
  }

  speaker = text.slice(0, colonIndex).trim();
  dialogue = text.slice(colonIndex + 1).trim();
  speakerProfile = safeProfiles && safeProfiles[speaker] ? safeProfiles[speaker] : null;
  if (dialogue[0] === "\"" && dialogue[dialogue.length - 1] === "\"") {
    dialogue = dialogue.slice(1, -1);
  }

  if (speakerProfile) {
    speakerNode = document.createElement("button");
    speakerNode.type = "button";
    speakerNode.className = "preview-dialogue-speaker preview-profile-link";
    speakerNode.dataset.profile = speaker;
    speakerNode.textContent = speaker;
    if (activeProfileId && activeProfileId === speaker) {
      speakerNode.classList.add("is-active");
    }
  } else {
    speakerNode = document.createElement("span");
    speakerNode.className = "preview-dialogue-speaker";
    speakerNode.textContent = speaker;
  }

  dividerNode = document.createElement("span");
  dividerNode.className = "preview-dialogue-divider";
  dividerNode.textContent = "";

  bodyNode = document.createElement("span");
  bodyNode.className = "preview-dialogue-body";

  container.appendChild(speakerNode);
  container.appendChild(dividerNode);
  container.appendChild(bodyNode);

  return renderPreviewLineWithLinks(bodyNode, dialogue, candidates, sourcePath, collectedTags, evidenceProgressByTag, selectedEvidenceKey);
}

function normalizePreviewCandidate(candidate) {
  if (typeof candidate === "string") {
    return {
      text: candidate,
      tag: candidate,
    };
  }
  if (candidate && typeof candidate === "object") {
    return {
      text: String(candidate.text || candidate.tag || ""),
      tag: String(candidate.tag || candidate.text || ""),
    };
  }
  return {
    text: "",
    tag: "",
  };
}

/** 단일 로그 라인을 분해해 후보 태그 링크 버튼으로 삽입한다. */
function renderPreviewLineWithLinks(container, line, candidates, sourcePath, collectedTags, evidenceProgressByTag, selectedEvidenceKey) {
  var text = String(line || "");
  var sortedCandidates = (candidates || []).map(normalizePreviewCandidate).filter(function keepCandidate(candidate) {
    return Boolean(candidate.text) && Boolean(candidate.tag);
  }).sort(function sortByLenDesc(a, b) {
    return String(b.text).length - String(a.text).length;
  });
  var matchedTags = {};
  var cursor = 0;

  while (cursor < text.length) {
    var matchedCandidate = null;
    var tagIndex = 0;
    while (tagIndex < sortedCandidates.length) {
      var currentCandidate = sortedCandidates[tagIndex];
      var currentText = String(currentCandidate.text || "");
      if (currentText && text.slice(cursor, cursor + currentText.length) === currentText) {
        matchedCandidate = currentCandidate;
        break;
      }
      tagIndex += 1;
    }

    if (!matchedCandidate) {
      container.appendChild(document.createTextNode(text[cursor]));
      cursor += 1;
      continue;
    }

    var tagButton = document.createElement("button");
    var progress = (evidenceProgressByTag || {})[matchedCandidate.tag] || {};
    var evidenceKey = makeEvidenceKey(sourcePath, matchedCandidate.text);
    var isNormalized = (collectedTags || []).indexOf(matchedCandidate.tag) !== -1;
    var isCollected = isNormalized || (progress.collectedKeys || []).indexOf(evidenceKey) !== -1;
    var isSelectedForClassification = !isCollected && evidenceKey === String(selectedEvidenceKey || "");
    tagButton.type = "button";
    tagButton.className = "preview-tag-link";
    tagButton.dataset.tag = matchedCandidate.tag;
    tagButton.dataset.evidenceText = matchedCandidate.text;
    tagButton.dataset.path = sourcePath || "";
    tagButton.appendChild(document.createTextNode(matchedCandidate.text));
    tagButton.title = isNormalized
      ? "정규화 완료 · " + matchedCandidate.tag
      : (isCollected
        ? matchedCandidate.tag + " 후보 " + String(progress.count || 0) + "/" + String(progress.required || 0)
        : (isSelectedForClassification ? "의미 분류 대기 중" : "의미를 분류할 구절"));
    tagButton.setAttribute(
      "aria-label",
      isNormalized
        ? matchedCandidate.text + ", " + matchedCandidate.tag + " 개념으로 정규화됨"
        : (isCollected
          ? matchedCandidate.text + ", " + matchedCandidate.tag + " 개념 후보의 증거 " + String(progress.count || 0) + "/" + String(progress.required || 0)
        : matchedCandidate.text + (isSelectedForClassification ? ", 분류할 구절로 선택됨" : ", 의미 분류를 위해 선택")
        )
    );
    if (isSelectedForClassification) {
      tagButton.classList.add("is-awaiting-classification");
    }
    if (isCollected) {
      var mappingNode = document.createElement("span");
      mappingNode.className = "preview-tag-mapping";
      mappingNode.textContent = isNormalized
        ? "· " + matchedCandidate.tag
        : "· " + matchedCandidate.tag + " " + String(progress.count || 0) + "/" + String(progress.required || 0);
      mappingNode.setAttribute("aria-hidden", "true");
      tagButton.appendChild(mappingNode);
      tagButton.classList.add("is-collected");
    }
    container.appendChild(tagButton);
    matchedTags[matchedCandidate.tag] = true;
    cursor += matchedCandidate.text.length;
  }

  return matchedTags;
}

/** PREVIEW BUFFER 전체 라인을 태그 링크 포함 형태로 렌더링한다. */
export function renderPreviewBufferWithTagLinks(options) {
  var container = options && options.container;
  var path = options && options.path;
  var lines = options && options.lines;
  var fileSpecByPath = (options && options.fileSpecByPath) || {};
  var collectedTags = (options && options.collectedTags) || [];
  var evidenceProgressByTag = (options && options.evidenceProgressByTag) || {};
  var selectedEvidenceKey = String((options && options.selectedEvidenceKey) || "");
  var extractedPreview = extractLeadingPreviewMeta(lines);
  var safeLines = extractedPreview.bodyLines.filter(function hideIntegrityMetadata(line) {
    return String(line || "").trim().indexOf("hashline=") !== 0;
  });
  var fileSpec = fileSpecByPath[path] || null;
  var candidates = fileSpec && Array.isArray(fileSpec.candidates) ? fileSpec.candidates.slice() : [];
  var lineIndex = 0;
  var matchedTags = {};
  var matchedInLine = null;
  var inProjectionNote = false;
  var lineKind = "";
  var speakerProfiles = (options && options.speakerProfiles) || {};
  var selectedProfileId = (options && options.selectedProfileId) || "";
  var shell = null;
  var toolbar = null;
  var titleNode = null;
  var body = null;
  var metaSummaryNode = null;
  var lineNumberNode = null;
  var contentNode = null;
  var safePath = String(path || "");
  var fileName = getFileNameFromPath(safePath);
  var previewMeta = extractedPreview.meta;
  var headerParts = [];

  if (!container) {
    return;
  }

  container.innerHTML = "";
  container.classList.add("is-structured-preview");
  shell = document.createElement("section");
  shell.className = "preview-file-shell";

  toolbar = document.createElement("header");
  toolbar.className = "preview-file-toolbar";

  titleNode = document.createElement("div");
  titleNode.className = "preview-file-title";
  titleNode.textContent = fileName || "preview.log";

  if (previewMeta.fragment) {
    headerParts.push(previewMeta.fragment);
  }
  if (previewMeta.sourceTrace) {
    headerParts.push("source " + previewMeta.sourceTrace);
  }
  if (previewMeta.projectionClass) {
    headerParts.push("class " + previewMeta.projectionClass);
  }
  if (fileSpec && fileSpec.sourceLabel) {
    headerParts.push("출처 " + fileSpec.sourceLabel);
  }
  metaSummaryNode = document.createElement("div");
  metaSummaryNode.className = "preview-file-summary";
  metaSummaryNode.textContent = headerParts.join("  |  ");

  toolbar.appendChild(titleNode);
  if (headerParts.length > 0) {
    toolbar.appendChild(metaSummaryNode);
  }
  shell.appendChild(toolbar);

  body = document.createElement("div");
  body.className = "preview-file-body";
  shell.appendChild(body);

  while (lineIndex < safeLines.length) {
    var row = document.createElement("div");
    lineKind = getPreviewLineKind(safeLines[lineIndex], inProjectionNote);
    row.className = "preview-line preview-line-" + lineKind;
    row.dataset.lineNumber = String(lineIndex + 1);
    lineNumberNode = document.createElement("span");
    lineNumberNode.className = "preview-line-number";
    lineNumberNode.textContent = formatPreviewLineNumber(lineIndex + 1);
    contentNode = document.createElement("div");
    contentNode.className = "preview-line-content";
    row.appendChild(lineNumberNode);
    row.appendChild(contentNode);
    if (lineKind === "note-head") {
      inProjectionNote = true;
    } else if (lineKind === "hashline") {
      inProjectionNote = false;
    }
    if (lineKind === "dialogue") {
      matchedInLine = renderPreviewDialogueLine(
        contentNode,
        safeLines[lineIndex],
        candidates,
        path,
        collectedTags,
        evidenceProgressByTag,
        selectedEvidenceKey,
        speakerProfiles,
        selectedProfileId,
      );
    } else {
      matchedInLine = renderPreviewLineWithLinks(contentNode, safeLines[lineIndex], candidates, path, collectedTags, evidenceProgressByTag, selectedEvidenceKey);
    }
    Object.keys(matchedInLine).forEach(function markMatched(tag) {
      matchedTags[tag] = true;
    });
    body.appendChild(row);
    lineIndex += 1;
  }

  container.appendChild(shell);
}
