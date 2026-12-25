
import { prisma } from "@/lib/prisma";

export async function findMemberForVerification({
  memberId,
  firstName,
  lastName,
  dateOfBirth,
}) {
  const startOfDay = new Date(`${dateOfBirth}T00:00:00.000Z`);

  const endOfDay = new Date(startOfDay);
  endOfDay.setUTCDate(endOfDay.getUTCDate() + 1);

  return prisma.member.findFirst({
    where: {
      memberId,
      firstName: {
        equals: firstName,
        mode: "insensitive",
      },
      lastName: {
        equals: lastName,
        mode: "insensitive",
      },
      dateOfBirth: {
        gte: startOfDay,
        lt: endOfDay,
      },
      status: "ACTIVE",
      state: "WA",
    },
    select: {
      id: true,
      memberId: true,
      firstName: true,
      lastName: true,
      email: true,
      phone: true,
      status: true,
    },
  });
}
