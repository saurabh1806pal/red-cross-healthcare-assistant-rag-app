
require("dotenv").config();

const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

const effectiveFrom = new Date("2026-01-01");



const dmeCatalog = [
  ["DME001", "Manual Wheelchair", "MOBILITY"],
  ["DME002", "Electric Wheelchair", "MOBILITY"],
  ["DME003", "Standard Walker", "MOBILITY"],
  ["DME004", "Rollator Walker", "MOBILITY"],
  ["DME005", "Hospital Bed", "HOME_CARE"],
  ["DME006", "Patient Lift", "HOME_CARE"],
  ["DME007", "Oxygen Concentrator", "RESPIRATORY"],
  ["DME008", "Portable Oxygen System", "RESPIRATORY"],
  ["DME009", "CPAP Machine", "RESPIRATORY"],
  ["DME010", "BiPAP Machine", "RESPIRATORY"],
  ["DME011", "Nebulizer", "RESPIRATORY"],
  ["DME012", "Blood Glucose Monitor", "DIABETIC"],
  ["DME013", "Insulin Pump", "DIABETIC"],
  ["DME014", "Continuous Glucose Monitor", "DIABETIC"],
  ["DME015", "Crutches", "MOBILITY"],
  ["DME016", "Knee Scooter", "MOBILITY"],
  ["DME017", "Hospital Mattress", "HOME_CARE"],
  ["DME018", "Transfer Bench", "BATHROOM_SAFETY"],
  ["DME019", "Shower Chair", "BATHROOM_SAFETY"],
  ["DME020", "Raised Toilet Seat", "BATHROOM_SAFETY"],
  ["DME021", "Suction Machine", "RESPIRATORY"],
  ["DME022", "Tracheostomy Supplies", "RESPIRATORY"],
  ["DME023", "Feeding Pump", "HOME_CARE"],
  ["DME024", "Power Mobility Scooter", "MOBILITY"],
  ["DME025", "Alternating Pressure Mattress", "HOME_CARE"],
];

async function seedDME(plans) {
  console.log("\nSeeding DME catalog...");

  const dmeItems = [];

  for (const [dmeCode, name, category] of dmeCatalog) {
    const item = await prisma.dMEItem.upsert({
      where: { dmeCode },

      update: {
        name,
        category,
      },

      create: {
        dmeCode,
        name,
        category,
        description: `Synthetic demonstration catalog entry for ${name}.`,
        status: "ACTIVE",
      },
    });

    dmeItems.push(item);
  }

  console.log(`${dmeItems.length} DME items ready.`);

  console.log("\nSeeding DME plan rules...");

  for (let i = 0; i < dmeItems.length; i++) {
    for (let j = 0; j < plans.length; j++) {
      const item = dmeItems[i];
      const plan = plans[j];

      const covered = (i + j) % 5 !== 0;
      const authorizationRequired =
        plan.planType === "HMO" || (i + j) % 4 === 0;

      const data = {
        covered,
        priorAuthorizationRequired: authorizationRequired,
        coinsurancePercentage: covered
          ? plan.planType === "HMO" ? 10 : 20
          : null,
        coverageLimitCents: covered ? 100000 : null,
        limitations: covered
          ? "Synthetic rule: subject to medical necessity and plan limitations."
          : "Synthetic rule: not covered under this demo configuration.",
        effectiveFrom,
        effectiveUntil: new Date("2026-12-31"),
      };

      await prisma.dMEPlanRule.upsert({
        where: {
          dmeItemId_planId_effectiveFrom: {
            dmeItemId: item.id,
            planId: plan.id,
            effectiveFrom,
          },
        },

        update: data,

        create: {
          dmeItemId: item.id,
          planId: plan.id,
          ...data,
        },
      });
    }
  }

  console.log(`${dmeItems.length * plans.length} DME plan rules ready.`);
}



const washingtonCities = [
  {
    city: "Seattle",
    zipCode: "98101",
    latitude: 47.6062,
    longitude: -122.3321,
  },
  {
    city: "Bellevue",
    zipCode: "98004",
    latitude: 47.6101,
    longitude: -122.2015,
  },
  {
    city: "Tacoma",
    zipCode: "98402",
    latitude: 47.2529,
    longitude: -122.4443,
  },
  {
    city: "Spokane",
    zipCode: "99201",
    latitude: 47.6588,
    longitude: -117.4260,
  },
  {
    city: "Vancouver",
    zipCode: "98660",
    latitude: 45.6387,
    longitude: -122.6615,
  },
];

