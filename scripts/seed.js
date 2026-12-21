
require("dotenv").config();

const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

const plans = [
  {
    planCode: "WA-EVERGREEN-PPO",
    planName: "Washington Evergreen PPO",
    planType: "PPO",
  },
  {
    planCode: "WA-EVERGREEN-HMO",
    planName: "Washington Evergreen HMO",
    planType: "HMO",
  },
  {
    planCode: "WA-EVERGREEN-EPO",
    planName: "Washington Evergreen EPO",
    planType: "EPO",
  },
];

const locations = [
  {
    city: "Seattle",
    state: "WA",
    zipCode: "98101",
  },
  {
    city: "Bellevue",
    state: "WA",
    zipCode: "98004",
  },
  {
    city: "Tacoma",
    state: "WA",
    zipCode: "98402",
  },
  {
    city: "Spokane",
    state: "WA",
    zipCode: "99201",
  },
  {
    city: "Vancouver",
    state: "WA",
    zipCode: "98660",
  },
];

const firstNames = [
  "James", "Michael", "Robert", "John", "David",
  "William", "Richard", "Joseph", "Thomas", "Daniel",
  "Mary", "Patricia", "Jennifer", "Linda", "Elizabeth",
  "Barbara", "Susan", "Jessica", "Sarah", "Karen"
];

const lastNames = [
  "Smith", "Johnson", "Williams", "Brown", "Jones",
  "Garcia", "Miller", "Davis", "Wilson", "Anderson",
  "Taylor", "Thomas", "Moore", "Martin", "Jackson",
  "Thompson", "White", "Harris", "Clark", "Lewis"
];

async function seedPlans() {
  console.log("\nSeeding insurance plans...");

  const createdPlans = [];

  for (const plan of plans) {
    const result = await prisma.plan.upsert({
      where: {
        planCode: plan.planCode,
      },

      update: {
        planName: plan.planName,
        planType: plan.planType,
      },

      create: {
        ...plan,
        carrierName: "Evergreen Demo Insurance",
        marketState: "WA",
        country: "US",
        effectiveDate: new Date("2026-01-01"),
        terminationDate: new Date("2026-12-31"),
        status: "ACTIVE",
      },
    });

    createdPlans.push(result);

    console.log(`Plan ready: ${result.planName}`);
  }

  return createdPlans;
}

async function seedMembers(createdPlans) {
  console.log("\nSeeding members...");

  for (let i = 0; i < 20; i++) {
    const firstName = firstNames[i];
    const lastName = lastNames[i];

    const location = locations[i % locations.length];

    const plan = createdPlans[i % createdPlans.length];

    const memberId = String(1000000000 + i + 1);

    const dateOfBirth = new Date(
      1960 + (i % 35),
      i % 12,
      1 + (i % 27)
    );

    const member = await prisma.member.upsert({
      where: {
        memberId,
      },

      update: {
        firstName,
        lastName,
        planId: plan.id,
        zipCode: location.zipCode,
        city: location.city,
      },

      create: {
        memberId,
        firstName,
        lastName,
        dateOfBirth,

        email: `member${i + 1}@example.test`,

        zipCode: location.zipCode,
        city: location.city,
        state: "WA",
        country: "US",

        planId: plan.id,
        status: "ACTIVE",
      },
    });

    console.log(
      `Member ready: ${member.memberId} | ${member.firstName} ${member.lastName} | ${plan.planType}`
    );
  }
}

// Medical Claims here


async function seedMedicalClaims(members) {
  console.log("\nSeeding medical claims...");

  const statuses = [
    "PAID",
    "PROCESSED",
    "PARTIALLY_PAID",
    "PENDING",
    "DENIED",
  ];

  const facilities = [
    "Evergreen Medical Center",
    "Seattle General Hospital",
    "Bellevue Medical Clinic",
    "Tacoma Regional Hospital",
    "Spokane Health Center",
    "Vancouver Medical Center",
  ];

  for (let i = 0; i < 50; i++) {
    const member = members[i % members.length];

    const billed = 50000 + i * 1375;
    const denied = i % 5 === 4;
    const allowed = denied ? 0 : Math.round(billed * 0.8);

    const status = statuses[i % statuses.length];

    const paid =
      denied || status === "PENDING"
        ? 0
        : Math.round(allowed * 0.75);

    const responsibility = denied || status === "PENDING"
      ? 0
      : allowed - paid;

    const claimId = `WA-MED-2026-${String(i + 1).padStart(5, "0")}`;

    const serviceDate = new Date(
      Date.UTC(2026, i % 12, 5 + (i % 20))
    );

    await prisma.medicalClaim.upsert({
      where: {
        memberId_claimId: {
          memberId: member.id,
          claimId,
        },
      },

      update: {
        claimStatus: status,
        billedAmountCents: billed,
        allowedAmountCents: allowed,
        paidAmountCents: paid,
        responsibilityCents: responsibility,
      },

      create: {
        claimId,
        memberId: member.id,
        planId: member.planId,

        providerName: `Dr. Provider ${i + 1}`,
        facilityName: facilities[i % facilities.length],
        providerNpi: String(1000000000 + i),

        serviceDate,
        receivedDate: new Date(
          serviceDate.getTime() + 5 * 86400000
        ),

        claimStatus: status,

        billedAmountCents: billed,
        allowedAmountCents: allowed,
        paidAmountCents: paid,
        responsibilityCents: responsibility,

        denialReason: denied
          ? "Synthetic demo denial: documentation required."
          : null,

        currency: "USD",
      },
    });
  }

  console.log("50 medical claims ready.");
}

