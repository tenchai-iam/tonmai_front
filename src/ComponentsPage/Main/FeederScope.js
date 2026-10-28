import React, { useMemo, useState } from "react";
import Select from "react-select";

import NavbarComponent from "../Sub/NavbarComponent.js";
import {
  useFeederScope,
  useSetFeederScopeSelection,
  useRefreshFeederScope,
} from "../Sub_Query/FeederScopeQuery.js";

import "../../ComponentsStyles/Dashboard.css";
import "../../ComponentsStyles/table.css";
import "../../ComponentsStyles/FeederScope.css";

// จัดการ Feeder สำหรับโมเดล
//
// Which feeders the risk pipeline (back_risk) runs on. Backed by
// risk_modeling.model_feeder_scope through the back_risk API
// (GET /feeders, PUT /feeders/selection, POST /feeders/refresh).
//
// Filter by region and substation, tick single feeders, or "select all" for the
// current filter. Selecting a whole region also marks the region so feeders that
// appear in later corridor rebuilds are included automatically; deselecting
// anything inside the region clears that mark.
const formatKm = (value) =>
  new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

const formatInt = (value) => new Intl.NumberFormat("en-US").format(Number(value) || 0);

const FeederScope = () => {
  const updatedBy = sessionStorage.getItem("user") || "front_end";

  const [selectedRegion, setSelectedRegion] = useState("");
  const [selectedSubstation, setSelectedSubstation] = useState("");
  const [selectedOnly, setSelectedOnly] = useState("");
  const [search, setSearch] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [statusIsError, setStatusIsError] = useState(false);

  const { data, isLoading, isError, error, isFetching } = useFeederScope(
    selectedRegion,
    selectedSubstation,
    selectedOnly === "" ? undefined : selectedOnly === "true"
  );
  const setSelection = useSetFeederScopeSelection();
  const refreshScope = useRefreshFeederScope();

  const regions = data?.filters?.regions ?? [];
  const substations = data?.filters?.substations ?? [];
  const totals = data?.totals;
  const feeders = data?.feeders ?? [];

  const regionRow = regions.find((r) => r.region === selectedRegion);
  const substationRow = substations.find((s) => s.substation === selectedSubstation);

  const substationOptions = useMemo(
    () =>
      substations.map((s) => ({
        value: s.substation,
        label: `${s.substation} (${s.selected}/${s.feeders})`,
      })),
    [substations]
  );

  const visibleFeeders = useMemo(() => {
    const term = search.trim().toUpperCase();
    if (!term) return feeders;
    return feeders.filter((f) => f.feeder_id.toUpperCase().includes(term));
  }, [feeders, search]);

  const scopeLabel = selectedSubstation
    ? `สถานี ${selectedSubstation}`
    : selectedRegion
    ? `เขต ${selectedRegion}`
    : "ทุกเขต";

  const busy = setSelection.isPending || refreshScope.isPending;

  const applySelection = async (payload, successText) => {
    setStatusMessage("");
    setStatusIsError(false);
    try {
      const result = await setSelection.mutateAsync({ ...payload, updated_by: updatedBy });
      setStatusMessage(`${successText} (เปลี่ยน ${formatInt(result.changed)} feeder)`);
    } catch (err) {
      setStatusIsError(true);
      setStatusMessage(err?.response?.data?.error || err.message || "บันทึกไม่สำเร็จ");
    }
  };

  const handleToggleFeeder = (feeder) =>
    applySelection(
      { selected: !feeder.selected, feeder_ids: [feeder.feeder_id] },
      `${feeder.selected ? "นำออก" : "เลือก"} ${feeder.feeder_id}`
    );

  const handleSelectAll = (selected) => {
    const payload = { selected };
    if (selectedSubstation) payload.substation = selectedSubstation;
    if (selectedRegion) payload.region = selectedRegion;
    const verb = selected ? "เลือก" : "นำออก";
    if (
      !selectedRegion &&
      !window.confirm(`${verb} feeder ทั้งหมดทุกเขต (${formatInt(totals?.feeders)} feeder) ใช่หรือไม่?`)
    ) {
      return;
    }
    applySelection(payload, `${verb} feeder ทั้งหมดใน ${scopeLabel}`);
  };

  const handleSelectVisible = (selected) =>
    applySelection(
      { selected, feeder_ids: visibleFeeders.map((f) => f.feeder_id) },
      `${selected ? "เลือก" : "นำออก"} feeder ที่แสดงอยู่ ${formatInt(visibleFeeders.length)} รายการ`
    );

  const handleRefresh = async () => {
    setStatusMessage("");
    setStatusIsError(false);
    try {
      const result = await refreshScope.mutateAsync();
      const info = result?.refresh || {};
      setStatusMessage(
        `อัปเดตรายการ feeder จาก corridor model แล้ว: feeder ใหม่ ${formatInt(info.inserted)} รายการ, ` +
          `รวม ${formatInt(info.source_feeders)} feeder`
      );
    } catch (err) {
      setStatusIsError(true);
      setStatusMessage(err?.response?.data?.error || err.message || "อัปเดตไม่สำเร็จ");
    }
  };

  const allVisibleSelected = visibleFeeders.length > 0 && visibleFeeders.every((f) => f.selected);

  return (
    <div>
      <NavbarComponent />
      <div className="header-container">จัดการ Feeder สำหรับโมเดล</div>
      <div className="main-container">
        <div className="dropdown-dropdown-container">
          <div className="dropdowngroup-container">
            <div className="filter-field">
              <label className="filter-label">การไฟฟ้าเขต</label>
              <select
                value={selectedRegion}
                onChange={(event) => {
                  setSelectedRegion(event.target.value);
                  setSelectedSubstation("");
                }}
                className="border rounded-lg px-4 py-2"
              >
                <option value="">ทุกเขต</option>
                {regions.map((r) => (
                  <option key={r.region} value={r.region}>
                    {r.region} ({r.selected}/{r.feeders}){r.all_selected ? " ✓ ทั้งเขต" : ""}
                  </option>
                ))}
              </select>
            </div>
            <div className="filter-field">
              <label className="filter-label">สถานีไฟฟ้า (3 ตัวอักษรแรกของ feeder)</label>
              <Select
                options={substationOptions}
                value={substationOptions.find((opt) => opt.value === selectedSubstation) || null}
                onChange={(opt) => setSelectedSubstation(opt?.value || "")}
                isClearable
                isDisabled={!selectedRegion}
                placeholder={selectedRegion ? "ค้นหา/เลือกสถานี" : "เลือกเขตก่อน"}
                noOptionsMessage={() => "ไม่พบข้อมูล"}
                className="react-select-container"
                classNamePrefix="react-select"
              />
            </div>
            <div className="filter-field">
              <label className="filter-label">สถานะ</label>
              <select
                value={selectedOnly}
                onChange={(event) => setSelectedOnly(event.target.value)}
                className="border rounded-lg px-4 py-2"
              >
                <option value="">ทั้งหมด</option>
                <option value="true">เลือกแล้ว</option>
                <option value="false">ยังไม่เลือก</option>
              </select>
            </div>
            <div className="filter-field">
              <label className="filter-label">ค้นหา Feeder</label>
              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="เช่น DMA03"
                className="border rounded-lg px-4 py-2"
              />
            </div>
          </div>
        </div>

        <div className="corridor-summary-cards">
          <div className="corridor-summary-card">
            <div className="corridor-summary-title">Feeder ที่เลือก (ทุกเขต)</div>
            <div className="corridor-summary-value">
              {formatInt(totals?.selected)} <span className="corridor-summary-unit">/ {formatInt(totals?.feeders)}</span>
            </div>
          </div>
          <div className="corridor-summary-card">
            <div className="corridor-summary-title">ความยาว corridor ที่เลือก (ทุกเขต)</div>
            <div className="corridor-summary-value">
              {formatKm(totals?.selected_km)} <span className="corridor-summary-unit">/ {formatKm(totals?.corridor_km)} km</span>
            </div>
          </div>
          <div className="corridor-summary-card">
            <div className="corridor-summary-title">{selectedRegion ? `เขต ${selectedRegion}` : "เขต"}</div>
            <div className="corridor-summary-value">
              {regionRow ? (
                <>
                  {formatInt(regionRow.selected)} <span className="corridor-summary-unit">/ {formatInt(regionRow.feeders)} feeder</span>
                </>
              ) : (
                "-"
              )}
            </div>
            {regionRow?.all_selected && <div className="corridor-summary-unit">ทั้งเขต รวม feeder ใหม่ในอนาคต</div>}
          </div>
          <div className="corridor-summary-card">
            <div className="corridor-summary-title">{selectedSubstation ? `สถานี ${selectedSubstation}` : "สถานี"}</div>
            <div className="corridor-summary-value">
              {substationRow ? (
                <>
                  {formatInt(substationRow.selected)} <span className="corridor-summary-unit">/ {formatInt(substationRow.feeders)} feeder</span>
                </>
              ) : (
                "-"
              )}
            </div>
          </div>
        </div>

        <div className="feeder-scope-actions">
          <button className="scope-btn primary" disabled={busy || isLoading} onClick={() => handleSelectAll(true)}>
            เลือกทั้งหมดใน {scopeLabel}
          </button>
          <button className="scope-btn" disabled={busy || isLoading} onClick={() => handleSelectAll(false)}>
            นำออกทั้งหมดใน {scopeLabel}
          </button>
          {(search || selectedOnly) && (
            <button
              className="scope-btn"
              disabled={busy || visibleFeeders.length === 0}
              onClick={() => handleSelectVisible(!allVisibleSelected)}
            >
              {allVisibleSelected ? "นำออก" : "เลือก"} feeder ที่แสดง ({formatInt(visibleFeeders.length)})
            </button>
          )}
          <button className="scope-btn secondary" disabled={busy} onClick={handleRefresh}>
            {refreshScope.isPending ? "กำลังอัปเดต..." : "อัปเดตรายการ feeder จาก corridor model"}
          </button>
          {(busy || isFetching) && <span className="feeder-scope-status">กำลังบันทึก...</span>}
        </div>
        <div className={`feeder-scope-status ${statusIsError ? "error" : ""}`}>
          {isError ? error?.response?.data?.error || error?.message : statusMessage}
        </div>

        <div className="remark">
          <p>
            โมเดลความเสี่ยง (back_risk) จะรันเฉพาะ feeder ที่เลือกไว้ในหน้านี้ เมื่อเลือกทั้งเขต
            feeder ใหม่ที่เพิ่มเข้ามาจากการสร้าง corridor ครั้งถัดไปจะถูกเลือกให้อัตโนมัติ
            การนำ feeder ใดออกจะยกเลิกสถานะ "ทั้งเขต" ของเขตนั้น
          </p>
        </div>

        <div className="table-container feeder-scope-table">
          <h2 className="table-title">
            Feeder ใน {scopeLabel} ({formatInt(visibleFeeders.length)} รายการ)
          </h2>
          <div className="tableUser-wrapper">
            <table>
              <thead>
                <tr>
                  <th className="feeder-check">
                    <input
                      type="checkbox"
                      checked={allVisibleSelected}
                      disabled={busy || visibleFeeders.length === 0}
                      onChange={() => handleSelectVisible(!allVisibleSelected)}
                      title="เลือก/นำออก feeder ที่แสดงอยู่"
                    />
                  </th>
                  <th>Feeder</th>
                  <th>สถานี</th>
                  <th>เขต</th>
                  <th>จำนวน corridor</th>
                  <th>ความยาว (km)</th>
                  <th>แก้ไขล่าสุด</th>
                </tr>
              </thead>
              <tbody>
                {isLoading && (
                  <tr>
                    <td colSpan={7}>กำลังโหลด...</td>
                  </tr>
                )}
                {!isLoading && visibleFeeders.length === 0 && (
                  <tr>
                    <td colSpan={7}>ไม่พบ feeder</td>
                  </tr>
                )}
                {visibleFeeders.map((f) => (
                  <tr key={f.feeder_id} className={f.selected ? "is-selected" : ""}>
                    <td className="feeder-check">
                      <input
                        type="checkbox"
                        checked={Boolean(f.selected)}
                        disabled={busy}
                        onChange={() => handleToggleFeeder(f)}
                      />
                    </td>
                    <td className="text-left">{f.feeder_id}</td>
                    <td>{f.substation}</td>
                    <td>{f.region}</td>
                    <td className="number">{formatInt(f.corridor_count)}</td>
                    <td className="number">{formatKm(f.corridor_km)}</td>
                    <td className="muted">
                      {f.updated_at ? `${f.updated_at.slice(0, 16).replace("T", " ")} ${f.updated_by || ""}` : ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FeederScope;
