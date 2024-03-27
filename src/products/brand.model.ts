export interface Brand {
  suggestionType: string;
  text: string;
  link: BrandLink;
  metadata: BrandMetadata;
}
export interface BrandLink {
  path: string;
  isActive: boolean;
}
export interface BrandMetadata {
  referenceType: string;
  referenceId: string;
  trackingValue: string;
}
