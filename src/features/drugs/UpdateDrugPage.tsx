import { FormEvent, useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  buildDrugPatch,
  getApiErrorMessage,
  getDrug,
  updateDrug,
  type Drug,
  type DrugTypeFilter,
} from "./drugApi";

const listQueryKey = "drugs";

type LocationState = {
  drug?: Drug;
};

function listToText(values: string[]) {
  return values.join(", ");
}

function textToList(value: string) {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function UpdateDrugPage() {
  const { id = "" } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const routeState = location.state as LocationState | null;
  const [commercialName, setCommercialName] = useState(routeState?.drug?.commercialName ?? "");
  const [typeOfDrug, setTypeOfDrug] = useState(routeState?.drug?.typeOfDrug ?? "Prescription");
  const [typeOfProduct, setTypeOfProduct] = useState(routeState?.drug?.typeOfProduct ?? "");
  const [activeSubstances, setActiveSubstances] = useState(
    routeState?.drug ? listToText(routeState.drug.activeSubstances) : "",
  );
  const [drugForms, setDrugForms] = useState(
    routeState?.drug ? listToText(routeState.drug.drugForms) : "",
  );
  const [serverError, setServerError] = useState("");

  const drugQuery = useQuery({
    queryKey: [listQueryKey, "detail", id],
    queryFn: () => getDrug(id),
    enabled: Boolean(id),
    initialData: routeState?.drug,
  });

  useEffect(() => {
    if (drugQuery.data) {
      setCommercialName(drugQuery.data.commercialName);
      setTypeOfDrug(drugQuery.data.typeOfDrug);
      setTypeOfProduct(drugQuery.data.typeOfProduct);
      setActiveSubstances(listToText(drugQuery.data.activeSubstances));
      setDrugForms(listToText(drugQuery.data.drugForms));
    }
  }, [drugQuery.data]);

  const patch = useMemo(() => {
    if (!drugQuery.data) {
      return {};
    }

    return buildDrugPatch(drugQuery.data, {
      commercialName,
      typeOfDrug,
      typeOfProduct,
      activeSubstances: textToList(activeSubstances),
      drugForms: textToList(drugForms),
    });
  }, [activeSubstances, commercialName, drugForms, drugQuery.data, typeOfDrug, typeOfProduct]);

  const isDirty = Object.keys(patch).length > 0;
  const hasRequiredError =
    commercialName.trim().length === 0 ||
    typeOfDrug.trim().length === 0 ||
    typeOfProduct.trim().length === 0;

  const updateMutation = useMutation({
    mutationFn: () => updateDrug(id, patch),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: [listQueryKey] });
      navigate(
        {
          pathname: "/drugs/human",
          search: location.search,
        },
        {
          state: {
            message: "Drug updated successfully",
          },
        },
      );
    },
    onError: (error: unknown) => setServerError(getApiErrorMessage(error)),
  });

  const isDisabled = drugQuery.isLoading || updateMutation.isPending;
  const canSave = isDirty && !hasRequiredError && !updateMutation.isPending;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setServerError("");

    if (!canSave) {
      return;
    }

    updateMutation.mutate();
  }

  if (drugQuery.isLoading) {
    return (
      <section className="ds-page">
        <div className="ds-page__section">
          <div className="ds-state-box">
            <h2>Loading drug information...</h2>
          </div>
        </div>
      </section>
    );
  }

  if (drugQuery.isError || !drugQuery.data) {
    return (
      <section className="ds-page">
        <div className="ds-page__section">
          <div className="ds-state-box">
            <h2>Could not load Drug</h2>
            <p>{getApiErrorMessage(drugQuery.error)}</p>
            <Link className="ds-button ds-button--outline admin-back-link" to={`/drugs/human${location.search}`}>
              <span className="ds-button__label">Cancel</span>
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const drug = drugQuery.data;

  return (
    <section className="ds-page" aria-labelledby="update-drug-title">
      <div className="ds-page__section">
        <header className="ds-page__header">
          <div>
            <h1 id="update-drug-title">Update Drug: {drug.commercialName}</h1>
            <p>Drug ID: #{drug.id}</p>
          </div>
        </header>

        <form className="ds-form admin-edit-form" onSubmit={handleSubmit}>
          <label className="ds-field">
            <span className="ds-label is-required">
              <span className="ds-label__required" aria-hidden="true">
                *
              </span>
              Product Name
            </span>
            <input
              className={commercialName.trim().length === 0 ? "ds-input ds-input--error" : "ds-input"}
              value={commercialName}
              onChange={(event) => {
                setCommercialName(event.target.value);
                setServerError("");
              }}
              required
              aria-required="true"
              disabled={isDisabled}
            />
          </label>

          <label className="ds-field">
            <span className="ds-label is-required">
              <span className="ds-label__required" aria-hidden="true">
                *
              </span>
              Type of Drug
            </span>
            <select
              className="ds-select"
              value={typeOfDrug}
              onChange={(event) => {
                setTypeOfDrug(event.target.value as DrugTypeFilter);
                setServerError("");
              }}
              disabled={isDisabled}
            >
              <option value="Prescription">Prescription</option>
              <option value="Over the Counter">Over the Counter</option>
              <option value="Hospital">Hospital</option>
            </select>
          </label>

          <label className="ds-field">
            <span className="ds-label is-required">
              <span className="ds-label__required" aria-hidden="true">
                *
              </span>
              Type of Product
            </span>
            <input
              className={typeOfProduct.trim().length === 0 ? "ds-input ds-input--error" : "ds-input"}
              value={typeOfProduct}
              onChange={(event) => {
                setTypeOfProduct(event.target.value);
                setServerError("");
              }}
              required
              aria-required="true"
              disabled={isDisabled}
            />
          </label>

          <label className="ds-field">
            <span className="ds-label">Active Substances</span>
            <textarea
              className="ds-input ds-input--multiline"
              value={activeSubstances}
              onChange={(event) => {
                setActiveSubstances(event.target.value);
                setServerError("");
              }}
              placeholder="Separate values with commas"
              disabled={isDisabled}
            />
          </label>

          <label className="ds-field">
            <span className="ds-label">Drug Forms</span>
            <textarea
              className="ds-input ds-input--multiline"
              value={drugForms}
              onChange={(event) => {
                setDrugForms(event.target.value);
                setServerError("");
              }}
              placeholder="Separate values with commas"
              disabled={isDisabled}
            />
          </label>

          {isDirty ? <p className="ds-field__hint admin-status-text">You have unsaved changes</p> : null}
          {hasRequiredError ? <p className="ds-field__hint is-error">Required fields cannot be empty</p> : null}
          {serverError ? <p className="ds-field__hint is-error">{serverError}</p> : null}

          <div className="ds-inline-actions">
            <button className="ds-button ds-button--default" type="submit" disabled={!canSave}>
              <span className="ds-button__label">
                {updateMutation.isPending ? "Saving..." : "Save Changes"}
              </span>
            </button>
            <Link className="ds-button ds-button--outline" to={`/drugs/human${location.search}`}>
              <span className="ds-button__label">Cancel</span>
            </Link>
          </div>
        </form>
      </div>
    </section>
  );
}