const specialties = [
  "Cardiology",
  "Oncology",
  "Dermatology",
  "Neurology",
  "Orthopedics",
  "Pediatrics",
  "Psychiatry",
  "Ophthalmology",
  "Endocrinology",
  "Gastroenterology",
];

const providerTypes = [
  "PHYSICIAN",
  "SPECIALIST",
  "HOSPITAL",
  "CLINIC",
  "FACILITY",
];

const providerFirstNames = [
  "Alex", "Jordan", "Taylor", "Morgan", "Casey",
  "Riley", "Cameron", "Avery", "Drew", "Jamie",
];

const providerLastNames = [
  "Anderson", "Bennett", "Carter", "Collins", "Edwards",
  "Foster", "Griffin", "Hayes", "Jenkins", "Morgan",
];

const providerPlanAssignments = [
  [0, 1],
  [1, 2],
  [2, 0],
];



function getBenefitConfigurations(plan) {
  const isHMO = plan.planType === "HMO";
  const isPPO = plan.planType === "PPO";

  return [
    {
      benefitCode: "DENTAL_ANNUAL",
      benefitName: "Dental Annual Allowance",
      category: "DENTAL",
      rules: {
        annualAllowanceCents: isPPO ? 150000 : isHMO ? 100000 : 125000,
        preventiveCoverage: 100,
        basicCoverage: 80,
        majorCoverage: 50,
        currency: "USD",
      },
    },
    {
      benefitCode: "VISION_ANNUAL",
      benefitName: "Vision Annual Allowance",
      category: "VISION",
      rules: {
        annualAllowanceCents: isPPO ? 30000 : isHMO ? 20000 : 25000,
        eyeExamCopayCents: 0,
        framesAllowanceCents: isPPO ? 20000 : 15000,
        currency: "USD",
      },
    },
    {
      benefitCode: "PRIMARY_CARE",
      benefitName: "Primary Care Copay",
      category: "MEDICAL",
      rules: {
        copayCents: isHMO ? 1500 : isPPO ? 2500 : 2000,
        deductibleApplies: false,
      },
    },
    {
      benefitCode: "SPECIALIST_CARE",
      benefitName: "Specialist Copay",
      category: "MEDICAL",
      rules: {
        copayCents: isHMO ? 3500 : isPPO ? 4500 : 4000,
        deductibleApplies: false,
      },
    },
    {
      benefitCode: "MEDICAL_COINSURANCE",
      benefitName: "Medical Coinsurance",
      category: "MEDICAL",
      rules: {
        inNetworkPercentage: isHMO ? 10 : isPPO ? 20 : 15,
        outOfNetworkPercentage: isPPO ? 40 : null,
      },
    },
    {
      benefitCode: "MEDICAL_DEDUCTIBLE",
      benefitName: "Annual Medical Deductible",
      category: "MEDICAL",
      rules: {
        individualDeductibleCents: isHMO ? 50000 : isPPO ? 100000 : 75000,
        familyDeductibleCents: isHMO ? 100000 : isPPO ? 200000 : 150000,
        currency: "USD",
      },
    },
    {
      benefitCode: "OTC_ALLOWANCE",
      benefitName: "Over The Counter Allowance",
      category: "OTC",
      rules: {
        allowanceCents: isHMO ? 7500 : isPPO ? 10000 : 8500,
        frequency: "QUARTERLY",
        rolloverAllowed: false,
        currency: "USD",
      },
    },
    {
      benefitCode: "SPECIALIST_REFERRAL",
      benefitName: "Specialist Referral Requirements",
      category: "REFERRAL",
      rules: {
        referralRequired: isHMO,
        applicableTo: "SPECIALIST_VISITS",
        exceptions: [],
      },
    },
    {
      benefitCode: "DME_AUTHORIZATION",
      benefitName: "DME Prior Authorization",
      category: "PRIOR_AUTHORIZATION",
      rules: {
        priorAuthorizationRequired: isHMO,
        applicableTo: "DURABLE_MEDICAL_EQUIPMENT",
        medicalNecessityRequired: true,
      },
    },
    {
      benefitCode: "PRESCRIPTION_AUTHORIZATION",
      benefitName: "Prescription Prior Authorization",
      category: "PRIOR_AUTHORIZATION",
      rules: {
        priorAuthorizationRequired: isHMO,
        applicableTo: "PRESCRIPTION",
        exceptions: [],
      },
    },
  ];
}

