export interface CreditSource {
  id: string;
  name: string;
  licence: string;
  licenceUrl: string;
  attribution: string;
  homepage: string;
  usedFor: string;
}

export interface CreditsData {
  sources: CreditSource[];
  tatoebaContributors: string[];
}
