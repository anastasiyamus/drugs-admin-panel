import { Navigate, Route, Routes } from "react-router-dom";
import { UpdatePharmaceuticalFormPage } from "./features/pharmaceuticalForms/UpdatePharmaceuticalFormPage";
import { UpdateActiveSubstancePage } from "./features/activeSubstances/UpdateActiveSubstancePage";
import { DrugDetailsPage } from "./features/drugs/DrugDetailsPage";
import { DrugsPage } from "./features/drugs/DrugsPage";
import { UpdateDrugFormPage } from "./features/drugs/UpdateDrugFormPage";
import { UpdateDrugPage } from "./features/drugs/UpdateDrugPage";
import { CreateFoodPage } from "./features/foods/CreateFoodPage";
import { FoodPage } from "./features/foods/FoodPage";
import { UpdateFoodPage } from "./features/foods/UpdateFoodPage";
import { ReferenceDataPage } from "./features/referenceData/ReferenceDataPage";
import { UpdateRouteOfAdministrationPage } from "./features/routesOfAdministration/UpdateRouteOfAdministrationPage";
import { TempDrugImportHistoryPage } from "./features/tempDrugImports/TempDrugImportHistoryPage";
import { TempDrugImportMappingPage } from "./features/tempDrugImports/TempDrugImportMappingPage";
import { TempDrugImportStartPage } from "./features/tempDrugImports/TempDrugImportStartPage";
import { TempDrugPage } from "./features/tempDrugs/TempDrugPage";
import { VetDrugDetailsPage } from "./features/vetDrugs/VetDrugDetailsPage";
import { UpdateVetDrugPage } from "./features/vetDrugs/UpdateVetDrugPage";
import { MainLayout } from "./MainLayout";
import { adminMenuItems } from "./routes";

export default function App() {
  return (
    <Routes>
      <Route element={<MainLayout menuItems={adminMenuItems} />}>
        <Route index element={<Navigate to={adminMenuItems[0].path} replace />} />
        <Route path="/pharmaceutical-form" element={<Navigate to="/reference-data/pharmaceutical-forms" replace />} />
        <Route path="/pharmaceutical-form/:id/update" element={<UpdatePharmaceuticalFormPage />} />
        <Route path="/route-of-administration" element={<Navigate to="/reference-data/routes" replace />} />
        <Route path="/route-of-administration/:id/update" element={<UpdateRouteOfAdministrationPage />} />
        <Route path="/active-substance" element={<Navigate to="/reference-data/active-substances" replace />} />
        <Route path="/active-substance/:id/update" element={<UpdateActiveSubstancePage />} />
        <Route path="/drug" element={<Navigate to="/drugs/human" replace />} />
        <Route path="/drugs" element={<Navigate to="/drugs/human" replace />} />
        <Route path="/drugs/human" element={<DrugsPage activeTab="human" />} />
        <Route path="/drugs/veterinary" element={<DrugsPage activeTab="veterinary" />} />
        <Route path="/drugs/:id" element={<DrugDetailsPage />} />
        <Route path="/drug/:id/update" element={<UpdateDrugPage />} />
        <Route path="/drug/:id/forms/:formIndex/update" element={<UpdateDrugFormPage />} />
        <Route path="/food" element={<FoodPage />} />
        <Route path="/food/new" element={<CreateFoodPage />} />
        <Route path="/food/:id/update" element={<UpdateFoodPage />} />
        <Route path="/vet-drug" element={<Navigate to="/drugs/veterinary" replace />} />
        <Route path="/vet-drugs/:id" element={<VetDrugDetailsPage />} />
        <Route path="/vet-drug/:productIdentifier/update" element={<UpdateVetDrugPage />} />
        <Route path="/reference-data" element={<Navigate to="/reference-data/active-substances" replace />} />
        <Route
          path="/reference-data/active-substances"
          element={<ReferenceDataPage activeTab="active-substances" />}
        />
        <Route
          path="/reference-data/routes"
          element={<ReferenceDataPage activeTab="routes" />}
        />
        <Route
          path="/reference-data/pharmaceutical-forms"
          element={<ReferenceDataPage activeTab="pharmaceutical-forms" />}
        />
        <Route path="/temp-drug" element={<TempDrugPage />} />
        <Route path="/temp-drug-import" element={<TempDrugImportHistoryPage />} />
        <Route path="/temp-drug-import/new" element={<TempDrugImportStartPage />} />
        <Route path="/temp-drug-import/mapping" element={<TempDrugImportMappingPage />} />
      </Route>
    </Routes>
  );
}
