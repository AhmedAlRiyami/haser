const CATEGORY_KEYWORDS: Record<string, string[]> = {
  Food: [
    "starbucks", "mcdonald", "mcdonalds", "kfc", "burger king", "subway",
    "pizza", "shawarma", "restaurant", "cafe", "coffee", "bakery", "noon food",
    "talabat", "jahez", "hungerstation", "careem food", "grocery", "supermarket",
    "tamimi", "danube", "panda", "lulu", "carrefour",
  ],
  "Car Fuel": [
    "uber", "careem", "taxi", "bus", "train", "metro", "gas", "petrol",
    "shell", "aramco", "fuel", "parking", "salik", "toll",
  ],
  Shopping: [
    "amazon", "noon", "namshi", "zara", "h&m", "ikea", "apple", "samsung",
    "extra", "jarir", "virgin megastore", "max fashion", "centrepoint",
  ],
  Bills: [
    "stc", "mobily", "zain", "etisalat", "electricity", "sec", "water",
    "swcc", "internet", "jawwy", "insurance", "takaful", "rent",
  ],
  Healthcare: [
    "pharmacy", "hospital", "clinic", "doctor", "medical", "nahdi",
    "al dawaa", "binzagr", "lab", "dentist", "optician",
  ],
  Entertainment: [
    "netflix", "spotify", "youtube", "apple tv", "disney", "cinema",
    "vox", "muvi", "amctheater", "playstation", "xbox", "steam", "games",
  ],
  Salary: [
    "salary", "راتب", "payroll", "wage", "bonus",
  ],
};

export function categorize(merchant: string): string {
  const lower = merchant.toLowerCase();
  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    if (keywords.some((kw) => lower.includes(kw))) return category;
  }
  return "Other";
}
