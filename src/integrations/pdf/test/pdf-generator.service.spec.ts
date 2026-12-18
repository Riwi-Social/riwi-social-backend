import { describe, expect, it } from 'vitest';
import type { CvProfile } from '../cv-profile.types.js';
import { resolveBio } from '../cv-templates.js';
import { PdfGeneratorService } from '../pdf-generator.service.js';

const profile: CvProfile = {
  fullName: 'María José Peña',
  githubUrl: 'https://github.com/mjp',
  linkedinUrl: null,
  bioEs: 'Desarrolladora apasionada por la educación.',
  bioEn: null,
  avatarUrl: null,
  skills: ['TypeScript', 'NestJS', 'PostgreSQL'],
  projects: [
    {
      title: 'Proyecto Integrador',
      description: 'Plataforma social para coders.',
      githubRepoUrl: 'https://github.com/riwi/social',
      deployUrl: null,
      projectRole: 'LEADER',
    },
  ],
  badges: [
    { name: 'Mentor', description: 'Ayudó a otros', awardedAt: new Date() },
  ],
};

describe('resolveBio (RN-14)', () => {
  it('uses bio_en when present in English', () => {
    expect(resolveBio('en', { bioEs: 'es', bioEn: 'en' })).toBe('en');
  });
  it.each([null, '', '   '])(
    'falls back to bio_es when bio_en is %j',
    (bioEn) => {
      expect(resolveBio('en', { bioEs: 'es', bioEn })).toBe('es');
    },
  );
  it('always uses bio_es in Spanish', () => {
    expect(resolveBio('es', { bioEs: 'es', bioEn: 'en' })).toBe('es');
  });
  it('returns null when no bio exists', () => {
    expect(resolveBio('en', { bioEs: null, bioEn: null })).toBeNull();
  });
});

describe('PdfGeneratorService', () => {
  const service = new PdfGeneratorService();

  it.each(['es', 'en'] as const)(
    'generates a valid PDF for %s',
    async (lang) => {
      const pdf = await service.generateCv(profile, lang);
      expect(pdf.subarray(0, 5).toString()).toBe('%PDF-');
      expect(pdf.subarray(-6).toString()).toContain('%%EOF');
      expect(pdf.length).toBeGreaterThan(1000);
    },
  );

  it('handles an empty profile', async () => {
    const pdf = await service.generateCv(
      { ...profile, skills: [], projects: [], badges: [], bioEs: null },
      'en',
    );
    expect(pdf.subarray(0, 5).toString()).toBe('%PDF-');
  });

  it('handles many skills and projects spanning pages', async () => {
    const many: CvProfile = {
      ...profile,
      skills: Array.from({ length: 120 }, (_, i) => `Skill-${i}`),
      projects: Array.from({ length: 30 }, (_, i) => ({
        ...profile.projects[0]!,
        title: `Proyecto ${i}`,
      })),
    };
    const pdf = await service.generateCv(many, 'es');
    expect(pdf.subarray(0, 5).toString()).toBe('%PDF-');
  });
});
