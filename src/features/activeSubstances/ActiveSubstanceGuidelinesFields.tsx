import {
  foodIntakeOptions,
  type DurationValue,
  type FoodIntakeType,
  type OralMedicationIntakeGuidelines,
} from "./activeSubstanceApi";

type ActiveSubstanceGuidelinesFieldsProps = {
  value: OralMedicationIntakeGuidelines;
  disabled?: boolean;
  onChange: (value: OralMedicationIntakeGuidelines) => void;
};

export function ActiveSubstanceGuidelinesFields({
  value,
  disabled = false,
  onChange,
}: ActiveSubstanceGuidelinesFieldsProps) {
  function updateGuidelines(nextValue: Partial<OralMedicationIntakeGuidelines>) {
    onChange({
      ...value,
      ...nextValue,
    });
  }

  return (
    <section className="ds-subsection" aria-label="Oral guidelines">
      <div className="ds-subsection__header">
        <h2>Oral Guidelines for Medication Intake and Relation to Meals</h2>
      </div>

      <label className="ds-field">
        <span className="ds-label">Food Intake Type</span>
        <select
          className="ds-select"
          value={value.foodIntakeType}
          disabled={disabled}
          onChange={(event) =>
            updateGuidelines({ foodIntakeType: event.target.value as FoodIntakeType })
          }
        >
          {foodIntakeOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>

      <div className="ds-duration-row">
        <DurationField
          label="Wait Before Eating"
          value={value.waitBefore}
          disabled={disabled}
          onChange={(waitBefore) => updateGuidelines({ waitBefore })}
        />
        <DurationField
          label="Wait After Eating"
          value={value.waitAfter}
          disabled={disabled}
          onChange={(waitAfter) => updateGuidelines({ waitAfter })}
        />
      </div>

      <label className="ds-field">
        <span className="ds-label">Meal Notes</span>
        <input
          className="ds-input"
          value={value.mealNotes ?? ""}
          disabled={disabled}
          onChange={(event) => updateGuidelines({ mealNotes: event.target.value })}
        />
      </label>

      <label className="ds-field">
        <span className="ds-label">Foods to Avoid While Taking the Drug</span>
        <input
          className="ds-input"
          value={value.avoidFoodDrug ?? ""}
          disabled={disabled}
          onChange={(event) => updateGuidelines({ avoidFoodDrug: event.target.value })}
        />
      </label>

      <label className="ds-field">
        <span className="ds-label">Liquid Notes</span>
        <input
          className="ds-input"
          value={value.liquidNotes ?? ""}
          disabled={disabled}
          onChange={(event) => updateGuidelines({ liquidNotes: event.target.value })}
        />
      </label>

      <div className="ds-stack">
        <CheckboxField
          checked={value.liquidInstructions}
          disabled={disabled}
          label="Has Liquid Instructions"
          onChange={(liquidInstructions) => updateGuidelines({ liquidInstructions })}
        />
        <CheckboxField
          checked={value.recommendedMorning}
          disabled={disabled}
          label="Recommended in the Morning"
          onChange={(recommendedMorning) => updateGuidelines({ recommendedMorning })}
        />
        <CheckboxField
          checked={value.recommendedEvening}
          disabled={disabled}
          label="Recommended in the Evening"
          onChange={(recommendedEvening) => updateGuidelines({ recommendedEvening })}
        />
      </div>
    </section>
  );
}

function DurationField({
  label,
  value,
  disabled,
  onChange,
}: {
  label: string;
  value: DurationValue | null;
  disabled: boolean;
  onChange: (value: DurationValue | null) => void;
}) {
  function updateDuration(field: keyof DurationValue, nextValue: string) {
    const numericValue = Number(nextValue);
    const nextDuration = {
      hours: value?.hours ?? 0,
      minutes: value?.minutes ?? 0,
      [field]: Number.isNaN(numericValue) ? 0 : Math.max(0, numericValue),
    };

    if (nextDuration.hours === 0 && nextDuration.minutes === 0) {
      onChange(null);
      return;
    }

    onChange(nextDuration);
  }

  return (
    <div className="ds-duration-pair">
      <span className="ds-label">{label}</span>
      <div className="ds-duration-pair__fields">
        <label className="ds-field">
          <span className="ds-field__hint">Hours</span>
          <input
            className="ds-input"
            type="number"
            min="0"
            value={value?.hours ?? 0}
            disabled={disabled}
            onChange={(event) => updateDuration("hours", event.target.value)}
          />
        </label>
        <label className="ds-field">
          <span className="ds-field__hint">Minutes</span>
          <input
            className="ds-input"
            type="number"
            min="0"
            max="59"
            value={value?.minutes ?? 0}
            disabled={disabled}
            onChange={(event) => updateDuration("minutes", event.target.value)}
          />
        </label>
      </div>
    </div>
  );
}

function CheckboxField({
  checked,
  disabled,
  label,
  onChange,
}: {
  checked: boolean;
  disabled: boolean;
  label: string;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className={disabled ? "ds-checkbox-option is-disabled" : "ds-checkbox-option"}>
      <input
        className="ds-checkbox-option__input"
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span className="ds-checkbox-option__indicator" aria-hidden="true" />
      <span className="ds-checkbox-option__label">{label}</span>
    </label>
  );
}
