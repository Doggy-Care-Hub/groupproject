
const WEEK_IN_MS = 7 * 24 * 60 * 60 * 1000;

function parseDateOnly(value) {
  if (typeof value !== "string" || !value.trim()) {
    return null;
  }

  const parts = value.split("-").map(Number);

  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    return null;
  }

  const [year, month, day] = parts;
  const date = new Date(year, month - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date;
}

function getDateKey(date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

function addWeeks(dateString, weeks) {
  const date = parseDateOnly(dateString);

  if (!date || !Number.isFinite(Number(weeks))) {
    return null;
  }

  date.setDate(date.getDate() + Number(weeks) * 7);

  return getDateKey(date);
}

function formatDate(value) {
  const date = parseDateOnly(value);

  if (!date) return "Not available";

  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getWeeksBetween(startValue, endValue) {
  const start = parseDateOnly(startValue);
  const end = parseDateOnly(endValue);

  if (!start || !end) return null;

  const startUTC = Date.UTC(
    start.getFullYear(),
    start.getMonth(),
    start.getDate()
  );

  const endUTC = Date.UTC(
    end.getFullYear(),
    end.getMonth(),
    end.getDate()
  );

  return (endUTC - startUTC) / WEEK_IN_MS;
}

function isCompletedRecord(record) {
  return (
    record.status === "Completed" &&
    Boolean(parseDateOnly(record.date))
  );
}

function getRecordScheduleKey(record) {
  if (record.scheduleKey) {
    return record.scheduleKey;
  }

  // Backward compatibility for older vaccination records.
  if (record.vaccineCategory === "Core") return "core";
  if (record.vaccineCategory === "Rabies") return "rabies";
  if (record.vaccineCategory === "Non-core") return "non_core";

  return "unknown";
}

function getCompletedRecords(records, scheduleKey) {
  return records
    .filter(
      (record) =>
        isCompletedRecord(record) &&
        getRecordScheduleKey(record) === scheduleKey
    )
    .sort((a, b) => a.date.localeCompare(b.date));
}

function makeAssessment(
  key,
  title,
  status,
  message,
  dateLabel = ""
) {
  return {
    key,
    title,
    status,
    message,
    dateLabel,
  };
}

// Core vaccination assessment.
function buildCoreAssessment({
  dog,
  records,
  config,
  historyStatus,
  ageInMonths,
  today,
}) {
  if (!config || config.isEnabled !== true) {
    return makeAssessment(
      "core",
      "Core Vaccination",
      "Not configured",
      "An enabled Core schedule configuration was not found in Firestore."
    );
  }

  const completedRecords = records.filter(isCompletedRecord);

  // Never vaccinated must not conflict with existing records.
  if (
    historyStatus === "never_vaccinated" &&
    completedRecords.length > 0
  ) {
    return makeAssessment(
      "core",
      "Core Vaccination",
      "History conflict",
      "The profile says never vaccinated, but completed vaccination records exist. Review the vaccination history before generating a schedule."
    );
  }

  const coreRecords = getCompletedRecords(records, "core");
  const latest = coreRecords[coreRecords.length - 1] || null;

  const startMin = Number(config.startAgeMinWeeks);
  const startMax = Number(config.startAgeMaxWeeks);
  const intervalMin = Number(config.repeatIntervalMinWeeks);
  const intervalMax = Number(config.repeatIntervalMaxWeeks);
  const finalAge = Number(config.finalPrimaryDoseMinAgeWeeks);

  // Existing completed Core vaccination history.
  if (latest) {
    // Use a veterinarian-confirmed due date when available.
    if (
      latest.nextDate &&
      latest.nextDateConfirmedByVet === true
    ) {
      return makeAssessment(
        "core",
        "Core Vaccination",
        "Vet-confirmed date",
        `The latest completed Core vaccination was recorded on ${formatDate(latest.date)}.`,
        `Next due date: ${formatDate(latest.nextDate)}`
      );
    }

    if (latest.nextDate) {
      return makeAssessment(
        "core",
        "Core Vaccination",
        "Confirmation needed",
        `A next due date (${formatDate(latest.nextDate)}) exists, but it is not marked as veterinarian-confirmed. Confirm it before relying on that date.`
      );
    }

    const doseNumber = Number(latest.doseNumber);
    const birthDate = parseDateOnly(dog.dateOfBirth);

    if (
      !birthDate ||
      !Number.isInteger(doseNumber) ||
      doseNumber < 1 ||
      !Number.isFinite(finalAge) ||
      finalAge <= 0 ||
      !Number.isFinite(intervalMin) ||
      !Number.isFinite(intervalMax) ||
      intervalMin <= 0 ||
      intervalMax < intervalMin
    ) {
      return makeAssessment(
        "core",
        "Core Vaccination",
        "Veterinary review required",
        `The latest completed Core vaccination was recorded on ${formatDate(latest.date)}. A reliable DOB, dose number or valid schedule configuration is missing. The next date cannot safely be calculated.`
      );
    }

    const ageAtLastDose = getWeeksBetween(
      dog.dateOfBirth,
      latest.date
    );

    if (ageAtLastDose === null || ageAtLastDose < 0) {
      return makeAssessment(
        "core",
        "Core Vaccination",
        "Date verification required",
        "The dog's birth date and vaccination date need to be checked before calculating another dose."
      );
    }

    // The primary series has reached the configured final-dose age.
    if (ageAtLastDose >= finalAge) {
      const followUpAge = Number(config.additionalDoseAgeWeeks);
      const serologyAge = Number(config.serologyEarliestAgeWeeks);

      if (
        Number.isFinite(followUpAge) &&
        followUpAge > 0
      ) {
        const followUpDate = addWeeks(
          dog.dateOfBirth,
          followUpAge
        );

        return makeAssessment(
          "core",
          "Core Vaccination",
          "Follow-up assessment",
          `The latest recorded Core dose was given at approximately ${ageAtLastDose.toFixed(1)} weeks of age. WSAVA guidance describes follow-up around 26 weeks, with serology or an additional dose considered by a veterinarian. This is not an automatic vaccination instruction.`,
          `Approximate follow-up point: ${formatDate(followUpDate)}`
        );
      }

      return makeAssessment(
        "core",
        "Core Vaccination",
        "Follow-up assessment",
        `The latest Core dose was recorded at or after ${finalAge} weeks. A veterinarian should determine the appropriate follow-up.`
      );
    }

    // Calculate the next possible dose window.
    const windowStart = addWeeks(
      latest.date,
      intervalMin
    );

    const windowEnd = addWeeks(
      latest.date,
      intervalMax
    );

    if (!windowStart || !windowEnd) {
      return makeAssessment(
        "core",
        "Core Vaccination",
        "Date calculation unavailable",
        "The next assessment window could not be calculated. Please check the vaccination date and schedule rules."
      );
    }

    const earliestNextAge = ageAtLastDose + intervalMin;
    const latestNextAge = ageAtLastDose + intervalMax;

    let additionalNote = "";

    if (latestNextAge < finalAge) {
      additionalNote =
        ` This may not be the final primary dose. The series may need to continue until a dose is given at or after ${finalAge} weeks of age.`;
    } else if (earliestNextAge < finalAge) {
      additionalNote =
        ` This window overlaps the minimum final-dose age of ${finalAge} weeks. The veterinarian must determine the appropriate date.`;
    } else {
      additionalNote =
        ` This window is at or after the configured ${finalAge}-week final-dose threshold. Veterinary confirmation is still required.`;
    }

    return makeAssessment(
      "core",
      "Core Vaccination",
      windowEnd < today
        ? "Suggested window passed"
        : windowStart <= today
          ? "Dose assessment window"
          : "Upcoming dose window",
      `Dose ${doseNumber} is recorded. The configured interval gives a possible next-dose assessment window. A veterinarian must confirm the actual dose and date.${additionalNote}`,
      `${formatDate(windowStart)} – ${formatDate(windowEnd)}`
    );
  }

  // No completed Core record exists.
  if (historyStatus !== "never_vaccinated") {
    const message =
      historyStatus === "unknown"
        ? "No completed Core vaccination record was found and the vaccination history is unknown. This does not mean the dog has never been vaccinated."
        : "No completed Core vaccination record was found. Add the available Core records or ask a veterinarian to review the dog's history.";

    return makeAssessment(
      "core",
      "Core Vaccination",
      "History confirmation required",
      message
    );
  }

  if (
    !Number.isFinite(startMin) ||
    !Number.isFinite(startMax) ||
    startMin < 0 ||
    startMax < startMin
  ) {
    return makeAssessment(
      "core",
      "Core Vaccination",
      "Invalid configuration",
      "The Core starting-age rules in Firestore need to be checked."
    );
  }

  // DOB available: calculate an initial date window.
  if (dog.dateOfBirth) {
    const birthDate = parseDateOnly(dog.dateOfBirth);
    const todayDate = parseDateOnly(today);

    if (!birthDate || !todayDate || birthDate > todayDate) {
      return makeAssessment(
        "core",
        "Core Vaccination",
        "Invalid birth date",
        "Check the dog's Date of Birth before calculating a schedule window."
      );
    }

    const ageWeeks = getWeeksBetween(
      dog.dateOfBirth,
      today
    );

    const windowStart = addWeeks(
      dog.dateOfBirth,
      startMin
    );

    const windowEnd = addWeeks(
      dog.dateOfBirth,
      startMax
    );

    if (ageWeeks > startMax) {
      return makeAssessment(
        "core",
        "Core Vaccination",
        "Catch-up assessment required",
        "The usual puppy starting-age window has passed. A veterinarian should determine an appropriate catch-up plan instead of applying the routine puppy sequence automatically."
      );
    }

    return makeAssessment(
      "core",
      "Core Vaccination",
      ageWeeks < startMin
        ? "Upcoming first-dose window"
        : "Initial assessment window",
      `The owner reports that the dog has never been vaccinated. WSAVA guidance gives a starting age of ${startMin}–${startMax} weeks for the routine Core puppy series. Arrange veterinary confirmation.`,
      `${formatDate(windowStart)} – ${formatDate(windowEnd)}`
    );
  }

  // Manual age is approximate and cannot provide an exact calendar date.
  if (ageInMonths !== null && ageInMonths !== undefined) {
    const ageWeeks = ageInMonths * 4.345;

    if (ageWeeks < startMin) {
      return makeAssessment(
        "core",
        "Core Vaccination",
        "Below starting age",
        `The manually entered age is below the configured minimum of ${startMin} weeks. Because DOB is unavailable, an exact future date cannot be calculated. Confirm the age with a veterinarian.`
      );
    }

    if (ageWeeks <= startMax) {
      return makeAssessment(
        "core",
        "Core Vaccination",
        "Initial assessment window",
        "The approximate manual age falls within the configured starting-age range. DOB is unavailable, so no calendar date can be generated. Arrange veterinary confirmation."
      );
    }

    return makeAssessment(
      "core",
      "Core Vaccination",
      "Catch-up assessment required",
      "The manually entered age is beyond the usual puppy starting-age window. A veterinarian should decide the appropriate catch-up schedule."
    );
  }

  return makeAssessment(
    "core",
    "Core Vaccination",
    "Age required",
    "Enter a reliable DOB or approximate age before assessing the Core vaccination starting window."
  );
}

// Rabies assessment.
function buildRabiesAssessment({
  dog,
  records,
  config,
  historyStatus,
  ageInMonths,
}) {
  if (!config || config.isEnabled !== true) {
    return makeAssessment(
      "rabies",
      "Rabies Vaccination",
      "Not configured",
      "An enabled Rabies schedule configuration was not found in Firestore."
    );
  }

  const completedRecords = records.filter(isCompletedRecord);

  if (
    historyStatus === "never_vaccinated" &&
    completedRecords.length > 0
  ) {
    return makeAssessment(
      "rabies",
      "Rabies Vaccination",
      "History conflict",
      "The profile says never vaccinated, but completed vaccination records exist. Review the vaccination history before generating a Rabies assessment."
    );
  }

  const rabiesRecords = getCompletedRecords(
    records,
    "rabies"
  );

  const latest = rabiesRecords[rabiesRecords.length - 1] || null;

  if (latest) {
    if (
      latest.nextDate &&
      latest.nextDateConfirmedByVet === true
    ) {
      return makeAssessment(
        "rabies",
        "Rabies Vaccination",
        "Vet-confirmed date",
        `The latest completed Rabies vaccination was recorded on ${formatDate(latest.date)}. The configured rule uses a veterinarian-confirmed date rather than calculating a universal interval.`,
        `Next due date: ${formatDate(latest.nextDate)}`
      );
    }

    if (latest.nextDate) {
      return makeAssessment(
        "rabies",
        "Rabies Vaccination",
        "Confirmation needed",
        `A next due date (${formatDate(latest.nextDate)}) exists, but it is not marked as veterinarian-confirmed. Check the vaccine product label and confirm the date with a veterinarian.`
      );
    }

    return makeAssessment(
      "rabies",
      "Rabies Vaccination",
      "Veterinary confirmation required",
      `The latest completed Rabies vaccination was recorded on ${formatDate(latest.date)}, but no veterinarian-confirmed next due date is saved. Check local requirements and the vaccine product's licensed duration of immunity.`
    );
  }

  if (historyStatus === "never_vaccinated") {
    const minimumAgeWeeks = Number(config.minimumAgeWeeks);

    if (
      Number.isFinite(minimumAgeWeeks) &&
      minimumAgeWeeks > 0 &&
      ageInMonths !== null &&
      ageInMonths !== undefined
    ) {
      const ageWeeks = ageInMonths * 4.345;

      if (ageWeeks < minimumAgeWeeks) {
        return makeAssessment(
          "rabies",
          "Rabies Vaccination",
          "Minimum age not reached",
          `The approximate age is below the configured ${minimumAgeWeeks}-week minimum. A veterinarian must assess eligibility and the appropriate first vaccination date.`
        );
      }
    }

    if (ageInMonths === null || ageInMonths === undefined) {
      return makeAssessment(
        "rabies",
        "Rabies Vaccination",
        "Age confirmation required",
        "The owner reports that the dog has never been vaccinated, but age is unavailable. Confirm age and vaccination eligibility with a veterinarian."
      );
    }

    return makeAssessment(
      "rabies",
      "Rabies Vaccination",
      "First-dose assessment required",
      "The owner reports that the dog has never been vaccinated. A veterinarian must assess the dog's age, local requirements and the specific vaccine product before setting a date."
    );
  }

  return makeAssessment(
    "rabies",
    "Rabies Vaccination",
    "History confirmation required",
    "No completed Rabies vaccination record was found. Confirm the dog's previous vaccination history and check the vaccine product and local requirements with a veterinarian. No due date has been assumed."
  );
}

// Public function used by Vaccinations.jsx.
export function buildVaccinationScheduleAssessments({
  dog,
  records = [],
  guides = [],
  historyStatus = "unknown",
  ageInMonths = null,
  today,
}) {
  if (!dog) return [];

  const currentDate = today || getDateKey(new Date());

  // Only use records belonging to the selected dog.
  const dogRecords = records.filter(
    (record) => record.dogId === dog.id
  );

  const coreGuide = guides.find(
    (guide) =>
      guide.scheduleConfig?.scheduleKey === "core"
  );

  const rabiesGuide = guides.find(
    (guide) =>
      guide.scheduleConfig?.scheduleKey === "rabies"
  );

  return [
    buildCoreAssessment({
      dog,
      records: dogRecords,
      config: coreGuide?.scheduleConfig,
      historyStatus,
      ageInMonths,
      today: currentDate,
    }),

    buildRabiesAssessment({
      dog,
      records: dogRecords,
      config: rabiesGuide?.scheduleConfig,
      historyStatus,
      ageInMonths,
    }),
  ];
}
