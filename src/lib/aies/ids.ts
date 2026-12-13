/** Stable DOM id for a form-error key such as "coApplicant.monthlyIncome". */
export const fieldId = (key: string) => `f-${key.replace(/\./g, "-")}`;
