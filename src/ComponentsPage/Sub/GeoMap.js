import React, { useEffect, useRef, useState, useMemo } from "react";
import Map, { Source, Layer, Popup } from "react-map-gl/maplibre";
import * as maplibregl from "maplibre-gl";

// maplibre-gl v5+ loads its worker as an ES module file (maplibre-gl-worker.mjs).
// CRA's webpack config doesn't know to emit/copy that file from node_modules, so
// the default worker URL 404s (SPA fallback returns index.html -> "non-JavaScript
// MIME type" error and the map never renders). Point it at the copy checked into
// public/ instead - keep that file in sync when bumping the maplibre-gl version.
maplibregl.setWorkerUrl(`${process.env.PUBLIC_URL}/maplibre-gl-worker.js`);
import bbox from "@turf/bbox";

import "maplibre-gl/dist/maplibre-gl.css";
import "../../ComponentsStyles/Map.css";
import {
  getCorridorPropertyLabel,
  formatCorridorPropertyValue,
  orderCorridorProperties,
  SPECIAL_CORRIDOR_COLORS,
  OVERLAP_COLORS,
  corridorLineColor,
  withCorridorOverlap,
} from "../Sub_config/GeoCorridor.js";
import { useCorridorOverlap } from "../Sub_Query/CorridorOverlapQuery.js";

const THAILAND_GEOJSON_URL = "/json/Thailand.geojson";

const EMPTY_STYLE = {
  version: 8,
  sources: {},
  layers: [],
};

const thailandOutlineLayer = {
  id: "thailand-outline",
  type: "line",
  paint: {
    "line-color": "#A5158C",
    "line-width": 3,
  },
};

const aojFillLayer = {
  id: "aoj-fill",
  type: "fill",
  paint: {
    "fill-color": "#1a6fba",
    "fill-opacity": 0.25,
  },
};

const aojOutlineLayer = {
  id: "aoj-outline",
  type: "line",
  paint: {
    "line-color": "#1a6fba",
    "line-width": 2,
  },
};

