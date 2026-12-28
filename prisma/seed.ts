import { PrismaClient } from "@prisma/client";
import {
  DEFAULT_ACCOMMODATIONS,
  DEFAULT_VEHICLES,
  DEFAULT_REGIONAL_SURCHARGES,
  DEFAULT_BLACKOUT_RULES,
  DEFAULT_PRICING_SETTINGS,
} from "../src/lib/constants/pricing-defaults";
import { SPECIAL_DESTINATIONS } from "../src/lib/constants/india";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Ocean6 Holidays – Quick Quote Pro reference data...");

  await prisma.pricingSettings.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      ...DEFAULT_PRICING_SETTINGS,
    },
  });

  for (let i = 0; i < DEFAULT_ACCOMMODATIONS.length; i++) {
    const acc = DEFAULT_ACCOMMODATIONS[i];
    await prisma.accommodationCategory.upsert({
      where: { code: acc.code },
      update: {},
      create: {
        ...acc,
        sortOrder: i,
        isActive: true,
      },
    });
  }

  for (let i = 0; i < DEFAULT_VEHICLES.length; i++) {
    const veh = DEFAULT_VEHICLES[i];
    await prisma.vehicleCategory.upsert({
      where: { code: veh.code },
      update: {},
      create: {
        ...veh,
        sortOrder: i,
        isActive: true,
      },
    });
  }

  for (const rule of DEFAULT_REGIONAL_SURCHARGES) {
    await prisma.regionalSurchargeRule.upsert({
      where: { stateName: rule.stateName },
      update: {},
      create: {
        stateName: rule.stateName,
        surchargePercent: rule.surchargePercent,
        isActive: rule.isActive,
        notes: "Default 20% regional transportation surcharge.",
      },
    });
  }

  const existingRecurring = await prisma.blackoutRule.findFirst({
    where: {
      name: DEFAULT_BLACKOUT_RULES[0].name,
      isRecurringAnnual: true,
    },
  });

  if (!existingRecurring) {
    await prisma.blackoutRule.create({
      data: {
        name: DEFAULT_BLACKOUT_RULES[0].name,
        startMonth: 12,
        startDay: 20,
        endMonth: 1,
        endDay: 5,
        isRecurringAnnual: true,
        markupPercent: 35,
        isActive: true,
        notes: "Default recurring annual peak blackout period (20 Dec to 5 Jan inclusive).",
      },
    });
  }

  for (const dest of SPECIAL_DESTINATIONS) {
    await prisma.destinationRule.upsert({
      where: {
        destinationName_stateName: {
          destinationName: dest.destinationName,
          stateName: dest.stateName,
        },
      },
      update: {},
      create: {
        destinationName: dest.destinationName,
        stateName: dest.stateName,
        requiresManualCosting: true,
        suggestedPermits: dest.suggestedPermits,
        notes: dest.notes,
        isActive: true,
      },
    });
  }

  console.log("Seed complete. No default user credentials were created.");
  console.log("Run `npm run setup:admin` with SETUP_ADMIN_NAME, SETUP_ADMIN_EMAIL, and SETUP_ADMIN_PASSWORD to create the first Super Admin.");
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
