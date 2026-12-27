import { describe, expect, test } from "bun:test";

import { parseCsv, parseLetterboxdCsv } from "./letterboxd";

describe("Letterboxd CSV import", () => {
  test("parseCsv keeps quoted commas and escaped quotes", () => {
    const rows = parseCsv('Name,Year\n"Hello, World",1999\n"Say ""Hi""",2001\n');
    expect(rows).toEqual([
      ["Name", "Year"],
      ["Hello, World", "1999"],
      ['Say "Hi"', "2001"],
    ]);
  });

  test("parseLetterboxdCsv reads a watched export and drops duplicates", () => {
    const csv = [
      "Name,Year,Letterboxd URI,Rating",
      "Paddington 2,2017,https://boxd.it/aaa,4.5",
      "Paddington 2,2017,https://boxd.it/aaa,4.5",
      '"Amélie",2001,https://boxd.it/bbb,5',
    ].join("\n");

    expect(parseLetterboxdCsv(csv)).toEqual([
      { title: "Paddington 2", year: "2017", rating: 4.5, watchedDate: null },
      { title: "Amélie", year: "2001", rating: 5, watchedDate: null },
    ]);
  });
});