async function seedBenefits(plans) {
  console.log("\nSeeding plan benefits...");

  let count = 0;

  for (const plan of plans) {
    const configurations = getBenefitConfigurations(plan);

    for (const benefit of configurations) {
      const existing = await prisma.benefitRule.findFirst({
        where: {
          planId: plan.id,
          benefitCode: benefit.benefitCode,
          effectiveFrom,
        },
      });

      const data = {
        ...benefit,
        planId: plan.id,
        effectiveFrom,
        effectiveUntil: new Date("2026-12-31"),
        status: "ACTIVE",
      };

      if (existing) {
        await prisma.benefitRule.update({
          where: { id: existing.id },
          data,
        });
      } else {
        await prisma.benefitRule.create({
          data,
        });
      }

      count++;
    }

    console.log(`Benefits configured: ${plan.planName}`);
  }

  console.log(`${count} benefit rules ready.`);
}



async function seedProviders(plans) {
  console.log("\nSeeding Washington providers...");

  const providers = [];

  for (let i = 0; i < 100; i++) {
    const city = washingtonCities[i % washingtonCities.length];

    const specialty = specialties[i % specialties.length];

    const firstName =
      providerFirstNames[i % providerFirstNames.length];

    const lastName =
      providerLastNames[
        Math.floor(i / providerFirstNames.length) %
        providerLastNames.length
      ];

    const providerId = `WA-PROV-${String(i + 1).padStart(5, "0")}`;

    const providerType =
      providerTypes[i % providerTypes.length];

    const latitude =
      city.latitude + ((i % 10) - 5) * 0.001;

    const longitude =
      city.longitude + ((i % 7) - 3) * 0.001;

    const data = {
      name: `Dr. ${firstName} ${lastName} ${i + 1}`,

      specialty,
      providerType,

      // Synthetic directory entries have no real NPI.
      npi: null,

      facilityName: `${city.city} Demo Medical Center`,

      address: {
        street: `${100 + i} Demo Avenue`,
        city: city.city,
        state: "WA",
        zipCode: city.zipCode,
        country: "US",
      },

      location: {
        type: "Point",
        coordinates: [
          longitude,
          latitude,
        ],
      },

      phone: null,
      status: "ACTIVE",
    };

    const provider = await prisma.provider.upsert({
      where: { providerId },

      update: data,

      create: {
        providerId,
        ...data,
      },
    });

    providers.push(provider);
  }

  console.log(`${providers.length} providers ready.`);

  console.log("\nSeeding provider networks...");

  for (let i = 0; i < providers.length; i++) {
    const provider = providers[i];

    const assignedPlanIndexes =
      i < 50
        ? providerPlanAssignments[i % 3]
        : [i % 3];

    for (const planIndex of assignedPlanIndexes) {
      const plan = plans[planIndex];

      const networkStatus =
        (i + planIndex) % 10 === 0
          ? "OUT_OF_NETWORK"
          : "IN_NETWORK";

      await prisma.providerNetwork.upsert({
        where: {
          providerId_planId_effectiveFrom: {
            providerId: provider.id,
            planId: plan.id,
            effectiveFrom,
          },
        },

        update: {
          networkStatus,
          effectiveUntil: null,
        },

        create: {
          providerId: provider.id,
          planId: plan.id,
          networkStatus,
          effectiveFrom,
          effectiveUntil: null,
        },
      });
    }
  }

  console.log("Provider network assignments ready.");
}



async function main() {
  console.log("========================================");
  console.log("WASHINGTON HEALTHCARE DATASET");
  console.log("========================================");

  const plans = await prisma.plan.findMany({
    where: {
      status: "ACTIVE",
      marketState: "WA",
    },
    orderBy: {
      planCode: "asc",
    },
  });

  if (plans.length !== 3) {
    throw new Error(
      `Expected 3 Washington plans, found ${plans.length}`
    );
  }

  await seedBenefits(plans);

  await seedDME(plans);

  await seedProviders(plans);

  console.log("\n========================================");
  console.log("HEALTHCARE DATASET COMPLETED");
  console.log("========================================");
}

main()
  .catch((error) => {
    console.error("Healthcare seeding failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
