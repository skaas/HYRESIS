/** 자연어 증거 후보를 개념 단면으로 정규화하기 위한 순수 계산 도우미. */

export function makeEvidenceKey(path, text) {
  return String(path || "") + "::" + String(text || "").trim();
}

export function buildEvidenceCatalog(files) {
  var catalog = {};
  var fileList = Array.isArray(files) ? files : Object.values(files || {});

  fileList.forEach(function collectFileCandidates(file) {
    var path = String((file && (file.path || file.name || file.id)) || "");
    var candidates = file && Array.isArray(file.candidates) ? file.candidates : [];
    candidates.forEach(function collectCandidate(candidate) {
      var text = typeof candidate === "string" ? candidate : String((candidate && (candidate.text || candidate.tag)) || "");
      var tag = typeof candidate === "string" ? candidate : String((candidate && (candidate.tag || candidate.text)) || "");
      var key = makeEvidenceKey(path, text);
      if (!tag || !text) {
        return;
      }
      if (!catalog[tag]) {
        catalog[tag] = [];
      }
      if (!catalog[tag].some(function hasSameEvidence(item) { return item.key === key; })) {
        catalog[tag].push({ key: key, path: path, text: text });
      }
    });
  });

  return catalog;
}

export function getEvidenceRequirement(files, tag) {
  var count = (buildEvidenceCatalog(files)[String(tag || "")] || []).length;
  return Math.min(3, count);
}
