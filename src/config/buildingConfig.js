// @ts-nocheck
/**
 * Building types. Health, scrap drops, and color live here so a new type
 * does not require a new class. Labels are well-known Tehran places.
 */
export const buildingTypes = {
  shop: {
    id: "shop",
    name: "بازار",
    labels: ["بازار تهران", "علاءالدین", "چارسو", "بازار تجریش", "سبزه‌میدان"],
    health: 48,
    drops: 1,
    color: "#6e5a52",
  },
  tenement: {
    id: "tenement",
    name: "کاخ",
    labels: ["کاخ گلستان", "کاخ نیاوران", "عمارت مسعودیه", "کاخ سعدآباد", "شمس‌العماره"],
    health: 96,
    drops: 2,
    color: "#7a6a60",
  },
  garage: {
    id: "garage",
    name: "ایستگاه",
    labels: ["مهرآباد", "راه‌آهن", "ترمینال جنوب", "مترو امام"],
    health: 72,
    drops: 2,
    color: "#4e5960",
  },
  warehouse: {
    id: "warehouse",
    name: "برج",
    labels: ["برج آزادی", "برج میلاد", "دانشگاه تهران", "استادیوم آزادی", "تئاتر شهر"],
    health: 144,
    drops: 3,
    color: "#5c646e",
  },
};

export function getBuildingType(id) {
  return buildingTypes[id] || buildingTypes.shop;
}
