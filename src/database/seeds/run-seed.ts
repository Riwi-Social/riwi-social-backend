import 'dotenv/config';
import * as bcrypt from 'bcrypt';
import { AppDataSource } from '../data-source.js';
import {
  AcademicGroupType,
  CohortPhase,
  CohortStatus,
  Role,
  TlArea,
  UserStatus,
} from '../../shared/enums/domain.enums.js';
import { Cohort } from '../../modules/academic/entities/cohort.entity.js';
import { AcademicGroup } from '../../modules/academic/entities/academic-group.entity.js';
import { User } from '../../modules/users/entities/user.entity.js';

async function runSeed(): Promise<void> {
  await AppDataSource.initialize();

  const queryRunner = AppDataSource.createQueryRunner();
  await queryRunner.connect();
  await queryRunner.startTransaction();

  try {
    const cohortRepo = queryRunner.manager.getRepository(Cohort);
    const groupRepo = queryRunner.manager.getRepository(AcademicGroup);
    const userRepo = queryRunner.manager.getRepository(User);

    // 1. Cohorte base
    const cohortName = 'Cohort 2026 - MVP';
    let cohort = await cohortRepo.findOne({ where: { name: cohortName } });
    if (!cohort) {
      cohort = cohortRepo.create({
        name: cohortName,
        startDate: '2026-01-15',
        endDate: '2026-12-20',
        currentPhase: CohortPhase.ADVANCED,
        status: CohortStatus.ACTIVE,
      });
      cohort = await cohortRepo.save(cohort);
    }

    // 2. Grupos académicos de prueba (clan y ruta)
    const groupsSeed = [
      {
        cohortId: cohort.id,
        name: 'Clan Hopper',
        type: AcademicGroupType.CLAN,
        specialty: null,
        minTeamSize: 2,
        maxTeamSize: 5,
      },
      {
        cohortId: cohort.id,
        name: 'Route Node.js & NestJS',
        type: AcademicGroupType.ROUTE,
        specialty: TlArea.DEV,
        minTeamSize: 2,
        maxTeamSize: 5,
      },
    ];

    const savedGroups: AcademicGroup[] = [];
    for (const item of groupsSeed) {
      let group = await groupRepo.findOne({
        where: { cohortId: item.cohortId, name: item.name },
      });
      if (!group) {
        group = groupRepo.create(item);
        group = await groupRepo.save(group);
      }
      savedGroups.push(group);
    }

    const defaultGroup = savedGroups[0] ?? null;

    // 3. Usuario ADMIN inicial
    const adminEmail = process.env.SEED_ADMIN_EMAIL ?? 'admin@riwisocial.local';
    const adminPlainPassword = process.env.SEED_ADMIN_PASSWORD ?? 'Admin12345!';
    let adminUser = await userRepo.findOne({ where: { email: adminEmail } });

    if (!adminUser) {
      const passwordHash = await bcrypt.hash(adminPlainPassword, 10);
      adminUser = userRepo.create({
        fullName: 'Riwi Social Admin',
        email: adminEmail,
        passwordHash,
        role: Role.ADMIN,
        tlArea: null,
        status: UserStatus.ACTIVE,
        academicGroupId: defaultGroup?.id ?? null,
        bioEs: 'Cuenta administrativa inicial del sistema.',
        bioEn: 'Initial administrative account for the platform.',
      });
      await userRepo.save(adminUser);
    }

    // 4. Catálogo inicial de skills
    const initialSkills = [
      'TypeScript',
      'NestJS',
      'Node.js',
      'PostgreSQL',
      'TypeORM',
      'Docker',
      'React',
      'Git',
    ];

    for (const skillName of initialSkills) {
      await queryRunner.query(
        `
        INSERT INTO "skills" ("name")
        VALUES ($1)
        ON CONFLICT ("name") DO NOTHING;
        `,
        [skillName],
      );
    }

    // 5. Catálogo inicial de badges
    const initialBadges = [
      {
        name: 'Integrative Project Builder',
        description:
          'Completed an integrative project as part of an approved team.',
        iconUrl: null,
      },
      {
        name: 'Team Leader',
        description: 'Led a project team through completion and delivery.',
        iconUrl: null,
      },
      {
        name: 'Active Contributor',
        description:
          'Consistently contributed across cohort discussions and deliverables.',
        iconUrl: null,
      },
    ];

    for (const badge of initialBadges) {
      await queryRunner.query(
        `
        INSERT INTO "badges" ("name", "description", "icon_url")
        VALUES ($1, $2, $3)
        ON CONFLICT ("name") DO NOTHING;
        `,
        [badge.name, badge.description, badge.iconUrl],
      );
    }

    await queryRunner.commitTransaction();
    console.log('Seed completed successfully.');
  } catch (error) {
    await queryRunner.rollbackTransaction();
    console.error('Seed failed, transaction rolled back:', error);
    process.exitCode = 1;
  } finally {
    await AppDataSource.destroy();
  }
}

void runSeed();
