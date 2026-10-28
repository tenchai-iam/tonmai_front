import axios from "axios";

// back_risk scenario API (same host as api_Scenario.js)
const API_BACK_URL =
  process.env.REACT_APP_API_BACK_URL || "http://localhost:5001/back-risk";

/**
 * Feeders the risk model can run on (risk_modeling.model_feeder_scope).
 * @param {Object} filters - { region, substation, selected } all optional
 * @returns {Promise<Object>} { filters: { regions, substations }, totals, feeders }
 */
export const getFeederScope = async (filters = {}) => {
  const params = {};
  if (filters.region) params.region = filters.region;
  if (filters.substation) params.substation = filters.substation;
  if (filters.selected !== undefined && filters.selected !== null && filters.selected !== "") {
    params.selected = filters.selected;
  }
  const response = await axios.get(`${API_BACK_URL}/feeders`, {
    params,
    timeout: 30000,
  });
  return response.data;
};

/**
 * Select / deselect feeders.
 * @param {Object} payload - { selected (required), feeder_ids?, region?, substation?, updated_by? }
 *   No feeder_ids / region / substation -> every feeder (select all / clear all).
 * @returns {Promise<Object>} same shape as getFeederScope plus `changed`
 */
export const setFeederScopeSelection = async (payload) => {
  const response = await axios.put(`${API_BACK_URL}/feeders/selection`, payload, {
    headers: { "Content-Type": "application/json" },
    timeout: 30000,
  });
  return response.data;
};

/**
 * Re-seed the feeder list from the corridor model (after a corridor rebuild).
 */
export const refreshFeederScope = async () => {
  const response = await axios.post(`${API_BACK_URL}/feeders/refresh`, null, {
    timeout: 120000,
  });
  return response.data;
};
