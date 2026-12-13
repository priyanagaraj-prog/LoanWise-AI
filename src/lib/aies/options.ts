/** Option lists shared by forms, validation and the catalogue. */

export interface Option<T extends string = string> {
  value: T;
  label: string;
}

export const ADMISSION_OPTIONS: Option[] = [
  { value: "confirmed", label: "Confirmed – I have an admission offer" },
  { value: "applied", label: "Applied – awaiting the result" },
  { value: "not_applied", label: "Not applied yet" },
];

export const DESTINATION_OPTIONS: Option[] = [
  { value: "india", label: "In India" },
  { value: "abroad", label: "Outside India" },
];

export const EMPLOYMENT_OPTIONS: Option[] = [
  { value: "government", label: "Government employee" },
  { value: "public_sector", label: "Public sector undertaking" },
  { value: "private", label: "Private sector employee" },
  { value: "contract", label: "Contract / temporary employee" },
  { value: "other", label: "Other" },
];

export const SALARIED_PURPOSES: Option[] = [
  { value: "home_purchase", label: "Home purchase or construction" },
  { value: "home_renovation", label: "Home renovation" },
  { value: "vehicle", label: "Vehicle purchase" },
  { value: "personal", label: "Personal expenses" },
  { value: "medical", label: "Medical expenses" },
  { value: "debt_consolidation", label: "Consolidating existing debts" },
  { value: "other", label: "Other" },
];

export const BUSINESS_TYPE_OPTIONS: Option[] = [
  { value: "retail_trade", label: "Shop / retail or trading" },
  { value: "manufacturing", label: "Small manufacturing or processing" },
  { value: "services", label: "Service business" },
  { value: "professional", label: "Independent professional" },
  { value: "transport", label: "Transport operator" },
  { value: "allied_agri", label: "Allied agricultural activity (e.g. dairy, poultry)" },
  { value: "crop_cultivation", label: "Crop cultivation" },
  { value: "other", label: "Other" },
];

export const SELF_EMPLOYED_PURPOSES: Option[] = [
  { value: "working_capital", label: "Working capital" },
  { value: "equipment", label: "Equipment or machinery" },
  { value: "business_expansion", label: "Business expansion" },
  { value: "vehicle_commercial", label: "Commercial vehicle" },
  { value: "other", label: "Other" },
];

export const GENDER_OPTIONS: Option[] = [
  { value: "Male", label: "Male" },
  { value: "Female", label: "Female" },
];
export const YES_NO_OPTIONS: Option[] = [
  { value: "Yes", label: "Yes" },
  { value: "No", label: "No" },
];
export const DEPENDENTS_OPTIONS: Option[] = [
  { value: "0", label: "0" },
  { value: "1", label: "1" },
  { value: "2", label: "2" },
  { value: "3+", label: "3 or more" },
];
export const EDUCATION_OPTIONS: Option[] = [
  { value: "Graduate", label: "Graduate" },
  { value: "Not Graduate", label: "Not a graduate" },
];
export const CREDIT_HISTORY_OPTIONS: Option[] = [
  { value: "1", label: "Meets lender guidelines (1)" },
  { value: "0", label: "Does not meet guidelines (0)" },
];
export const PROPERTY_AREA_OPTIONS: Option[] = [
  { value: "Urban", label: "Urban" },
  { value: "Semiurban", label: "Semi-urban" },
  { value: "Rural", label: "Rural" },
];

export function labelFor(options: Option[], value: string): string {
  return options.find((o) => o.value === value)?.label ?? value;
}
