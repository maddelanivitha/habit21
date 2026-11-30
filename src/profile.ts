export const PROFILE_KEY = 'habit21:profile:v1';
export const FEEDBACK_KEY = 'habit21:feedback:v1';

export type Profile = {
  name: string;
  email: string;
  phone: string;
  photo?: string;
};

export const emptyProfile: Profile = { name: '', email: '', phone: '' };

export function readProfile(raw: string | null): Profile | null {
  if (raw === null) return null;
  const value = JSON.parse(raw);
  if (!value || typeof value.name !== 'string' || !value.name.trim()) throw new Error('Invalid profile');
  return {
    ...(typeof value.photo === 'string' && value.photo.startsWith('data:image/jpeg;base64,') ? { photo: value.photo } : {}),
    name: value.name,
    email: typeof value.email === 'string' ? value.email : '',
    phone: typeof value.phone === 'string' ? value.phone : '',
  };
}

export function validateProfile(input: Profile): { profile: Profile } | { error: string } {
  const profile = { ...input, name: input.name.trim(), email: input.email.trim(), phone: input.phone.trim() };
  if (!profile.name) return { error: 'Enter your name to continue.' };
  if (profile.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email)) {
    return { error: 'Enter a valid email address.' };
  }
  if (profile.phone && (!/^\+?[\d ().-]+$/.test(profile.phone) ||
      !/^\d{7,15}$/.test(profile.phone.replace(/\D/g, '')))) {
    return { error: 'Enter a valid phone number, including the country code if needed.' };
  }
  return { profile };
}
