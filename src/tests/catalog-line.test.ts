import { describe, expect, it } from "vitest";
import {
  findLineFinish,
  findLineProduct,
  findLineType,
  getLineAvailableExtras,
} from "@/components/template/Quoter/components/catalogLine";
import { copyProductType } from "@/components/template/Modal/Product/copyProductType";
import { Product } from "@/entities/Product";
import { ProductsQuoter } from "@/entities/Quoter";

const now = new Date();

const stickers: Product = {
  _id: "64b7f0c2a1b2c3d4e5f60001",
  name: "Stickers",
  active: true,
  createdAt: now,
  updatedAt: now,
  extras: [{ description: "Troquel", price: 500 }],
  types: [
    {
      _id: "t-a5",
      description: "A5",
      multiplier: 2,
      finishes: [
        { _id: "f-mate", description: "Mate", price: 1200 },
        { _id: "f-brillo", description: "Brillo", price: 1300 },
      ],
      extras: [{ description: "Laminado", price: 300 }],
    },
  ],
};

const poleras: Product = {
  _id: "64b7f0c2a1b2c3d4e5f60002",
  name: "Poleras",
  active: true,
  createdAt: now,
  updatedAt: now,
  types: [{ _id: "t-adulto", description: "Adulto", price: 9990 }],
};

const catalogue = [stickers, poleras];

function line(overrides: Partial<ProductsQuoter>): ProductsQuoter {
  return {
    product: "",
    productType: { description: "", price: 0 },
    amount: 1,
    price: 0,
    isFinished: false,
    extras: [],
    ...overrides,
  };
}

describe("catalogue line selection", () => {
  const stickerLine = line({
    product: stickers._id!,
    productType: { description: "A5", price: 0 },
    productFinish: { description: "Brillo", price: 1300 },
    price: 1300,
  });
  const poleraLine = line({
    product: poleras._id!,
    productType: { description: "Adulto", price: 9990 },
    price: 9990,
  });

  it("derives product, type, finish and extras from the line itself", () => {
    const product = findLineProduct(catalogue, stickerLine);
    const type = findLineType(product, stickerLine);

    expect(product?.name).toBe("Stickers");
    expect(type?._id).toBe("t-a5");
    expect(findLineFinish(type, stickerLine)?._id).toBe("f-brillo");
    expect(
      getLineAvailableExtras(catalogue, stickerLine).map((e) => e.description),
    ).toEqual(["Laminado", "Troquel"]);
  });

  // Lines render by index: after removing line 0, the form at index 0 must
  // show what is now stored there (Poleras), not the removed line (Stickers).
  it("follows the data after an earlier line is removed", () => {
    const lines = [stickerLine, poleraLine].filter((_, i) => i !== 0);

    const product = findLineProduct(catalogue, lines[0]);
    const type = findLineType(product, lines[0]);

    expect(product?.name).toBe("Poleras");
    expect(type?.description).toBe("Adulto");
    expect(findLineFinish(type, lines[0])).toBeUndefined();
    expect(getLineAvailableExtras(catalogue, lines[0])).toEqual([]);
  });

  it("selects nothing for an empty line or a populated product reference", () => {
    expect(findLineProduct(catalogue, line({}))).toBeUndefined();
    expect(getLineAvailableExtras(catalogue, line({}))).toEqual([]);

    const populated = line({
      product: { _id: poleras._id!, name: "Poleras" },
      productType: { description: "Adulto", price: 9990 },
    });
    expect(findLineProduct(catalogue, populated)?.name).toBe("Poleras");
  });
});

describe("copyProductType", () => {
  it("keeps the multiplier and drops nested ids", () => {
    const copy = copyProductType(stickers.types[0]);

    expect(copy).toMatchObject({ description: "A5 (Copia)", multiplier: 2 });
    expect(copy._id).toBeUndefined();
    expect(copy.finishes?.map((f) => f._id)).toEqual([undefined, undefined]);
    expect(copy.extras).toEqual([
      { description: "Laminado", price: 300, _id: undefined },
    ]);
  });
});
