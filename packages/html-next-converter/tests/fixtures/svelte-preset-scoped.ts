import type { ConformanceCase } from "../../../html-next/tests/conformance/cases.js";
import { acceptedChildLineageCase } from "../../../html-next/tests/fixtures/accepted-child-lineage.js";

const { source, expect } = acceptedChildLineageCase;

export const scopedPresetCase = {
  name: "borrowed preset snippets read typed outlet props and their declaring preset props",
  source: source
    .replace('<slot name="detail"></slot><slot></slot></defs>', '<slot name="detail"><prop name="rank" type="integer" required>Rank.</prop></slot><slot></slot></defs>')
    .replace('<strong>{$field}<slot name="detail"></slot>', '<strong>{$field}<slot name="detail" rank="2"></slot>')
    .replace('<x-column from:field="$label"><em slot="detail">Preset detail</em>',
      '<x-column from:field="concat($label, \'!\')"><template slot="detail"><em>{concat($label, \':\', $rank + 1)}</em></template>')
    .replace('<defs><slot accepts="x-column"', '<defs><prop name="rank" type="integer" default="3">Rank.</prop><slot accepts="x-column"')
    .replace('<slot of="$column" name="detail"></slot>', '<slot of="$column" name="detail" from:rank="$rank"></slot>')
    .replace('<handler name="change"><set name="label" expr:value="\'changed\'"></set></handler>',
      '<state name="rank" type="integer" value="3"></state><handler name="change"><set name="label" expr:value="\'changed\'"></set><set name="rank" expr:value="$rank + 2"></set></handler>')
    .replace('<x-list>', '<x-list from:rank="$rank">')
    .replace('<x-preset from:label="$label">', '<x-preset from:label="$rank = 7 ? 9 : concat($label, \'?\')">'),
  expect: {
    probe: expect.probe,
    result: {
      list: ["direct", "resolved?!resolved?:4", "conditional"], roots: ["direct", "resolved?!resolved?:3", "conditional"],
      namedSlot: ["li", "strong"], defaultSlot: [["strong", "Preset default"]], footer: "Footer",
    },
    after: [{
      action: expect.after[0]!.action,
      result: {
        list: ["direct", "changed?!changed?:6", "conditional"], roots: ["direct", "changed?!changed?:3", "conditional"],
        namedSlot: ["li", "strong"], defaultSlot: [["strong", "Edited"]], footer: "Footer",
      },
    }, {
      action: `document.querySelector("button").click();`,
      result: {
        list: ["direct", "changed?!changed?:8", "conditional"], roots: ["direct", "changed?!changed?:3", "conditional"],
        namedSlot: ["li", "strong"], defaultSlot: [["strong", "Edited"]], footer: "Footer",
      },
    }],
  },
} satisfies ConformanceCase;
