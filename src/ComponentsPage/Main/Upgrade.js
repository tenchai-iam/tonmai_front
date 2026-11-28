import React, { useState, useEffect, useContext } from "react";
import { useQueryClient } from "@tanstack/react-query";
import Select from "react-select";

import NavbarComponent from "../Sub/NavbarComponent.js";
import BarGraphBudget from "../Sub/BarGraphBudget.js";
import AojBudgetTable from "../Sub/TableAojBudget.js";

import useSessionStorage from "../Sub/UseSessionStorage.js";
import GeoMap from "../Sub/GeoMap.js";
import PlanUpgradeTable from "../Sub/TablePlanUpgrade.js";
import MapEmptyNotice from "../Sub/MapEmptyNotice.js";
import CorridorColorModeButtons from "../Sub/CorridorColorModeButtons.js";
import { useCorridorSpecialActions } from "../Sub/CorridorPopupActions.js";
import CorridorSummaryCards from "../Sub/CorridorSummaryCards.js";
import { downloadTable } from "../Sub/DownloadXLSX.js";
import {
  mapNewCorridorColumns,
  newCorridorExportHeaders,
  specialCorridorOptions,
  filterGeoJsonSpecial,
  filterSpecialCorridors,
} from "../Sub_config/GeoCorridor.js";

import {
  useScenarioOption,
  useDraftScenarioOption,
  useDraftEditableScenarioOption,
  useDistrictOption,
  useAuthorizedDistrictOption,
  useAojOption,
  useAuthorizedAojOption,
  useFeederOption,
  useCorridorOption,
  useFrequencyOption,
  useDensitySourceOption
} from "../Sub_Query/OptionQuery.js";

import { 
    useRegionBudgetGraph,
    useAojBudgetTable
 } from "../Sub_Query/BudgetQuery.js";

import {
  useCorridorSummary,
  useGeoAoj,
  useGeoCorridors,
  useGeoDevices,
  useGeoSub,
} from "../Sub_Query/GeoQuery.js";

import {
  useCorridorPlan,
  usePlanSummaryQuery,
  useRegionBudgetTable
} from "../Sub_Query/ManageQuery.js";

import { batchUpdateCorridorUpgrade, insertUpgradeCorridorList, updateUpgradeScenarioAojBudget, updateBudgetUpgradeRegionalTable } from "../../services/api_Upgrade.js";
import { batchUpdateCorridorSelf, insertSelfCorridorList } from "../../services/api_Self.js";

import "../../ComponentsStyles/Dashboard.css";
import "../../ComponentsStyles/Upgrade.css";
import "../../ComponentsStyles/Map.css";

