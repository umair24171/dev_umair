export type LinkedInPerson = {
  name: string;
  headline: string;
  company: string;
  location: string;
  url: string;
  about: string;
};
export type LinkedInAssessment = { rank: number; rationale: string; sources: string[] };
export type LinkedInDemoField = {
  label: string;
  sample: string;
  exception: string;
  rule: 'required' | 'equals' | 'match';
  expected?: string;
  issue: string;
};
export type LinkedInDemo = {
  title: string;
  intro: string;
  reviewer: string;
  nextStep: string;
  holdStep: string;
  fields: LinkedInDemoField[];
};
export type LinkedInDraft = { service: string; context: string; proposal: string; demo?: LinkedInDemo };
export type LinkedInLead = LinkedInPerson & {
  id: string;
  version: number;
  assessment?: LinkedInAssessment;
  draft?: LinkedInDraft;
  reviewRequired?: boolean;
};
export type LinkedInState = {
  connected: boolean;
  managed: boolean;
  day: string;
  searches: number;
  profiles: number;
  leads: LinkedInLead[];
  results?: LinkedInPerson[];
};
