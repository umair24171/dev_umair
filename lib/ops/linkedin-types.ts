export type LinkedInPerson = {
  name: string;
  headline: string;
  company: string;
  location: string;
  url: string;
  about: string;
};
export type LinkedInDraft = { service: string; context: string; proposal: string };
export type LinkedInLead = LinkedInPerson & {
  id: string;
  version: number;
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
