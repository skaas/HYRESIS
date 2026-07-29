export function createEmptyFinalChainOrder(length) {
  return new Array(Math.max(0, Number(length) || 0)).fill("");
}

export function placeFinalChainFragment(order, slotIndex, fragmentId) {
  var next = Array.isArray(order) ? order.slice() : [];
  var safeIndex = Number(slotIndex);
  var id = String(fragmentId || "");
  var previousIndex = next.indexOf(id);

  if (!Number.isInteger(safeIndex) || safeIndex < 0 || safeIndex >= next.length || !id) {
    return next;
  }
  if (previousIndex !== -1) {
    next[previousIndex] = "";
  }
  next[safeIndex] = id;
  return next;
}

export function clearFinalChainSlot(order, slotIndex) {
  var next = Array.isArray(order) ? order.slice() : [];
  var safeIndex = Number(slotIndex);
  if (Number.isInteger(safeIndex) && safeIndex >= 0 && safeIndex < next.length) {
    next[safeIndex] = "";
  }
  return next;
}

export function isFinalChainFilled(order, expectedLength) {
  return (
    Array.isArray(order) &&
    order.length === Number(expectedLength || 0) &&
    order.every(function hasFragment(id) { return Boolean(String(id || "")); })
  );
}

export function isFinalChainCorrect(order, expectedOrder) {
  var expected = Array.isArray(expectedOrder) ? expectedOrder : [];
  return (
    isFinalChainFilled(order, expected.length) &&
    order.every(function matchesExpected(id, index) {
      return String(id || "") === String(expected[index] || "");
    })
  );
}
