import { describe, expect, test } from "vitest";
import { areaName, areas, findAreas, fullArea, meantArea, nearTo, sameArea, tidyArea } from "../lib/areas";

describe("our list of areas", () => {
  test("every area once, in order, with someone next to it", () => {
    expect(new Set(areas).size).toBe(areas.length);
    expect(areas).toEqual(areas.toSorted((a, b) => a.localeCompare(b, "en")));
    for (const area of areas) expect(nearTo(area).length, area).toBeGreaterThan(0);
  });

  test("neighbours work in both directions, and an area is never near itself", () => {
    for (const area of areas) {
      const near = nearTo(area);
      expect(near, area).not.toContain(area);
      expect(new Set(near).size, area).toBe(near.length);
      for (const other of near) expect(nearTo(other), `${area} and ${other}`).toContain(area);
    }
  });

  test("the sample homes have an area from the list", () => {
    for (const area of ["Mbezi", "Kigamboni", "Sinza", "Tegeta", "Mikocheni", "Goba", "Kijitonyama", "Temeke"]) expect(areas).toContain(area);
  });

  test("the closest areas come first", () => {
    const near = nearTo("Sinza");
    expect(near.indexOf("Kijitonyama")).toBeLessThan(near.indexOf("Mikocheni"));
    expect(near).not.toContain("Mbagala");
  });

  test("an area that is not in our list has no neighbours", () => expect(nearTo("Moshi")).toEqual([]));

  test("one name, however it is typed", () => {
    expect(areaName(" sinza , Dar es Salaam")).toBe("Sinza");
    expect(areaName("MBEZI   BEACH")).toBe("Mbezi Beach");
    expect(areaName("changombe")).toBe("Chang'ombe");
    expect(areaName("Some Other Place, Dar")).toBe("Some Other Place");
    expect(sameArea("Sinza, Dar es Salaam", "sinza")).toBe(true);
    expect(sameArea("Mbezi", "Mbezi Beach")).toBe(false);
  });

  test("what the owner types is saved neatly, and other areas stay", () => {
    expect(fullArea("Goba")).toBe("Goba, Dar es Salaam");
    expect(tidyArea("goba")).toBe("Goba, Dar es Salaam");
    expect(tidyArea("Goba, near the school")).toBe("Goba, near the school");
    expect(tidyArea("Some Other Place")).toBe("Some Other Place");
  });

  test("search while typing", () => {
    expect(findAreas("mbe", areas)).toEqual(["Mbezi", "Mbezi Beach", "Chang'ombe"]); // names that start with it come first
    expect(findAreas("beach", areas)).toEqual(["Mbezi Beach"]);
    expect(findAreas("", areas)).toEqual(areas);
    expect(findAreas("Snza", areas)).toEqual(["Sinza"]);
    expect(findAreas("Tegtea", areas)).toEqual(["Tegeta"]);
    expect(findAreas("xyz", areas)).toEqual([]);
  });

  test("the area someone means", () => {
    expect(meantArea("mbezi", areas)).toBe("Mbezi");
    expect(meantArea("tege", areas)).toBe("Tegeta");
    expect(meantArea("ki", areas)).toBe("ki"); // more than one fits, so we do not guess
    expect(meantArea("Moshi", areas)).toBe("Moshi");
  });
});
