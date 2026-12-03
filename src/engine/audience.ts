// Personalization: which missions a leader sees, based on the profile from the onboarding questions.
import type { Audience, Progress } from '../shared/types';

/** A mission without audience is for everyone. Each listed dimension must contain the profile value. */
export function matchesAudience(audience: Audience | undefined, profile: Progress['profile']): boolean {
  if (!audience) return true;
  const { experience, environment } = audience;
  return (!experience?.length || experience.includes(profile.experience))
    && (!environment?.length || environment.includes(profile.environment));
}