// Seeding Prescription Claims


async function seedPrescriptionClaims(members) {
  console.log("\nSeeding prescription claims...");

  const pharmacies = [
    "Demo Pharmacy Seattle",
    "Demo Pharmacy Bellevue",
    "Demo Pharmacy Tacoma",
    "Demo Pharmacy Spokane",
    "Demo Pharmacy Vancouver",
  ];

  const medications = [
    "Synthetic Medication A",
    "Synthetic Medication B",
    "Synthetic Medication C",
    "Synthetic Medication D",
    "Synthetic Medication E",
  ];

  for (let i = 0; i < 30; i++) {
    const member = members[i % members.length];

    const totalCost = 1500 + i * 225;
    const insurancePaid = Math.round(totalCost * 0.8);
    const memberPaid = totalCost - insurancePaid;

    const prescriptionClaimId =
      `WA-RX-2026-${String(i + 1).padStart(5, "0")}`;

    const fillDate = new Date(
      Date.UTC(2026, i % 12, 10 + (i % 15))
    );

    await prisma.prescriptionClaim.upsert({
      where: {
        memberId_prescriptionClaimId: {
          memberId: member.id,
          prescriptionClaimId,
        },
      },

      update: {
        totalCostCents: totalCost,
        insurancePaidCents: insurancePaid,
        memberPaidCents: memberPaid,
      },

      create: {
        prescriptionClaimId,

        memberId: member.id,
        planId: member.planId,

        pharmacyName: pharmacies[i % pharmacies.length],
        medicationName: medications[i % medications.length],

        // Synthetic NDC-like test values.
        ndc: String(10000000000 + i),

        prescriptionDate: fillDate,
        fillDate,

        quantity: 30,
        daysSupply: 30,
        refillNumber: i % 3,

        claimStatus: "PAID",

        totalCostCents: totalCost,
        insurancePaidCents: insurancePaid,
        memberPaidCents: memberPaid,

        priorAuthorizationStatus: "NOT_REQUIRED",

        currency: "USD",
      },
    });
  }

  console.log("30 prescription claims ready.");
}

// UCard Accounts and Transactions here


async function seedUCardAccounts(members) {
  console.log("\nSeeding UCard accounts...");

  for (let i = 0; i < members.length; i++) {
    const member = members[i];

    const account = await prisma.uCardAccount.upsert({
      where: {
        memberId: member.id,
      },

      update: {
        balances: {
          otc: {
            balanceCents: 9000,
            allowanceCents: 10000,
            frequency: "QUARTERLY",
          },
          healthyFood: {
            balanceCents: 3500,
            allowanceCents: 5000,
            frequency: "MONTHLY",
          },
        },
      },

      create: {
        memberId: member.id,

        accountNumber: `DEMO-UCARD-${String(i + 1).padStart(5, "0")}`,

        accountStatus: "ACTIVE",

        balances: {
          otc: {
            balanceCents: 9000,
            allowanceCents: 10000,
            frequency: "QUARTERLY",
          },
          healthyFood: {
            balanceCents: 3500,
            allowanceCents: 5000,
            frequency: "MONTHLY",
          },
        },

        currency: "USD",
        lastSyncedAt: new Date(),
      },
    });

    const transactions = [
      {
        transactionId: `WA-UCARD-${String(i + 1).padStart(5, "0")}-01`,
        category: "OTC",
        merchantName: "Demo Retailer",
        amountCents: 1000,
      },
      {
        transactionId: `WA-UCARD-${String(i + 1).padStart(5, "0")}-02`,
        category: "HEALTHY_FOOD",
        merchantName: "Demo Grocery Store",
        amountCents: 1500,
      },
    ];

    for (const transaction of transactions) {
      await prisma.uCardTransaction.upsert({
        where: {
          transactionId: transaction.transactionId,
        },

        update: {
          amountCents: transaction.amountCents,
        },

        create: {
          ...transaction,
          accountId: account.id,
          transactionDate: new Date(),
          status: "COMPLETED",
        },
      });
    }
  }

  console.log("20 UCard accounts ready.");
  console.log("40 UCard transactions ready.");
}


// Debug and Main Function

async function main() {
  console.log("====================================");
  console.log("WASHINGTON HEALTHCARE DATA SEED");
  console.log("====================================");

  const createdPlans = await seedPlans();

  await seedMembers(createdPlans);

  const members = await prisma.member.findMany({
    where: {
      state: "WA",
      status: "ACTIVE",
    },
    orderBy: {
      memberId: "asc",
    },
  });

  if (members.length !== 20) {
    throw new Error(
      `Expected 20 demo members, found ${members.length}`
    );
  }

  await seedMedicalClaims(members);
  await seedPrescriptionClaims(members);
  await seedUCardAccounts(members);

  console.log("\n====================================");
  console.log("DATA SEEDING COMPLETED");
  console.log("====================================");
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
