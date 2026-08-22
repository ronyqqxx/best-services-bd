export const DIVISIONS = [
  "Dhaka",
  "Chattogram",
  "Rajshahi",
  "Khulna",
  "Barishal",
  "Sylhet",
  "Rangpur",
  "Mymensingh",
] as const;

export const DISTRICTS_BY_DIVISION: Record<(typeof DIVISIONS)[number], string[]> = {
  Dhaka: ["Dhaka", "Gazipur", "Narayanganj", "Tangail", "Kishoreganj", "Faridpur"],
  Chattogram: ["Chattogram", "Cox's Bazar", "Cumilla", "Feni", "Noakhali"],
  Rajshahi: ["Rajshahi", "Bogura", "Pabna", "Natore", "Sirajganj"],
  Khulna: ["Khulna", "Jessore", "Kushtia", "Satkhira", "Bagerhat"],
  Barishal: ["Barishal", "Patuakhali", "Bhola", "Pirojpur"],
  Sylhet: ["Sylhet", "Moulvibazar", "Habiganj", "Sunamganj"],
  Rangpur: ["Rangpur", "Dinajpur", "Kurigram", "Lalmonirhat"],
  Mymensingh: ["Mymensingh", "Jamalpur", "Netrokona", "Sherpur"],
};

export function formatBdt(amount: number) {
  return `৳${amount.toLocaleString("en-BD")}`;
}
