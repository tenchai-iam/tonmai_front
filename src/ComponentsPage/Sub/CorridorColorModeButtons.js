import React from "react";

// The extra colour modes of the corridor maps, as buttons to drop into a
// page's existing "mapview-toggle-container" next to Frequency / Risk.
//   type    - VIP / Self-Cut / other
//   overlap - corridors sharing a path with another corridor
const EXTRA_MODES = [
  { value: "type", label: "แสดงสีตาม Corridor Type" },
  { value: "overlap", label: "แสดงสีตาม Overlap" },
];

const CorridorColorModeButtons = ({
  colorMode,
  setColorMode,
  modes = ["type", "overlap"],
}) =>
  EXTRA_MODES.filter((mode) => modes.includes(mode.value)).map((mode) => (
    <button
      key={mode.value}
      className={`mapview-btn ${colorMode === mode.value ? "active" : ""}`}
      onClick={() => setColorMode(mode.value)}
    >
      {mode.label}
    </button>
  ));

export default CorridorColorModeButtons;
