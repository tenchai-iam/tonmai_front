import axios from "axios";

const API_URL = process.env.REACT_APP_API_URL;

/**
 * Per-corridor overlap (shared path) summary for one region: the corridors
 * that run side by side with another corridor, and whether the overlap is
 * confirmed by the poles or still needs a user's review.
 * @param {string} aoj_region - Region code, e.g. "S2"
 * @returns {Promise<Array>} rows of { nearest_upstream_device, overlap_status,
 *   overlap_review_km, overlap_confirmed_km, overlap_partners }
 */
export const getCorridorOverlap = async (aoj_region) => {
  const response = await axios.post(
    `${API_URL}/get_corridor_overlap`,
    { aoj_region },
    { headers: { "Content-Type": "application/json" }, timeout: 30000 }
  );
  return response.data;
};
