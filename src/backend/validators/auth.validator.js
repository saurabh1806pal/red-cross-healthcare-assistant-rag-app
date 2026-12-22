
const MEMBER_ID_REGEX = /^\d{10}$/;

export function validateIdentityInput(data) {
  const errors = [];

  const memberId = String(data.memberId ?? "").trim();
  const firstName = String(data.firstName ?? "").trim();
  const lastName = String(data.lastName ?? "").trim();
  const dateOfBirth = String(data.dateOfBirth ?? "").trim();

  if (!MEMBER_ID_REGEX.test(memberId)) {
    errors.push("Member ID must contain exactly 10 digits.");
  }

  if (!firstName || firstName.length > 100) {
    errors.push("Valid first name is required.");
  }

  if (!lastName || lastName.length > 100) {
    errors.push("Valid last name is required.");
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth)) {
    errors.push("Date of birth must use YYYY-MM-DD format.");
  } else {
    const parsed = new Date(`${dateOfBirth}T00:00:00.000Z`);

    if (
      Number.isNaN(parsed.getTime()) ||
      parsed.toISOString().slice(0, 10) !== dateOfBirth
    ) {
      errors.push("Invalid date of birth.");
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    data: {
      memberId,
      firstName,
      lastName,
      dateOfBirth,
    },
  };
}
