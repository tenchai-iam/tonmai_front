import axios from "axios";

const API_URL = process.env.REACT_APP_API_URL;

/**
 * Set or clear the VIP and/or SELF flag of one corridor (map popup edit).
 * One transaction on the server: the scenario row, budget_upgrade_adjust and
 * the VIP / SELF lists the pipeline reads. The server fills the list's region,
 * AOJ and frequency from the scenario row. Setting one flag to true clears the
 * other. The AOJ / regional budget tables still need recomputing afterwards.
 * @param {Object} payload
 * @param {string} payload.scenario_name - Scenario name
 * @param {string} payload.feeder_id - Feeder ID
 * @param {string} payload.nearest_upstream_device - Corridor ID
 * @param {boolean} [payload.vip] - VIP flag; omit to leave it as it is
 * @param {boolean} [payload.self] - SELF flag; omit to leave it as it is
 * @param {string} [payload.reason] - Required when vip is true
 * @param {string} [payload.employee_id] - Recorded on the list row
 * @returns {Promise<Object>} The corridor's new flags and budget
 */
export const setCorridorSpecial = async (payload) => {
  try {
    const response = await axios.post(
      `${API_URL}/set_corridor_special`,
      payload,
      {
        headers: {
          "Content-Type": "application/json",
        },
        timeout: 30000,
      }
    );
    return response.data;
  } catch (error) {
    console.error("Set Corridor Special API Error:", error);
    throw error;
  }
};
