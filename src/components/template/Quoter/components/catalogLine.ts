import { Product, ProductPrice, ProductType } from "@/entities/Product";
import { ProductsQuoter } from "@/entities/Quoter";

// A catalogue line in the quotation forms stores only what is persisted
// (product id, type and finish snapshots). The selects and the available
// extras are derived from that data on every render, never kept in component
// state: lines are rendered by index, so state would stay with the position
// and show the deleted line's selection on the line that moved up.

export function getTypeKey(type: ProductType): string {
  return type._id ?? type.description;
}

export function getFinishKey(finish: ProductPrice): string {
  return finish._id ?? finish.description;
}

function getLineProductId(line: ProductsQuoter | undefined): string {
  const product = line?.product;
  if (!product) return "";
  return typeof product === "string" ? product : (product._id ?? "");
}

export function findLineProduct(
  products: Product[],
  line: ProductsQuoter | undefined,
): Product | undefined {
  const productId = getLineProductId(line);
  if (!productId) return undefined;
  return products.find((product) => product._id === productId);
}

/** Same rule as the multiplier fallback: match the type by description. */
export function findLineType(
  product: Product | undefined,
  line: ProductsQuoter | undefined,
): ProductType | undefined {
  const description = line?.productType?.description;
  if (!product || !description) return undefined;
  return product.types?.find((type) => type.description === description);
}

export function findLineFinish(
  type: ProductType | undefined,
  line: ProductsQuoter | undefined,
): ProductPrice | undefined {
  const description = line?.productFinish?.description;
  if (!type || !description) return undefined;
  return type.finishes?.find((finish) => finish.description === description);
}

/** Extras of the selected type followed by the product's general extras. */
export function getLineAvailableExtras(
  products: Product[],
  line: ProductsQuoter | undefined,
): ProductPrice[] {
  const product = findLineProduct(products, line);
  const type = findLineType(product, line);
  if (!product || !type) return [];
  return [...(type.extras || []), ...(product.extras || [])];
}
