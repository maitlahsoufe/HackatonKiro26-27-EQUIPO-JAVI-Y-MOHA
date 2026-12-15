/** Constants shared by server code and client components (no Node-only imports here). */
export const DONATION_PURPOSES = ["GENERAL", "PROSTHETICS", "WORKSHOPS", "EQUIPMENT", "TRAVEL", "FEES"] as const;
export type DonationPurpose = (typeof DONATION_PURPOSES)[number];