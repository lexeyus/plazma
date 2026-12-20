import { describe, expect, it } from "vitest";
import { formatDocRevision, formatKopecks, pluralizeRu, positionWord } from "../../app/utils/money";

describe("money formatting", () => {
  it("formats integer kopecks as Russian rubles", () => {
    expect(formatKopecks(13_178_600)).toBe("131 786 ₽");
    expect(formatKopecks(2_038_00)).toBe("2 038 ₽");
    expect(formatKopecks(0)).toBe("0 ₽");
  });

  it("never turns a missing price into a number", () => {
    expect(formatKopecks(null)).toBe("—");
    expect(formatKopecks(undefined)).toBe("—");
  });

  it("uses Russian plural forms", () => {
    expect(pluralizeRu(1, ["позиция", "позиции", "позиций"])).toBe("позиция");
    expect(pluralizeRu(2, ["позиция", "позиции", "позиций"])).toBe("позиции");
    expect(pluralizeRu(5, ["позиция", "позиции", "позиций"])).toBe("позиций");
    expect(pluralizeRu(11, ["позиция", "позиции", "позиций"])).toBe("позиций");
    expect(pluralizeRu(22, ["позиция", "позиции", "позиций"])).toBe("позиции");
    expect(positionWord(1)).toBe("1 позиция");
  });

  it("describes invoice revision zero separately", () => {
    expect(formatDocRevision(0)).toBe("исходная редакция");
    expect(formatDocRevision(2)).toBe("редакция 2");
  });
});
