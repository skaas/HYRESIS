function getCandidateTag(candidate) {
  return typeof candidate === "string"
    ? String(candidate || "")
    : String((candidate && (candidate.tag || candidate.text)) || "");
}

function getUniqueCandidateTags(candidates) {
  var tags = [];
  (Array.isArray(candidates) ? candidates : []).forEach(function collectTag(candidate) {
    var tag = getCandidateTag(candidate);
    if (tag && tags.indexOf(tag) === -1) {
      tags.push(tag);
    }
  });
  return tags;
}

export function getEvidenceClassificationOptions(fileSpec, files, minimumOptionCount) {
  var fileOptions = getUniqueCandidateTags((fileSpec || {}).candidates);
  var minimum = Math.max(1, Number(minimumOptionCount) || 3);
  if (fileOptions.length >= minimum) {
    return fileOptions;
  }

  var blockOptions = [];
  Object.keys(files || {}).forEach(function collectBlockTags(fileName) {
    getUniqueCandidateTags((files[fileName] || {}).candidates).forEach(function appendBlockTag(tag) {
      if (blockOptions.indexOf(tag) === -1) {
        blockOptions.push(tag);
      }
    });
  });
  if (blockOptions.length <= fileOptions.length) {
    return fileOptions;
  }

  var selected = new Set(fileOptions);
  var optionIndexes = fileOptions
    .map(function toBlockIndex(tag) { return blockOptions.indexOf(tag); })
    .filter(function keepKnownIndex(index) { return index >= 0; });
  var anchor = optionIndexes.length > 0 ? Math.min.apply(Math, optionIndexes) : 0;
  var targetCount = Math.min(minimum, blockOptions.length);
  var distance = 1;

  while (selected.size < targetCount && distance < blockOptions.length) {
    var before = anchor - distance;
    var after = anchor + distance;
    if (before >= 0) {
      selected.add(blockOptions[before]);
    }
    if (selected.size < targetCount && after < blockOptions.length) {
      selected.add(blockOptions[after]);
    }
    distance += 1;
  }

  blockOptions.forEach(function fillRemainingOptions(tag) {
    if (selected.size < targetCount) {
      selected.add(tag);
    }
  });
  return blockOptions.filter(function keepSelectedOption(tag) {
    return selected.has(tag);
  });
}
