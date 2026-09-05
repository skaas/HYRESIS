import { BLOCK0_SPEC } from "./block0.js?v=20260905-relation-slot-guides";
import { BLOCK1_SPEC } from "./block1.js?v=20260905-relation-slot-guides";
import { BLOCK2_SPEC } from "./block2.js?v=20260905-relation-slot-guides";
import { BLOCK3_SPEC } from "./block3.js?v=20260905-relation-slot-guides";
import { BLOCK4_SPEC } from "./block4.js?v=20260905-relation-slot-guides";
import { BLOCK5_SPEC } from "./block5.js?v=20260905-relation-slot-guides";

export const BLOCK_SPECS = [
  BLOCK0_SPEC,
  BLOCK1_SPEC,
  BLOCK2_SPEC,
  BLOCK3_SPEC,
  BLOCK4_SPEC,
  BLOCK5_SPEC,
];

export const BLOCK_SPEC_BY_ID = BLOCK_SPECS.reduce(function toMap(acc, spec) {
  acc[spec.id] = spec;
  return acc;
}, {});
