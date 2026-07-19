/**
 * 합성 엔진: 순수 함수 기반 태그/수식 처리 유틸리티.
 *
 * 핵심 계약:
 * - selection[0]은 연산자(함수 head)로 해석한다.
 * - selection[1..]은 연산자 시그니처에 맞는 인자다.
 * - 이 모듈은 상태를 직접 변경하지 않고 계산 결과만 반환한다.
 */

/** 복합 태그에서 연산자 head를 추출한다. 예: 도움(인간) -> 도움 */
export function getTagHead(tag) {
  var text = String(tag || "");
  var idx = text.indexOf("(");
  if (idx <= 0) {
    return text;
  }
  return text.slice(0, idx);
}

/**
 * 플레이어가 합성 도크에 직접 놓는 재료만 반환한다.
 * `whenAll`은 추론 전제까지 포함할 수 있고, `combine`은 실제 연산자/인자만 담는다.
 */
export function getRuleFusionMaterials(rule) {
  if (rule && Array.isArray(rule.combine) && rule.combine.length > 0) {
    return rule.combine.slice();
  }
  return rule && Array.isArray(rule.whenAll) ? rule.whenAll.slice() : [];
}

/**
 * 명시적 조합 규칙에서 현재까지 사용한 재료를 제외한 유효 후보를 계산한다.
 * 규칙의 재료 순서는 의미가 없지만 같은 재료가 여러 번 나오면 개수는 보존한다.
 */
export function getExplicitFusionCandidates(rules, operatorTag, filledArgs) {
  var safeRules = Array.isArray(rules) ? rules : [];
  var operator = String(operatorTag || "");
  var operatorHead = getTagHead(operator);
  var matched = false;
  var candidates = [];

  safeRules.forEach(function inspectRule(rule) {
    var materials = getRuleFusionMaterials(rule);
    var operatorIndex = materials.indexOf(operator);
    var compatible = true;
    if (!rule || getTagHead(rule.result) !== operatorHead || operatorIndex === -1) {
      return;
    }
    matched = true;
    materials.splice(operatorIndex, 1);
    (Array.isArray(filledArgs) ? filledArgs : []).filter(Boolean).forEach(function consumeFilled(tag) {
      var filledIndex = materials.indexOf(tag);
      if (filledIndex === -1) {
        compatible = false;
        return;
      }
      materials.splice(filledIndex, 1);
    });
    if (!compatible) {
      return;
    }
    materials.forEach(function appendCandidate(tag) {
      if (candidates.indexOf(tag) === -1) {
        candidates.push(tag);
      }
    });
  });

  return { matched: matched, candidates: candidates };
}

/**
 * 현재 블록에 선언된 레시피만 대상으로 합성 결과를 계산한다.
 * `matchedOperator`는 해당 연산자가 명시 레시피의 관할인지 나타낸다.
 * 관할 연산자의 잘못된 재료 조합은 일반 타입 합성으로 우회하면 안 된다.
 */
export function resolveExplicitSynthesis(rules, selected, inventory) {
  var safeRules = Array.isArray(rules) ? rules : [];
  var picked = Array.isArray(selected) ? selected.slice() : [];
  var availableTags = Array.isArray(inventory) ? inventory : [];
  var operator = String(picked[0] || "");
  var operatorHead = getTagHead(operator);
  var matchedOperator = false;
  var i = 0;

  while (i < safeRules.length) {
    var rule = safeRules[i];
    var required = getRuleFusionMaterials(rule);
    var isOperatorRule = Boolean(
      rule &&
      operator &&
      getTagHead(rule.result) === operatorHead &&
      required.indexOf(operator) !== -1
    );

    if (isOperatorRule) {
      var remaining = picked.slice();
      var sameMaterials = required.length === picked.length && required.every(function consumeRequired(tag) {
        var selectedIndex = remaining.indexOf(tag);
        if (selectedIndex === -1) {
          return false;
        }
        remaining.splice(selectedIndex, 1);
        return true;
      });
      matchedOperator = true;

      if (sameMaterials) {
        var premises = Array.isArray(rule.premises) ? rule.premises : [];
        var missingPremises = premises.filter(function findMissingPremise(tag) {
          return availableTags.indexOf(tag) === -1;
        });
        if (missingPremises.length > 0) {
          return {
            matchedOperator: true,
            result: { resultTag: "", missingPremises: missingPremises },
          };
        }
        return {
          matchedOperator: true,
          result: {
            resultTag: rule.result,
            recipeText: premises.length > 0
              ? "[INFER] " + String(rule.premiseText || premises.join(" ∧ ")) + " ⇒ " + rule.result
              : required.join(" + ") + " -> " + rule.result,
          },
        };
      }
    }
    i += 1;
  }

  return { matchedOperator: matchedOperator, result: null };
}

/** 괄호식 합성 태그 여부를 판정한다. */
function isConceptTag(tag) {
  var text = String(tag || "");
  return text.indexOf("(") !== -1 && text.lastIndexOf(")") === text.length - 1;
}

