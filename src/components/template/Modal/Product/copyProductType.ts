import { ProductType } from "@/entities/Product";

/**
 * Copy of a catalogue type for "Copiar tipo". Nested ids are dropped so the
 * copy gets its own subdocuments; every other field, including `multiplier`
 * (units per entered unit), must be carried over.
 */
export function copyProductType(type: ProductType): ProductType {
  return {
    description: `${type.description} (Copia)`,
    price: type.price,
    multiplier: type.multiplier,
    finishes: (type.finishes || []).map((f) => ({ ...f, _id: undefined })),
    extras: (type.extras || []).map((e) => ({ ...e, _id: undefined })),
  };
}
