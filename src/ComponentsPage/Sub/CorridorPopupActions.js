import React, { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { isVipCorridor, isSelfCorridor } from "../Sub_config/GeoCorridor.js";
import {
  updateUpgradeScenarioAojBudget,
  updateBudgetUpgradeRegionalTable,
} from "../../services/api_Upgrade.js";
import { setCorridorSpecial } from "../../services/api_CorridorSpecial.js";
import {
  useDraftEditableScenarioOption,
  useDiscoveryEditableScenarioOption,
} from "../Sub_Query/OptionQuery.js";

// แก้ไข VIP / SELF จาก popup บนแผนที่
//
// Every corridor map pins a corridor's popup on click (GeoMap pinOnClick) and
// draws these buttons inside it, to put the corridor on, or take it off, the
// VIP and SELF lists. They follow the editable table's rules: VIP needs a
// reason, and VIP and SELF are mutually exclusive.

// Buttons inside a pinned corridor popup. Marking VIP needs a reason, so the
// reason box lives here.
const CorridorPopupActions = ({
  isVip,
  isSelf,
  isSaving,
  onSetVip,
  onRemoveVip,
  onSetSelf,
  onRemoveSelf,
}) => {
  const [reason, setReason] = useState("");
  const trimmedReason = reason.trim();

  return (
    <div className="corridor-popup-buttons">
      {isVip ? (
        <button type="button" disabled={isSaving} onClick={onRemoveVip}>
          ยกเลิก VIP
        </button>
      ) : (
        <>
          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="เหตุผล VIP"
            disabled={isSaving}
          />
          <button
            type="button"
            className="corridor-popup-add"
            disabled={isSaving || !trimmedReason}
            title={trimmedReason ? "" : "กรุณาระบุเหตุผลก่อนตั้งเป็น VIP"}
            onClick={() => onSetVip(trimmedReason)}
          >
            ตั้งเป็น VIP
          </button>
        </>
      )}
      {isSelf ? (
        <button type="button" disabled={isSaving} onClick={onRemoveSelf}>
          ยกเลิกการตัดเอง (SELF)
        </button>
      ) : (
        <button
          type="button"
          className="corridor-popup-add"
          disabled={isSaving}
          onClick={onSetSelf}
        >
          ตั้งเป็นตัดเอง (SELF)
        </button>
      )}
      {isSaving && <span>กำลังบันทึก...</span>}
    </div>
  );
};

// A corridor reads as VIP or SELF from the properties the popup already shows:
// the pipeline snapshot (vip / self) or the live edit made on this scenario
// since (upgrade / self_maintained) - the same test the map colours use.
const defaultStatus = (properties) => ({
  vip: isVipCorridor(properties),
  self: isSelfCorridor(properties),
});

// Returns the renderCorridorActions(properties, closePopup) a map page hands to
// GeoMap / GeoMapDiscovery.
//   scenarioName - the scenario the map is drawing; used when a feature does
//                  not carry its own scenario_name.
//   getStatus    - optional (properties) => ({ vip, self }) for a page that
//                  decides VIP / SELF differently (จัดการ Corridor reads the lists).
//   editableLevel - which "open for editing" switch (จัดการแผน) gates the
//                  buttons. A plan is opened and closed separately at two
//                  levels: "discovery" (F8_discovery_scenario.editable, the
//                  สำรวจ VIP page) and "draft" (F8_draft_scenario.editable, the
//                  upgrade page and the other draft-plan maps). On a plan
//                  closed at that level the popup shows a note instead.
//                  null skips the check: จัดการ Corridor manages the lists
//                  themselves.
export const useCorridorSpecialActions = ({
  scenarioName,
  getStatus = defaultStatus,
  editableLevel = "draft",
}) => {
  const queryClient = useQueryClient();
  const { data: draftEditable } = useDraftEditableScenarioOption();
  const { data: discoveryEditable } = useDiscoveryEditableScenarioOption();
  const editableList =
    editableLevel === "discovery" ? discoveryEditable : draftEditable;
  const isEditableScenario = (name) =>
    editableLevel === null ||
    (Array.isArray(editableList) &&
      editableList.some((item) => item.scenario_name === name));
  const [isSaving, setIsSaving] = useState(false);
  const employeeId = sessionStorage.getItem("user") || "700001";

  const scenarioOf = (properties) => properties.scenario_name || scenarioName;

  // A change moves budget_upgrade_adjust, so the AOJ and regional budget
  // tables are recomputed the same way the table's batch save does before
  // anything on the page is refetched.
  const refreshAfterChange = async (properties) => {
    const scenario = scenarioOf(properties);
    if (scenario) {
      await updateUpgradeScenarioAojBudget({ scenario_name: scenario });
      await updateBudgetUpgradeRegionalTable({ scenario_name: scenario });
    }
    [
      "geoCorridors",
      "geoCorridorsDiscovery",
      "corridorSummary",
      "corridorPlan",
      "upgradeCorridorList",
      "selfCorridorList",
      "regionBudgetGraph",
      "aojBudgetTable",
    ].forEach((key) => queryClient.invalidateQueries([key]));
  };

  // One call, one transaction on the server: the scenario row, its budget and
  // the VIP / SELF lists the pipeline reads. Only the flags named in `flags`
  // change, and setting one to true clears the other.
  const write = (properties, flags) =>
    setCorridorSpecial({
      scenario_name: scenarioOf(properties),
      feeder_id: properties.feeder_id,
      nearest_upstream_device: properties.nearest_upstream_device,
      employee_id: employeeId,
      ...flags,
    });

  // Runs one popup action: confirm, write, recompute budgets, close the popup.
  const run = async ({ properties, confirmText, doneText, errorText, flags, closePopup }) => {
    if (!window.confirm(confirmText)) return;

    setIsSaving(true);
    try {
      await write(properties, flags);
      await refreshAfterChange(properties);
      closePopup();
      alert(doneText);
    } catch (error) {
      console.error(errorText, error);
      alert(errorText);
    } finally {
      setIsSaving(false);
    }
  };

  const renderCorridorActions = (properties, closePopup) => {
    const device = properties.nearest_upstream_device;
    const { vip, self } = getStatus(properties);

    if (!isEditableScenario(scenarioOf(properties))) {
      return <span>แผนนี้ปิดการแก้ไข จึงแก้ไข VIP / SELF จากแผนที่ไม่ได้</span>;
    }

    return (
      <CorridorPopupActions
        // A fresh reason box for each corridor.
        key={`${properties.feeder_id}-${device}`}
        isVip={vip}
        isSelf={self}
        isSaving={isSaving}
        onSetVip={(reason) =>
          run({
            properties,
            closePopup,
            confirmText: self
              ? `ตั้ง corridor ${device} เป็น VIP และยกเลิกการตัดเอง (SELF) ?`
              : `ตั้ง corridor ${device} เป็น VIP ?`,
            doneText: `ตั้ง ${device} เป็น VIP เรียบร้อย`,
            errorText: "เกิดข้อผิดพลาดระหว่างตั้งเป็น VIP",
            flags: { vip: true, reason },
          })
        }
        onRemoveVip={() =>
          run({
            properties,
            closePopup,
            confirmText: `ยกเลิก VIP ของ corridor ${device} ?`,
            doneText: `ยกเลิก VIP ของ ${device} เรียบร้อย`,
            errorText: "เกิดข้อผิดพลาดระหว่างยกเลิก VIP",
            flags: { vip: false },
          })
        }
        onSetSelf={() =>
          run({
            properties,
            closePopup,
            confirmText: vip
              ? `ตั้ง corridor ${device} เป็นตัดเอง (SELF) และยกเลิก VIP ?`
              : `ตั้ง corridor ${device} เป็นตัดเอง (SELF) ?`,
            doneText: `ตั้ง ${device} เป็นตัดเอง (SELF) เรียบร้อย`,
            errorText: "เกิดข้อผิดพลาดระหว่างตั้งเป็น SELF",
            flags: { self: true },
          })
        }
        onRemoveSelf={() =>
          run({
            properties,
            closePopup,
            confirmText: `ยกเลิกการตัดเอง (SELF) ของ corridor ${device} ?`,
            doneText: `ยกเลิกการตัดเอง (SELF) ของ ${device} เรียบร้อย`,
            errorText: "เกิดข้อผิดพลาดระหว่างยกเลิก SELF",
            flags: { self: false },
          })
        }
      />
    );
  };

  return renderCorridorActions;
};

export default CorridorPopupActions;