/** 태그 카테고리를 반환한다. 복합 태그는 head 기준으로 판정한다. */
function getTagCategory(tag, categoryMap) {
  var head = getTagHead(tag);
  return (categoryMap || {})[head] || "";
}

/** 색상 전용 분류를 반환한다(개체/행위/상태/관계/제약/개념). */
export function getTagVisualType(tag, categoryMap) {
  if (isConceptTag(tag)) {
    return "개념";
  }
  return getTagCategory(tag, categoryMap) || "개체";
}

/** 합성 검증용 태그 타입(개체/상태/개념)을 반환한다. */
function getTagSemanticType(tag, categoryMap) {
  var headCategory = getTagCategory(tag, categoryMap);
  if (headCategory === "상태") {
    return "상태";
  }
  if (isConceptTag(tag)) {
    return "개념";
  }
  if (headCategory === "개체") {
    return "개체";
  }
  return headCategory || "";
}

/** 주어진 태그가 기대 타입에 부합하는지 판정한다. */
function matchesExpectedType(tag, expectedType, categoryMap) {
  var semantic = getTagSemanticType(tag, categoryMap);
  if (expectedType === "개념") {
    return semantic === "개념";
  }
  if (expectedType === "상태") {
    return semantic === "상태";
  }
  if (expectedType === "개체") {
    return semantic === "개체";
  }
  return semantic === expectedType;
}

/** 연산자와 인자 배열로 합성 표기를 생성한다. */
function formatCompositeTag(operatorTag, args) {
  var safeArgs = (args || []).filter(Boolean);
  if (safeArgs.length === 0) {
    return String(operatorTag || "");
  }
  if (safeArgs.length === 1) {
    return String(operatorTag || "") + "(" + safeArgs[0] + ")";
  }
  return String(operatorTag || "") + "(" + safeArgs.join(", ") + ")";
}

/** 단일 인자 개념 태그의 내부 인자를 반환한다. 예: 금지(해침(인간)) -> 해침(인간) */
function unwrapSingleConceptArg(tag) {
  var text = String(tag || "");
  var openIdx = text.indexOf("(");
  if (openIdx <= 0 || text.lastIndexOf(")") !== text.length - 1) {
    return "";
  }
  return text.slice(openIdx + 1, -1);
}

/** 첫 재료(연산자) 기반으로 필요한 인자 개수를 계산한다. */
export function getRequiredArgCountForOperator(opTag, signatures) {
  if (isConceptTag(opTag)) {
    return 0;
  }
  var signature = (signatures || {})[getTagHead(opTag)];
  if (Array.isArray(signature)) {
    return signature.length;
  }
  return 0;
}

/** 현재 슬롯이 요구 인자 개수를 채웠는지 확인한다. */
export function hasEnoughSynthesisArgs(selection, requiredArgCount) {
  var picked = Array.isArray(selection) ? selection : [];
  if (requiredArgCount >= 1 && !picked[1]) {
    return false;
  }
  if (requiredArgCount >= 2 && !picked[2]) {
    return false;
  }
  return true;
}

/**
 * UI 슬롯(selection)에서 실제 합성 재료 목록을 만든다.
 * selection 길이는 고정(3)일 수 있지만, 반환값은 시그니처 길이에 맞춰 가변이다.
 */
export function collectSynthesisMaterials(selection, signatures) {
  var picked = Array.isArray(selection) ? selection : [];
  var op = picked[0] || "";
  var required = getRequiredArgCountForOperator(op, signatures);
  var args = [];

  if (required >= 1) {
    args.push(picked[1] || "");
  }
  if (required >= 2) {
    args.push(picked[2] || "");
  }

  return [op].concat(args).filter(Boolean);
}

/**
 * 타입 기반 일반화 합성.
 * 콘텐츠에 명시 레시피가 없어도 시그니처가 맞으면 개념 태그를 생성한다.
 */
export function runTypeDrivenSynthesis(selected, signatures, categoryMap) {
  var picked = (selected || []).slice();
  var opTag = picked[0] || "";
  var args = picked.slice(1);
  if (isConceptTag(opTag)) {
    return null;
  }
  var signature = (signatures || {})[getTagHead(opTag)];
  var typeList = Array.isArray(signature) ? signature : [];

  if (picked.length < 2 || picked.length > 3) {
    return null;
  }
  if (!typeList.length) {
    return null;
  }
  if (args.length !== typeList.length) {
    return null;
  }
  if (args.every(function checkArg(arg, idx) { return matchesExpectedType(arg, typeList[idx], categoryMap); })) {
    if (getTagHead(opTag) === "금지" && args.length === 1 && getTagHead(args[0]) === "금지") {
      return {
        resultTag: unwrapSingleConceptArg(args[0]),
        recipeText: "[NORMALIZE] 금지(금지(x)) -> x",
      };
    }
    return {
      resultTag: formatCompositeTag(opTag, args),
      recipeText: "[TYPE] " + getTagHead(opTag) + " : [" + typeList.join(", ") + "]",
    };
  }
  return null;
}
