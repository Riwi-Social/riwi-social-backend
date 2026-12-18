import { Injectable } from '@nestjs/common';
import PDFDocument from 'pdfkit';
import { loadAvatarPng } from './avatar-loader.js';
import type { CvLanguage, CvProfile } from './cv-profile.types.js';
import { CV_LABELS, resolveBio, type CvLabels } from './cv-templates.js';

const COLORS = {
  primary: '#1f3a5f',
  text: '#222222',
  muted: '#666666',
  line: '#d0d7de',
  chip: '#e8eef6',
};
const MARGIN = 50;
const HEADER_HEIGHT = 110;

@Injectable()
export class PdfGeneratorService {
  /** Renders the CV for the given language and returns the PDF bytes. */
  async generateCv(profile: CvProfile, lang: CvLanguage): Promise<Buffer> {
    const labels = CV_LABELS[lang];
    const avatar = await loadAvatarPng(profile.avatarUrl);

    const doc = new PDFDocument({
      size: 'A4',
      margin: MARGIN,
      info: { Title: `${labels.title} - ${profile.fullName}` },
    });
    const chunks: Buffer[] = [];
    const finished = new Promise<Buffer>((resolve, reject) => {
      doc.on('data', (chunk: Buffer) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);
    });

    this.renderHeader(doc, profile, labels, avatar);
    this.renderSection(doc, labels.profile);
    doc
      .font('Helvetica')
      .fontSize(10.5)
      .fillColor(COLORS.text)
      .text(resolveBio(lang, profile) ?? labels.noBio, { align: 'justify' });

    this.renderSection(doc, labels.skills);
    this.renderSkills(doc, profile.skills, labels);

    this.renderSection(doc, labels.projects);
    this.renderProjects(doc, profile, labels);

    this.renderSection(doc, labels.badges);
    this.renderBadges(doc, profile, labels);

    doc.end();
    return finished;
  }

  private renderHeader(
    doc: PDFKit.PDFDocument,
    profile: CvProfile,
    labels: CvLabels,
    avatar: Buffer | null,
  ): void {
    const pageWidth = doc.page.width;
    doc.rect(0, 0, pageWidth, HEADER_HEIGHT).fill(COLORS.primary);

    let textX = MARGIN;
    if (avatar) {
      doc.save();
      doc.circle(MARGIN + 30, HEADER_HEIGHT / 2, 30).clip();
      doc.image(avatar, MARGIN, HEADER_HEIGHT / 2 - 30, {
        width: 60,
        height: 60,
      });
      doc.restore();
      textX = MARGIN + 80;
    }

    const width = pageWidth - textX - MARGIN;
    doc
      .fillColor('#ffffff')
      .font('Helvetica-Bold')
      .fontSize(22)
      .text(profile.fullName, textX, 28, { width });
    doc
      .font('Helvetica')
      .fontSize(10)
      .fillColor('#c9d6e8')
      .text(labels.title.toUpperCase(), textX, doc.y + 2, { width });
    const links = [profile.githubUrl, profile.linkedinUrl].filter(Boolean);
    if (links.length > 0) {
      doc.fontSize(9).text(links.join('   |   '), textX, doc.y + 4, { width });
    }
    doc.x = MARGIN;
    doc.y = HEADER_HEIGHT + 24;
  }

  private renderSection(doc: PDFKit.PDFDocument, title: string): void {
    this.ensureSpace(doc, 60);
    doc.moveDown(0.8);
    doc
      .font('Helvetica-Bold')
      .fontSize(13)
      .fillColor(COLORS.primary)
      .text(title.toUpperCase(), MARGIN);
    const y = doc.y + 2;
    doc
      .moveTo(MARGIN, y)
      .lineTo(doc.page.width - MARGIN, y)
      .strokeColor(COLORS.line)
      .lineWidth(1)
      .stroke();
    doc.y = y + 8;
  }

  private renderSkills(
    doc: PDFKit.PDFDocument,
    skills: string[],
    labels: CvLabels,
  ): void {
    if (skills.length === 0) {
      this.renderMuted(doc, labels.noSkills);
      return;
    }
    const maxX = doc.page.width - MARGIN;
    let x = MARGIN;
    let y = doc.y;
    doc.font('Helvetica').fontSize(9.5);
    for (const skill of skills) {
      const w = doc.widthOfString(skill) + 16;
      if (x + w > maxX) {
        x = MARGIN;
        y += 24;
      }
      if (y + 24 > doc.page.height - MARGIN) {
        doc.addPage();
        x = MARGIN;
        y = MARGIN;
      }
      doc.roundedRect(x, y, w, 18, 9).fill(COLORS.chip);
      doc.fillColor(COLORS.primary).text(skill, x + 8, y + 5, {
        lineBreak: false,
      });
      x += w + 6;
    }
    doc.x = MARGIN;
    doc.y = y + 26;
  }

  private renderProjects(
    doc: PDFKit.PDFDocument,
    profile: CvProfile,
    labels: CvLabels,
  ): void {
    if (profile.projects.length === 0) {
      this.renderMuted(doc, labels.noProjects);
      return;
    }
    for (const project of profile.projects) {
      this.ensureSpace(doc, 70);
      const role = labels.role[project.projectRole] ?? project.projectRole;
      doc
        .font('Helvetica-Bold')
        .fontSize(11)
        .fillColor(COLORS.text)
        .text(project.title, MARGIN, doc.y, { continued: true })
        .font('Helvetica')
        .fillColor(COLORS.muted)
        .text(`  ·  ${role}`);
      doc
        .font('Helvetica')
        .fontSize(10)
        .fillColor(COLORS.text)
        .text(project.description, { align: 'justify' });
      const links = [project.githubRepoUrl, project.deployUrl].filter(Boolean);
      if (links.length > 0) {
        doc.fontSize(9).fillColor(COLORS.muted).text(links.join('   |   '));
      }
      doc.moveDown(0.7);
    }
  }

  private renderBadges(
    doc: PDFKit.PDFDocument,
    profile: CvProfile,
    labels: CvLabels,
  ): void {
    if (profile.badges.length === 0) {
      this.renderMuted(doc, labels.noBadges);
      return;
    }
    for (const badge of profile.badges) {
      this.ensureSpace(doc, 40);
      const date = badge.awardedAt.toLocaleDateString(labels.locale, {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        timeZone: 'UTC',
      });
      doc
        .font('Helvetica-Bold')
        .fontSize(10.5)
        .fillColor(COLORS.text)
        .text(badge.name, MARGIN, doc.y, { continued: true })
        .font('Helvetica')
        .fillColor(COLORS.muted)
        .text(`  ·  ${date}`);
      doc.fontSize(9.5).fillColor(COLORS.text).text(badge.description);
      doc.moveDown(0.5);
    }
  }

  private renderMuted(doc: PDFKit.PDFDocument, text: string): void {
    doc
      .font('Helvetica-Oblique')
      .fontSize(10)
      .fillColor(COLORS.muted)
      .text(text, MARGIN);
  }

  private ensureSpace(doc: PDFKit.PDFDocument, needed: number): void {
    if (doc.y + needed > doc.page.height - MARGIN) {
      doc.addPage();
    }
  }
}
