import test from "node:test";
import assert from "node:assert/strict";
import { contrast, themeVars } from "../lib/theme.ts";
test("testi leggibili con qualsiasi colore", () => {
  for (const brand of ["#000000", "#ffffff", "#ffd400", "#d00000", "#808080"]) for (const accent of ["#ff0000", "#ffee00", "#ffffff", "#00a0ff", "#777777"]) {
    const v = themeVars({ brand, accent });
    assert.ok(contrast(v.brand, v["on-brand"]) >= 4.2 && contrast(v.blue, v["on-blue"]) >= 4.2 && contrast(v.link, "#ffffff") >= 4.5, brand + accent);
  }
});
