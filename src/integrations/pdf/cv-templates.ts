import type { CvLanguage, CvProfile } from './cv-profile.types.js';

export interface CvLabels {
  profile: string;
  skills: string;
  projects: string;
  badges: string;
  noSkills: string;
  noProjects: string;
  noBadges: string;
  noBio: string;
  role: Record<string, string>;
  locale: string;
  title: string;
}

export const CV_LABELS: Record<CvLanguage, CvLabels> = {
  es: {
    title: 'Hoja de vida',
    profile: 'Perfil',
    skills: 'Habilidades y tecnologías',
    projects: 'Proyectos completados',
    badges: 'Insignias obtenidas',
    noSkills: 'Sin habilidades registradas.',
    noProjects: 'Sin proyectos completados.',
    noBadges: 'Sin insignias obtenidas.',
    noBio: 'Sin biografía registrada.',
    role: { LEADER: 'Líder', DEVELOPER: 'Desarrollador' },
    locale: 'es-CO',
  },
  en: {
    title: 'Resume',
    profile: 'Profile',
    skills: 'Skills & technologies',
    projects: 'Completed projects',
    badges: 'Earned badges',
    noSkills: 'No skills registered.',
    noProjects: 'No completed projects.',
    noBadges: 'No badges earned.',
    noBio: 'No biography registered.',
    role: { LEADER: 'Leader', DEVELOPER: 'Developer' },
    locale: 'en-US',
  },
};

/** RN-14: English falls back to the Spanish bio when bio_en is empty. */
export function resolveBio(
  lang: CvLanguage,
  profile: Pick<CvProfile, 'bioEs' | 'bioEn'>,
): string | null {
  const es = profile.bioEs?.trim() || null;
  if (lang === 'en') {
    return profile.bioEn?.trim() || es;
  }
  return es;
}
