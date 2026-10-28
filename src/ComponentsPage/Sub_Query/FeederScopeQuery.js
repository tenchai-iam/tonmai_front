import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";

import {
  getFeederScope,
  setFeederScopeSelection,
  refreshFeederScope,
} from "../../services/api_FeederScope.js";

export const useFeederScope = (region, substation, selected) => {
  return useQuery({
    queryKey: ["feederScope", region || "", substation || "", selected ?? ""],
    queryFn: () => getFeederScope({ region, substation, selected }),
    placeholderData: keepPreviousData, // keep the table while a new filter loads (react-query v5)
  });
};

export const useSetFeederScopeSelection = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => setFeederScopeSelection(payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["feederScope"] }),
  });
};

export const useRefreshFeederScope = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => refreshFeederScope(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["feederScope"] }),
  });
};