const Upgrade = () => {
  const queryClient = useQueryClient();
  
  const [lineData, setLineData] = useState([]);

  const sessionPEACode = sessionStorage.getItem("pea_code");

  const { data: scenarioDraftOption } = useDraftScenarioOption();

  const [selectedDraftScenario, setSelectedDraftScenario] = useState("");
  const handleDraftScenarioSelect = (e) => setSelectedDraftScenario(e.target.value);

  const { data: scenarioDraftEditableOption } = useDraftEditableScenarioOption();

  const [selectedDraftEditableScenario, setSelectedDraftEditableScenario] = useState("");
  const handleDraftEditableScenarioSelect = (e) => setSelectedDraftEditableScenario(e.target.value);

  const convertDistrictCode = (districtCode) => {
    const districtMapping = {
      'A': 'N1', 'B': 'N2', 'C': 'N3',
      'D': 'NE1', 'E': 'NE2', 'F': 'NE3',
      'G': 'C1', 'H': 'C2', 'I': 'C3',
      'J': 'S1', 'K': 'S2', 'L': 'S3'
    };
    return districtMapping[districtCode] || districtCode;
  };

  const [selectedDistrict, setSelectedDistrict] = useState("");
  const [selectedDistrictE, setSelectedDistrictE] = useState("");

  const handleChangeDistrict = (event) => {
    setSelectedDistrict(event.target.value);
  };

  const handleChangeDistrictE = (event) => {
    setSelectedDistrictE(event.target.value);
  };

  const [selectedAoj, setSelectedAoj] = useState("");
  const [selectedAojE, setSelectedAojE] = useState("");

  const [selectedFrequency, setSelectedFrequency] = useState("");
  // "" | "vip" | "self" | "special" - filters the corridor layer client-side
  const [selectedSpecial, setSelectedSpecial] = useState("");

  const handleChangeFrequency = (event) => {
    setSelectedFrequency(event.target.value);
  };

  const [selectedDensitySource, setSelectedDensitySource] = useState("");

  const handleChangeDensitySource = (event) => {
    setSelectedDensitySource(event.target.value);
  };

  const [selectedFeeder, setSelectedFeeder] = useState([]);
  const [selectedFeederE, setSelectedFeederE] = useState([]);

  const handleChangeFeeder = (selectedOptions) => {
    const selectedValues = selectedOptions ? selectedOptions.map(option => option.value) : [];
    setSelectedFeeder(selectedValues);
  };

  const handleChangeFeederE = (selectedOptions) => {
    const selectedValues = selectedOptions ? selectedOptions.map(option => option.value) : [];
    setSelectedFeederE(selectedValues);
  };

  const [selectedCorridor, setSelectedCorridor] = useState("");
  const [selectedSpecialE, setSelectedSpecialE] = useState("");

  useEffect(() => {
    // Later replace this with fetch or API call
    const dummyData = [
      {
        coordinates: [
          [9.12345, 99.23456],
          [9.23456, 99.34567],
        ],
        color: "red",
      },
      {
        coordinates: [
          [9.3, 99.4],
          [9.4, 99.5],
        ],
        color: "green",
      },
    ];
    setLineData(dummyData);
  }, []);

  const { data: authorizedDistrictOption } = useAuthorizedDistrictOption(sessionPEACode, selectedDraftScenario);

  const { data: authorizedDistrictOptionE } = useAuthorizedDistrictOption(sessionPEACode, selectedDraftEditableScenario);

  const { data: authorizedAojOption, isLoadingAuthorizedAojOption } =
    useAuthorizedAojOption(sessionPEACode, selectedDraftScenario, selectedDistrict);

  const authorizedAojOptionFormatted = authorizedAojOption?.map((option) => ({
    value: option.aoj_code,
    label: option.aoj_name,
  }));

  // Office list for the corridor table, driven by the table's own scenario and
  // region pickers rather than the map's.
  const { data: authorizedAojOptionE } =
    useAuthorizedAojOption(sessionPEACode, selectedDraftEditableScenario, selectedDistrictE);

  const authorizedAojOptionFormattedE = authorizedAojOptionE?.map((option) => ({
    value: option.aoj_code,
    label: option.aoj_name,
  }));

  const { data: feederOption, isLoadingFeederOption } =
    useFeederOption(selectedDraftScenario, convertDistrictCode(selectedDistrict), selectedAoj);

  const feederOptionFormatted = feederOption?.feeder_list?.map((option) => ({
    value: option["feeder_id"],
    label: option["feeder_id"],
  }));

  const { data: frequencyOption } = useFrequencyOption(selectedDraftScenario, selectedDistrict, selectedAoj, selectedFeeder);
  const { data: densitySourceOption } = useDensitySourceOption(selectedDraftScenario, selectedDistrict, selectedAoj, selectedFeeder);

  const { data: corridorOption } = useCorridorOption(selectedDraftEditableScenario, convertDistrictCode(selectedDistrictE), selectedAojE);

  const corridorOptionFormatted = corridorOption?.map((option) => ({
    value: option["nearest_upstream_device"],
    label: option["nearest_upstream_device"],
  }));

  const { data: geoAoj } = useGeoAoj(convertDistrictCode(selectedDistrict), selectedAoj);
  // const { data: geoFeeders } = useGeoFeeders(selectedFeeder);
  // แก้ไข VIP / SELF จาก popup บนแผนที่ (click a corridor to pin its popup).
  const renderCorridorActions = useCorridorSpecialActions({
    scenarioName: selectedDraftScenario,
  });

  const { data: geoCorridors } = useGeoCorridors(
    selectedDraftScenario,
    convertDistrictCode(selectedDistrict),
    selectedFeeder,
    selectedAoj,
    selectedFrequency,
    selectedDensitySource
  );
  const geoCorridorsFiltered = filterGeoJsonSpecial(geoCorridors, selectedSpecial);
  const { data: corridorSummary, isLoading: isLoadingSummary } = useCorridorSummary(
    selectedDraftScenario,
    convertDistrictCode(selectedDistrict),
    selectedAoj,
    selectedFeeder
  );
  const { data: geoDevices } = useGeoDevices(convertDistrictCode(selectedDistrict), selectedFeeder, selectedAoj, selectedFrequency);
  const { data: geoSub } = useGeoSub(selectedFeeder, selectedAoj, selectedFrequency);

  const [currentMapView, setCurrentMapView] = useSessionStorage(
    "currentMapView",
    ""
  );

  const combineGeoJson = (geo1, geo2) => {
    if (!geo1 && !geo2) return null;

    const features1 = geo1?.features || [];
    const features2 = geo2?.features || [];

    // Nothing to draw: keep returning null, as this did before the corridor
    // endpoints' 404-on-empty became an empty FeatureCollection, so the map
    // still falls back to the Thailand overview.
    if (features1.length === 0 && features2.length === 0) return null;

    return {
      type: "FeatureCollection",
      features: [...features1, ...features2],
    };
  };

  const mapViewConfig = {
    aoj: {
      isActive: currentMapView === "aoj",
      geoJson: geoAoj,
      required: selectedAoj,
    },
    // feeder: {
    //   isActive: currentMapView === "feeder",
    //   geoJson: geoFeeders,
    //   required: selectedFeeder,
    // },
    corridor: {
      isActive: currentMapView === "corridor",
      geoJson: combineGeoJson(geoCorridorsFiltered, geoDevices),
      required: selectedFeeder.length > 0,
    },
  };

  const activeMapView = Object.values(mapViewConfig).find(
    (v) => v.isActive && v.required
  );
  const geoJsonToShow = activeMapView?.geoJson;

  // The corridor endpoint returns no features when the filters match
  // nothing; say so rather than leaving the map blank without reason.
  const hasNoCorridors =
    currentMapView === "corridor" &&
    selectedFeeder.length > 0 &&
    geoCorridorsFiltered?.features?.length === 0;

  const [colorMode, setColorMode] = useSessionStorage("colorMode", "frequency");

  // Fetch regional budget graph data from API
  const { data: regionBudgetGraph } = useRegionBudgetGraph(selectedDraftScenario, convertDistrictCode(selectedDistrict));

  const dataRegionalBudgetGraph =
    regionBudgetGraph?.map((item) => ({
      region: item.region,
      baselineAdjust: item.baseline_adjust,
      normalizeAdjust: item.normalize_adjust,
      budgetAdjust: item.budget_adjust,
      budgetUpgradeAdjust: item.budget_upgrade_adjust,
    })) || [];

  const { data: aojBudgetTable } = useAojBudgetTable(selectedDraftScenario, convertDistrictCode(selectedDistrict));

  const dataAojBudgetTable=
    aojBudgetTable?.map((item) => ({
      region: item.region,
      code: item.aoj_code,
      name: item.aoj_name,
      baselineAdjust: item.baseline_adjust,
      normalizeAdjust: item.normalize_adjust,
      budgetAdjust: item.budget_adjust,
      budgetUpgradeAdjust: item.budget_upgrade_adjust,
    })) || [];

    const { data: corridorPlan } = useCorridorPlan(
      selectedDraftEditableScenario,
      selectedAojE,
      selectedFeederE,
      selectedCorridor
    );

  // State for editable table data
    const [editableTableData, setEditableTableData] = useState([]);
    const [modifiedRows, setModifiedRows] = useState(new Map());
    const [isSaving, setIsSaving] = useState(false);
    // Rows shown in the table / exported. This page is for raising VIP
    // corridors to T2, so only VIP = Yes rows still trimmed fewer than twice a
    // year are listed, then the special-corridor filter applies. `vip` is the
    // value loaded from the server, so a row does not vanish mid-edit.
    const upgradeCandidates = editableTableData.filter(
      (row) =>
        row.vip === "Yes" &&
        row.frequency !== null &&
        row.frequency !== undefined &&
        row.frequency !== "" &&
        Number(row.frequency) < 2
    );
    const visibleTableData = filterSpecialCorridors(upgradeCandidates, selectedSpecialE);

    // Initialize editable data when corridorPlan changes (use the raw data, not the mapped version)
    useEffect(() => {
      if (corridorPlan && corridorPlan.length > 0) {
        const mappedData = corridorPlan.map((item) => ({
          year: item.year,
          scenarioName: item.scenario_name,
          district: item.aoj_region,
          code: item.aoj_code,
          name: item.aoj_name,
          feeder: item.feeder_id,
          corridor: item.nearest_upstream_device,
          vip: item.vip,
          self: item.self,
          length: item.corridor_length_km,
          device: item.raw_device_type,
          outage: item.probability_of_outage_bins,
          customer: item.customers_affected_adjusted_bins,
          frequency: item.frequency_number,
          ...mapNewCorridorColumns(item),
          upgrade: item.upgrade,
          reason: item.reason,
          selfMaintained: item.self_maintained
        }));
        setEditableTableData(mappedData);
        setModifiedRows(new Map()); // Reset modified rows when data changes
      } else {
        // Clear table if no data
        setEditableTableData([]);
        setModifiedRows(new Map());
      }
    }, [corridorPlan]);

    // Handler to update table row data
    const handleUpdateRow = (row, updatedFields) => {
      const rowId = `${row.feeder}-${row.corridor}`;

      // Update the data state
      setEditableTableData((prevData) => {
        const newData = prevData.map((item) => {
          if (item.feeder === row.feeder && item.corridor === row.corridor) {
            const updatedItem = {
              ...item,
              ...updatedFields,
            };
            console.log("Updating row:", item.feeder, item.corridor, "with:", updatedFields, "result:", updatedItem);
            return updatedItem;
          }
          return item;
        });
        console.log("New data array:", newData);
        return newData;
      });

      // Track which rows have been modified using Map
      setModifiedRows((prev) => {
        const newMap = new Map(prev);
        newMap.set(rowId, { ...row, ...updatedFields });
        return newMap;
      });

      console.log("Updated row", rowId, "with:", updatedFields);

      // Return a promise to allow waiting for completion
      return Promise.resolve();
    };

    // Handler to batch save all modified rows
    const handleBatchSave = async () => {
      if (modifiedRows.size === 0) {
        alert("ไม่มีการเปลี่ยนแปลงข้อมูล");
        return;
      }

      // Confirm before saving
      const confirmSave = window.confirm(
        `คุณต้องการบันทึกการเปลี่ยนแปลง ${modifiedRows.size} รายการหรือไม่?`
      );

      if (!confirmSave) {
        return;
      }

      setIsSaving(true);

      try {
        // Prepare batch update payload from modified rows
        const updates = Array.from(modifiedRows.values()).map((row) => {
          // Convert boolean upgrade to number if needed
          let upgradeValue = row.upgrade;
          if (typeof row.upgrade === 'boolean') {
            upgradeValue = row.upgrade ? 1 : 0;
          }

          return {
            scenario_name: row.scenarioName,
            feeder_id: row.feeder,
            nearest_upstream_device: row.corridor,
            upgrade: upgradeValue,
            reason: row.reason || ""
          };
        });

        const payload = { updates };

        console.log("Sending batch update:", payload);
        const response = await batchUpdateCorridorUpgrade(payload);

        console.log("Batch Update Response:", response);

        // Prepare insert upgrade corridor list payload
        const employeeId = sessionStorage.getItem("user") || "700001";

        const inserts = Array.from(modifiedRows.values()).map((row) => ({
          nearest_upstream_device: row.corridor,
          feeder_id_traced: row.feeder,
          region: row.district,
          aoj_code: row.code,
          aoj_name: row.name,
          frequency_number: row.frequency,
          upgrade: row.upgrade,
          reason: row.reason || "",
          employee_id: employeeId
        }));

        const insertPayload = { inserts };

        console.log("Sending insert upgrade corridor list:", insertPayload);
        const insertResponse = await insertUpgradeCorridorList(insertPayload);

        console.log("Insert Upgrade Corridor List Response:", insertResponse);

        // SELF (ดำเนินการตัดเอง): update per-row flag (zeroes budget_upgrade_adjust
        // immediately) and sync the durable F8_self_corridor_list for the pipeline
        const selfUpdates = Array.from(modifiedRows.values()).map((row) => ({
          scenario_name: row.scenarioName,
          feeder_id: row.feeder,
          nearest_upstream_device: row.corridor,
          self_maintained: row.selfMaintained === true
        }));

        console.log("Sending batch self update:", { updates: selfUpdates });
        const selfResponse = await batchUpdateCorridorSelf({ updates: selfUpdates });
        console.log("Batch Self Update Response:", selfResponse);

        const selfInserts = Array.from(modifiedRows.values()).map((row) => ({
          nearest_upstream_device: row.corridor,
          feeder_id_traced: row.feeder,
          region: row.district,
          aoj_code: row.code,
          aoj_name: row.name,
          self: row.selfMaintained === true,
          employee_id: employeeId
        }));

        console.log("Sending insert self corridor list:", { inserts: selfInserts });
        const selfInsertResponse = await insertSelfCorridorList({ inserts: selfInserts });
        console.log("Insert Self Corridor List Response:", selfInsertResponse);

        // Update budget for the scenario
        const scenarioName = selectedDraftEditableScenario || selectedDraftScenario;
        if (scenarioName) {
          console.log("Updating AOJ budget for scenario:", scenarioName);
          const budgetUpdateResponse = await updateUpgradeScenarioAojBudget({
            scenario_name: scenarioName
          });
          console.log("AOJ Budget Update Response:", budgetUpdateResponse);

          console.log("Updating regional budget for scenario:", scenarioName);
          const regionalBudgetUpdateResponse = await updateBudgetUpgradeRegionalTable({
            scenario_name: scenarioName
          });
          console.log("Regional Budget Update Response:", regionalBudgetUpdateResponse);
        }

        alert(`บันทึกข้อมูลสำเร็จ ${modifiedRows.size} รายการ`);

        // Refresh the corridor plan data
        queryClient.invalidateQueries(["corridorPlan", selectedDraftEditableScenario, selectedAoj]);

        // Refresh budget data (graph and table)
        queryClient.invalidateQueries(["regionBudgetGraph"]);
        queryClient.invalidateQueries(["aojBudgetTable"]);

        // Clear modified rows tracking
        setModifiedRows(new Map());

      } catch (err) {
        console.error("Batch save failed:", err);
        alert("เกิดข้อผิดพลาดระหว่างบันทึกข้อมูล");
      } finally {
        setIsSaving(false);
      }
    };
  
    const handleDownloadAojBudget = () => {
      const headers = [
        { label: "เขต", key: "region" },
        { label: "รหัส กฟฟ.", key: "code" },
        { label: "กฟฟ.", key: "name" },
        { label: "ค่าใช้จ่ายจริง Y-1 (บาท)", key: "baselineAdjust" },
        { label: "งบประมาณ Normalize (บาท)", key: "normalizeAdjust" },
        { label: "งบประมาณแผน (บาท)", key: "budgetAdjust" },
        { label: "งบประมาณปรับปรุง (บาท)", key: "budgetUpgradeAdjust" }
      ];

      const fileName = selectedDraftScenario
        ? `AOJ_Budget_${selectedDraftScenario}`
        : "AOJ_Budget";

      const title = selectedDraftScenario && selectedDistrict
        ? `สรุปงบประมาณ กฟฟ. แผน ${selectedDraftScenario} เขต ${selectedDistrict}`
        : selectedDraftScenario
        ? `สรุปงบประมาณ กฟฟ. แผน ${selectedDraftScenario}`
        : "สรุปงบประมาณ กฟฟ.";

      downloadTable({
        data: dataAojBudgetTable,
        headers: headers,
        fileName: fileName,
        title: title,
        extraInfoRows: []
      });
    };

    const handleDataCorridorPlan = () => {
      const headers = [
        { label: "ปีงบประมาณ", key: "year" },
        { label: "ชื่อแผน", key: "scenarioName" },
        { label: "เขต", key: "district" },
        { label: "รหัส", key: "code" },
        { label: "กฟฟ.", key: "name" },
        { label: "feeder", key: "feeder" },
        { label: "รหัส Corridor", key: "corridor" },
        { label: "ระยะทาง (km)", key: "length" },
        { label: "อุปกรณ์", key: "device" },
        { label: "ความเสี่ยงไฟดับจากต้นไม้", key: "outage" },
        { label: "จำนวนลูกค้าที่ได้รับผลกระทบ", key: "customer" },
        { label: "จำนวนครั้งในการตัด (รายครั้ง)", key: "frequency" },
        ...newCorridorExportHeaders,
        { label: "ขอเพิ่มจำนวนการตัด", key: "upgrade" },
        { label: "เหตุผล", key: "reason" },
      ];

      const fileName = selectedDraftEditableScenario
        ? `Corridor_Plan_${selectedDraftEditableScenario}`
        : "Corridor_Plan";

      const title = selectedDraftEditableScenario && selectedAojE
        ? `สรุปข้อมูลแผนการตัดต้นไม้ ${selectedDraftEditableScenario} สำหรับ ${selectedAojE}`
        : selectedDraftEditableScenario
        ? `สรุปข้อมูลแผนการตัดต้นไม้ ${selectedDraftEditableScenario}`
        : "สรุปข้อมูลแผนการตัดต้นไม้";

      downloadTable({
        data: visibleTableData,
        headers: headers,
        fileName: fileName,
        title: title,
        extraInfoRows: [],
      });
    };

  return (
    <div>
      <NavbarComponent />
      <div className="header-container">ตรวจทานแผนการตัดต้นไม้</div>
      <div className="main-container">
        <div className="dropdown-dropdown-container">
          <div className="dropdowngroup-container">
            <div className="filter-field">
            <label className="filter-label">แผนสำหรับแผนที่ (ทุกแผน)</label>
            <select
              value={selectedDraftScenario}
              onChange={handleDraftScenarioSelect}
              className="border rounded-lg px-4 py-2"
            >
              <option value="">เลือก Scenario แผนตัดต้นไม้/Reset</option>
              {scenarioDraftOption?.map((option) => (
                <option key={option.scenario_name} value={option.scenario_name}>
                  {option.scenario_name}
                </option>
              ))}
            </select>
            </div>
            <select
              value={selectedDistrict}
              onChange={handleChangeDistrict}
              className="border rounded-lg px-4 py-2"
            >
              <option value="" disabled>เลือกการไฟฟ้าเขต</option>
              {authorizedDistrictOption?.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <Select
              options={authorizedAojOptionFormatted}
              value={
                authorizedAojOptionFormatted?.find(
                  (opt) => opt.value === selectedAoj
                ) || null
              }
              onChange={(selectedOption) =>
                setSelectedAoj(selectedOption?.value || "")
              }
              isClearable
              placeholder="ค้นหา/เลือกการไฟฟ้าสาขา"
              noOptionsMessage={() => "ไม่พบข้อมูล"}
              className="react-select-container"
              classNamePrefix="react-select"
            />
            <Select
              options={feederOptionFormatted}
              value={feederOptionFormatted?.filter(
                (opt) => selectedFeeder.includes(opt.value)
              )}
              onChange={handleChangeFeeder}
              isMulti
              isClearable
              placeholder="ค้นหา/เลือก Feeder (หลายตัวได้)"
              noOptionsMessage={() => "ไม่พบข้อมูล"}
              className="react-select-container"
              classNamePrefix="react-select"
            />
            <select
              value={selectedFrequency}
              onChange={handleChangeFrequency}
              className="border rounded-lg px-4 py-2"
            >
              <option value="">เลือกความถี่ในการตัด</option>
              {frequencyOption?.map((option) => (
                <option key={option.frequency_number} value={option.frequency_number}>
                  {option.frequency_number}
                </option>
              ))}
            </select>
            <select
              value={selectedDensitySource}
              onChange={handleChangeDensitySource}
              className="border rounded-lg px-4 py-2"
            >
              <option value="">เลือกแหล่งข้อมูลความหนาแน่น</option>
              {densitySourceOption?.map((option) => (
                <option key={option.calibration_status} value={option.calibration_status}>
                  {option.calibration_status}
                </option>
              ))}
            </select>
            <select
              value={selectedSpecial}
              onChange={(event) => setSelectedSpecial(event.target.value)}
              className="border rounded-lg px-4 py-2"
            >
              <option value="">เลือก Corridor พิเศษ (VIP/SELF)</option>
              {specialCorridorOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="map-button-container">
          <div className="mapview-toggle-container">
            <button
              className={`mapview-btn ${
                currentMapView === "aoj" ? "active" : ""
              }`}
              onClick={() => setCurrentMapView("aoj")}
            >
              แผนที่แบบ AOJ
            </button>
            <button
              className={`mapview-btn ${
                currentMapView === "corridor" ? "active" : ""
              }`}
              onClick={() => setCurrentMapView("corridor")}
            >
              แผนที่แบบ Corridor
            </button>
          </div>
          {/* NEW: Color mode toggle */}
          {currentMapView === "corridor" && (
            <div className="mapview-toggle-container">
              <button
                className={`mapview-btn ${
                  colorMode === "frequency" ? "active" : ""
                }`}
                onClick={() => setColorMode("frequency")}
              >
                แสดงสีตามความถี่ (Frequency)
              </button>
              <button
                className={`mapview-btn ${
                  colorMode === "risk" ? "active" : ""
                }`}
                onClick={() => setColorMode("risk")}
              >
                แสดงสีตามความเสี่ยง (Risk)
              </button>
              <CorridorColorModeButtons
                colorMode={colorMode}
                setColorMode={setColorMode}
              />
            </div>
          )}
        </div>
          <CorridorSummaryCards
            summary={corridorSummary}
            hasRegion={Boolean(convertDistrictCode(selectedDistrict))}
            isLoading={isLoadingSummary}
          />
          <div className="map-general-container">
            {" "}
            <MapEmptyNotice show={hasNoCorridors} />
            <GeoMap
              pinOnClick={true}
              renderCorridorActions={renderCorridorActions}
              geoJsonPoints={geoDevices}
              geoSubPoints={geoSub}
              geoJsonData={geoJsonToShow}
              colorMode={colorMode}
              overlapRegion={convertDistrictCode(selectedDistrict)}
              showLegend={currentMapView === "corridor"}
            />
          </div>

        <div className="summary-container">
          <div className="dropdown-download-container">

          </div>
          <div className="graph-table-platform">
            <div className="district-budget-graph">
                งบประมาณเขต (บาท)
                <div className="bar-chart-legend">
                  <span style={{ color: "#8B4513" }}>⬤ ค่าใข้จ่ายจริง Y-1</span>
                  <span style={{ color: "#C69530" }}>⬤ งบประมาณ Normalized </span>
                  <span style={{ color: "#4F1C51" }}>⬤ งบประมาณ</span>
                  <span style={{ color: "#A1D6B2" }}>⬤ งบประมาณปรับปรุง</span>
                </div>
              <BarGraphBudget
                data={dataRegionalBudgetGraph}
                xAxisKey="region"
                height={400}
                layout="horizontal"
                showPercentage={false}
                hideLabels={false}
                yAxisWidth={60}
                valueLabelPosition="top"
                rightMargin={50}
                maxBarSize={40}
                barKeys={[
                  {
                    dataKey: "baselineAdjust",
                    fill: "#8B4513",
                    tooltipLabel: "งบประมาณ Baseline"
                  },
                  {
                    dataKey: "normalizeAdjust",
                    fill: "#C69530",
                    tooltipLabel: "งบประมาณ Normalized"
                  },
                  {
                    dataKey: "budgetAdjust",
                    fill: "#4F1C51",
                    tooltipLabel: "งบประมาณ"
                  },
                  {
                    dataKey: "budgetUpgradeAdjust",
                    fill: "#A1D6B2",
                    tooltipLabel: "งบประมาณปรับปรุง"
                  }
                ]}
              />
            </div>
                <div className="aoj-budget-table">
                  <div className="download-end-button">
                    <button
                      onClick={handleDownloadAojBudget}
                      className={`download-button-style${dataAojBudgetTable.length > 0 ? " selected" : ""}`}
                    >
                      Download
                    </button>
                  </div>
                  <AojBudgetTable data={dataAojBudgetTable} />
                  <div className="remark">
                    <p>
                      หมายเหตุ: งบประมาณ Normalize คือการปรับฐานจากค่าใช้จ่ายจริงจากปัจจัยต่างๆเช่น เงินเฟ้อ ระยะทางที่เพิ่มจากเดิม
                    </p>
                  </div>
                </div>
                </div>
        </div>
        <div className="summary-container">
          <div className="dropdown-dropdown-container">
            <div className="dropdowngroup-container">
                  <div className="filter-field">
                  <label className="filter-label">แผนสำหรับตารางแก้ไข (เฉพาะแผนที่เปิดให้แก้ไข)</label>
                  <select
                    value={selectedDraftEditableScenario}
                    onChange={handleDraftEditableScenarioSelect}
                    className="border rounded-lg px-4 py-2"
                  >
                    <option value="">เลือก Scenario แผนตัดต้นไม้/Reset</option>
                    {scenarioDraftEditableOption?.map((option) => (
                      <option key={option.scenario_name} value={option.scenario_name}>
                        {option.scenario_name}
                      </option>
                    ))}
                  </select>
                  </div>
                  <select
                    value={selectedDistrictE}
                    onChange={handleChangeDistrictE}
                    className="border rounded-lg px-4 py-2"
                  >
                    <option value="" disabled>เลือกการไฟฟ้าเขต</option>
                    {authorizedDistrictOptionE?.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                  <Select
                    options={authorizedAojOptionFormattedE}
                    value={
                      authorizedAojOptionFormattedE?.find(
                        (opt) => opt.value === selectedAojE
                      ) || null
                    }
                    onChange={(selectedOption) =>
                      setSelectedAojE(selectedOption?.value || "")
                    }
                    isClearable
                    placeholder="ค้นหา/เลือกการไฟฟ้าสาขา"
                    noOptionsMessage={() => "ไม่พบข้อมูล"}
                    className="react-select-container"
                    classNamePrefix="react-select"
                  />
                  {/* <Select
                    options={feederOptionFormatted}
                    value={feederOptionFormatted?.filter(
                      (opt) => selectedFeederE.includes(opt.value)
                    )}
                    onChange={handleChangeFeederE}
                    isMulti
                    isClearable
                    placeholder="ค้นหา/เลือก Feeder (หลายตัวได้)"
                    noOptionsMessage={() => "ไม่พบข้อมูล"}
                    className="react-select-container"
                    classNamePrefix="react-select"
                  /> */}
                  <Select
                    options={corridorOptionFormatted}
                    value={corridorOptionFormatted?.find(
                      (opt) => opt.value === selectedCorridor
                    )}
                    onChange={(selectedOption) =>
                      setSelectedCorridor(selectedOption?.value || "")
                    }
                    isClearable
                    placeholder="ค้นหา/เลือก Corridor"
                    noOptionsMessage={() => "ไม่พบข้อมูล"}
                    className="react-select-container"
                    classNamePrefix="react-select"
                  />
              <select
                value={selectedSpecialE}
                onChange={(event) => setSelectedSpecialE(event.target.value)}
                className="border rounded-lg px-4 py-2"
              >
                <option value="">เลือก Corridor พิเศษ (VIP/SELF)</option>
                {specialCorridorOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="download-end-group-button">
                  <button
                    onClick={handleBatchSave}
                    disabled={isSaving || modifiedRows.size === 0}
                    className={`download-button-style${modifiedRows.size > 0 ? " selected" : ""}`}
                  >
                    {isSaving ? "กำลังบันทึก..." : `บันทึกการเปลี่ยนแปลง${modifiedRows.size > 0 ? ` (${modifiedRows.size})` : ""}`}
                  </button>
                  <button
                    onClick={handleDataCorridorPlan}
                    className={`download-button-style${visibleTableData.length > 0 ? " selected" : ""}`}
                  >
                    Download
                  </button>
            </div>
          </div>
            <div className="remark">
              <p>ไม่สามารถปรับปรุงการตัดมากกว่า 2 ครั้งได้ในระบบ TonmAI โดยจะต้องไปทำการเปลี่ยนเป็นรายปีและเลือกเป็น 3 ครั้งในระบบ MJM </p>
            </div>
            <PlanUpgradeTable
              data={visibleTableData}
              onUpdate={handleUpdateRow}
              upgradeLabel="ขอเพิ่มจำนวนการตัด"
              showSelf={false}
            />
        </div>
      </div>
    </div>
  );
};

export default Upgrade;