const GeoMap = ({
  geoJsonData,
  geoJsonPoints,
  geoSubPoints,
  aojGeoJson,
  showThailand = true,
  colorMode,
  showLegend,
  // Region code for the "overlap" colour mode; the overlap summary is fetched
  // for it only while that mode is on.
  overlapRegion = null,
  // Click-to-pin: with pinOnClick, clicking a corridor keeps its popup open
  // instead of letting the next mouse move replace it. renderCorridorActions
  // draws extra content (buttons) inside a pinned popup. Both are off by
  // default, so the pages that only hover behave exactly as before.
  pinOnClick = false,
  renderCorridorActions = null,
}) => {
  const mapRef = useRef();
  const [thailandGeoJson, setThailandGeoJson] = useState(null);
  const [hasZoomedToThailand, setHasZoomedToThailand] = useState(false);
  const [deviceInfo, setDeviceInfo] = useState(null);
  const [pinnedCorridor, setPinnedCorridor] = useState(null);
  const [subInfo, setSubInfo] = useState(null);
  const [corridorInfo, setCorridorInfo] = useState(null);

  const { data: overlapRows } = useCorridorOverlap(
    overlapRegion,
    colorMode === "overlap"
  );
  // What the corridor layer draws: the page's GeoJSON plus, in overlap mode,
  // each corridor's overlap summary.
  const corridorLayerData = useMemo(
    () =>
      colorMode === "overlap"
        ? withCorridorOverlap(geoJsonData, overlapRows)
        : geoJsonData,
    [geoJsonData, overlapRows, colorMode]
  );

  const frequencyLegend = (
    <div className="legend">
      <p>จำนวนครั้งในการตัดต่อปี (Trimming Frequency) </p>
      <ul>
        <li>
          <span style={{ backgroundColor: "#2ecc71" }}></span> 1 ครั้ง
        </li>
        <li>
          <span style={{ backgroundColor: "#f1c40f" }}></span> 2 ครั้ง
        </li>
        <li>
          <span style={{ backgroundColor: "#e74c3c" }}></span> 3 ครั้ง
        </li>
        {/* <li>
          <span style={{ backgroundColor: "#999" }}></span> อื่น ๆ
        </li> */}
      </ul>
    </div>
  );

  const riskLegend = (
    <div className="legend">
      <p>ความเสี่ยงในการเกิดไฟดับ (Risk)</p>
      <ul>
        <li>
          <span style={{ backgroundColor: "#2ecc71" }}></span> ต่ำ (Low)
        </li>
        <li>
          <span style={{ backgroundColor: "#f1c40f" }}></span> กลาง (Medium)
        </li>
        <li>
          <span style={{ backgroundColor: "#e74c3c" }}></span> สูง (High)
        </li>
        {/* <li>
          <span style={{ backgroundColor: "#999" }}></span> อื่น ๆ
        </li> */}
      </ul>
    </div>
  );

  const specialLegend = (
    <div className="legend">
      <p>Corridor พิเศษ</p>
      <ul>
        <li>
          <span style={{ backgroundColor: SPECIAL_CORRIDOR_COLORS.vip }}></span> VIP
        </li>
        <li>
          <span style={{ backgroundColor: SPECIAL_CORRIDOR_COLORS.self }}></span>{" "}
          ดำเนินการตัดเอง (SELF)
        </li>
        {colorMode === "type" && (
          <li>
            <span style={{ backgroundColor: "#999" }}></span> Corridor ทั่วไป
          </li>
        )}
      </ul>
    </div>
  );

  // Overlap = a corridor sharing a path (same poles) with another corridor.
  const overlapLegend = (
    <div className="legend">
      <p>Overlap (Corridor ที่ใช้เส้นทางร่วมกัน)</p>
      <ul>
        <li>
          <span style={{ backgroundColor: OVERLAP_COLORS.review }}></span>{" "}
          ต้องตรวจสอบ
        </li>
        <li>
          <span style={{ backgroundColor: OVERLAP_COLORS.confirmed }}></span>{" "}
          ยืนยันแล้วจากข้อมูลเสา
        </li>
        <li>
          <span style={{ backgroundColor: "#999" }}></span> ไม่พบ Overlap
        </li>
      </ul>
      {overlapRegion && Array.isArray(overlapRows) && overlapRows.length === 0 && (
        <p>ยังไม่มีข้อมูล Overlap ของเขตนี้</p>
      )}
    </div>
  );

  const fillLayer = useMemo(
    () => ({
      id: "geojson-fill",
      type: "fill",
      paint: {
        "fill-color": "#A5158C",
        "fill-opacity": 0.3,
      },
    }),
    []
  );

  const outlineLayer = useMemo(
    () => ({
      id: "geojson-outline",
      type: "line",
      paint: {
        "line-color": corridorLineColor(colorMode),
        "line-width": 3,
      },
    }),
    [colorMode]
  );

  // Load Thailand boundary GeoJSON (if enabled)
  useEffect(() => {
    if (showThailand) {
      fetch(THAILAND_GEOJSON_URL)
        .then((res) => res.json())
        .then((data) => setThailandGeoJson(data));
    }
  }, [showThailand]);

  // Zoom to Thailand boundary on initial load
  useEffect(() => {
    if (
      showThailand &&
      thailandGeoJson &&
      mapRef.current &&
      !geoJsonData &&
      !hasZoomedToThailand
    ) {
      const bounds = bbox(thailandGeoJson);
      mapRef.current.fitBounds(
        [
          [bounds[0], bounds[1]],
          [bounds[2], bounds[3]],
        ],
        { padding: 50, duration: 0 }
      );
      setHasZoomedToThailand(true);
    }
  }, [thailandGeoJson, showThailand, geoJsonData, hasZoomedToThailand]);

  // Zoom to GeoJSON when it changes
  // useEffect(() => {
  //   if (geoJsonData?.features?.length && mapRef.current) {
  //     const bounds = bbox(geoJsonData);
  //     mapRef.current.fitBounds(
  //       [
  //         [bounds[0], bounds[1]],
  //         [bounds[2], bounds[3]],
  //       ],
  //       { padding: 50, duration: 1000 }
  //     );
  //   }
  // }, [geoJsonData]);

  useEffect(() => {
    if (geoJsonData?.features?.length && mapRef.current) {
      const bounds = bbox(geoJsonData);
      mapRef.current.fitBounds(
        [
          [bounds[0], bounds[1]],
          [bounds[2], bounds[3]],
        ],
        { padding: 50, duration: 1000 }
      );
    }
  }, [geoJsonData]); // <-- pass this prop down from parent

  const devicePointLayer = {
    id: "device-point-layer",
    type: "circle",
    paint: {
      "circle-radius": 7,
      "circle-color": [
        "match",
        ["get", "device_type"],
        "Recloser", "#e74c3c",      // Red
        "Switch", "#3498db",         // Blue
        "Fuse", "#f39c12",           // Orange
        "Circuit Breaker", "#9b59b6", // Purple
        "#95a5a6"                    // Gray default
      ],
      "circle-stroke-width": 2,
      "circle-stroke-color": "#fff",
    },
  };

  const deviceLegend = (
    <div className="legend device-legend">
      <p>ประเภทอุปกรณ์ (Device Type)</p>
      <ul>
        <li>
          <span style={{ backgroundColor: "#e74c3c" }}></span> Recloser
        </li>
        <li>
          <span style={{ backgroundColor: "#3498db" }}></span> Switch
        </li>
        <li>
          <span style={{ backgroundColor: "#f39c12" }}></span> Fuse
        </li>
        <li>
          <span style={{ backgroundColor: "#9b59b6" }}></span> Circuit Breaker
        </li>
      </ul>
    </div>
  );

  const subPointLayer = {
    id: "sub-point-layer",
    type: "symbol",
    layout: {
      "icon-image": "square-icon",
      "icon-size": 0.5,
      "icon-allow-overlap": true,
    },
  };

  const subLegend = (
    <div className="legend sub-legend">
      <p>Substation</p>
      <ul>
        <li>
          <span style={{ backgroundColor: "#27ae60", borderRadius: 0 }}></span> Substation
        </li>
      </ul>
    </div>
  );

  // Create square icon when map loads
  const handleMapLoad = (e) => {
    const map = e.target;
    if (!map.hasImage("square-icon")) {
      const size = 32;
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");

      // Draw square with border
      ctx.fillStyle = "#27ae60";
      ctx.fillRect(2, 2, size - 4, size - 4);
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 3;
      ctx.strokeRect(2, 2, size - 4, size - 4);

      map.addImage("square-icon", { width: size, height: size, data: ctx.getImageData(0, 0, size, size).data });
    }
  };

  return (
    <Map
      ref={mapRef}
      mapStyle={EMPTY_STYLE}
      initialViewState={{
        longitude: 100.9925,
        latitude: 9.1,
        zoom: 4.5,
      }}
      style={{ height: "600px", width: "100%" }}
      onLoad={handleMapLoad}
      onMouseMove={(e) => {
        // A pinned corridor popup stays put until it is closed or another
        // corridor is clicked.
        if (pinnedCorridor) return;

        // Look for sub point first
        const subFeature = e.features?.find(
          (f) => f.layer.id === "sub-point-layer"
        );
        if (subFeature) {
          setSubInfo({
            lngLat: e.lngLat,
            properties: subFeature.properties,
          });
          setDeviceInfo(null);
          setCorridorInfo(null);
          return;
        }

        // Look for device point
        const deviceFeature = e.features?.find(
          (f) => f.layer.id === "device-point-layer"
        );
        if (deviceFeature) {
          setDeviceInfo({
            lngLat: e.lngLat,
            properties: deviceFeature.properties,
          });
          setSubInfo(null);
          setCorridorInfo(null);
          return;
        }

        // Look for polygon feature ONLY on outline layer
        const polygonFeature = e.features?.find(
          (f) => f.layer.id === "geojson-outline"
        );
        if (polygonFeature) {
          setCorridorInfo({
            lngLat: e.lngLat,
            properties: polygonFeature.properties,
          });
          setDeviceInfo(null);
          setSubInfo(null);
          return;
        }

        // Clear all popups if none found
        setDeviceInfo(null);
        setSubInfo(null);
        setCorridorInfo(null);
      }}
      onClick={(e) => {
        if (!pinOnClick) return;
        const clicked = e.features?.find((f) => f.layer.id === "geojson-outline");
        // Clicking the map away from a corridor releases the pinned popup.
        setPinnedCorridor(
          clicked ? { lngLat: e.lngLat, properties: clicked.properties } : null
        );
        setDeviceInfo(null);
        setSubInfo(null);
        setCorridorInfo(null);
      }}
      interactiveLayerIds={["sub-point-layer", "device-point-layer", "geojson-outline"]}
    >
      {/* Esri satellite imagery */}
      <Source
        id="esri-imagery"
        type="raster"
        tiles={[
          "https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
        ]}
        tileSize={256}
        attribution="Esri, Vantor, Earthstar Geographics, and the GIS User Community"
      >
        <Layer id="esri-layer" type="raster" paint={{}} />
      </Source>

      {/* Thailand boundary */}
      {showThailand && thailandGeoJson && (
        <Source id="thailand-boundary" type="geojson" data={thailandGeoJson}>
          <Layer {...thailandOutlineLayer} />
        </Source>
      )}

      {/* ✅ Devices (points) */}
      {geoJsonPoints?.features?.length > 0 && (
        <Source id="geojson-points-source" type="geojson" data={geoJsonPoints}>
          <Layer {...devicePointLayer} />
        </Source>
      )}

      {/* ✅ Substation/Connector (square points) */}
      {geoSubPoints?.features?.length > 0 && (
        <Source id="geojson-sub-source" type="geojson" data={geoSubPoints}>
          <Layer {...subPointLayer} />
        </Source>
      )}

      {/* Dynamic GeoJSON overlay */}
      {geoJsonData && (
        <Source id="geojson-source" type="geojson" data={corridorLayerData}>
          <Layer {...fillLayer} />
          <Layer {...outlineLayer} />
        </Source>
      )}

      {/* AOJ overlay */}
      {aojGeoJson && (
        <Source id="aoj-source" type="geojson" data={aojGeoJson}>
          <Layer {...aojFillLayer} />
          <Layer {...aojOutlineLayer} />
        </Source>
      )}

      {deviceInfo && (
        <Popup
          longitude={deviceInfo.lngLat.lng}
          latitude={deviceInfo.lngLat.lat}
          closeOnClick={false}
          onClose={() => setDeviceInfo(null)}
        >
          <div>
            {Object.entries(deviceInfo.properties).map(([key, value]) => (
              <div key={key}>
                <strong>{key}</strong>: {value}
              </div>
            ))}
          </div>
        </Popup>
      )}

      {subInfo && (
        <Popup
          longitude={subInfo.lngLat.lng}
          latitude={subInfo.lngLat.lat}
          closeOnClick={false}
          onClose={() => setSubInfo(null)}
        >
          <div>
            {Object.entries(subInfo.properties).map(([key, value]) => (
              <div key={key}>
                <strong>{key}</strong>: {value}
              </div>
            ))}
          </div>
        </Popup>
      )}

      {/* Polygon feature popup - the pinned corridor wins over the hovered one */}
      {(pinnedCorridor || corridorInfo) && (
        <Popup
          className="corridor-popup"
          longitude={(pinnedCorridor || corridorInfo).lngLat.lng}
          latitude={(pinnedCorridor || corridorInfo).lngLat.lat}
          closeOnClick={false}
          closeButton={Boolean(pinnedCorridor)}
          onClose={() => {
            setPinnedCorridor(null);
            setCorridorInfo(null);
          }}
          anchor="top"
        >
          <div>
            {orderCorridorProperties((pinnedCorridor || corridorInfo).properties)
              .map(([key, value]) => (
                <div key={key}>
                  <strong>{getCorridorPropertyLabel(key)}</strong>:{" "}
                  {formatCorridorPropertyValue(value)}
                </div>
              ))}
            {pinnedCorridor && renderCorridorActions && (
              <div className="corridor-popup-actions">
                {renderCorridorActions(pinnedCorridor.properties, () =>
                  setPinnedCorridor(null)
                )}
              </div>
            )}
          </div>
        </Popup>
      )}

      {/* Legend inside Map */}
      {showLegend && colorMode === "frequency" && frequencyLegend}
      {showLegend && colorMode === "risk" && riskLegend}
      {showLegend && colorMode === "type" && geoJsonData && specialLegend}
      {showLegend && colorMode === "overlap" && geoJsonData && overlapLegend}
      {showLegend && geoJsonPoints?.features?.length > 0 && deviceLegend}
      {showLegend && geoSubPoints?.features?.length > 0 && subLegend}
    </Map>
  );
};

export default GeoMap;
