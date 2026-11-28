import { useQuery } from "@tanstack/react-query";

import { getCorridorOverlap } from "../../services/api_CorridorOverlap.js";

// Overlap summary per corridor for a region. Only fetched while a map is
// actually colouring by overlap (`enabled`), and kept for the session: it only
// changes when the corridor pipeline is re-run.
export const useCorridorOverlap = (aoj_region, enabled = true) => {
  return useQuery({
    queryKey: ["corridorOverlap", aoj_region],
    queryFn: () => getCorridorOverlap(aoj_region),
    enabled: Boolean(aoj_region) && enabled,
    staleTime: Infinity,
  });
};
