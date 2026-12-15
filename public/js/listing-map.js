document.addEventListener("DOMContentLoaded", () => {
  const mapElement = document.getElementById("listingMap");
  if (!mapElement || typeof L === "undefined") return;

  // If there is no Mapbox token, we fall back to OpenStreetMap (Nominatim).
  const token = window.MAPBOX_TOKEN;
  const useMapbox = Boolean(token);

  const searchInput = document.getElementById("locationSearch");
  const suggestions = document.getElementById("locationSuggestions");

  const countryInput = document.getElementById("country");
  const cityInput = document.getElementById("city");
  const locationInput = document.getElementById("location");
  const addressInput = document.getElementById("address");

  const latInput = document.getElementById("latitude");
  const lngInput = document.getElementById("longitude");

  // Make sure the text fields can always be typed in.
  [countryInput, cityInput, locationInput, addressInput].forEach((el) => {
    if (!el) return;
    el.removeAttribute("readonly");
    el.removeAttribute("disabled");
  });

  const initialLat = Number(mapElement.dataset.lat);
  const initialLng = Number(mapElement.dataset.lng);

  const hasInitialLocation =
    Number.isFinite(initialLat) &&
    Number.isFinite(initialLng) &&
    mapElement.dataset.lat !== "" &&
    mapElement.dataset.lng !== "";

  const map = L.map("listingMap").setView(
    hasInitialLocation ? [initialLat, initialLng] : [20, 0],
    hasInitialLocation ? 14 : 2,
  );

  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "&copy; OpenStreetMap contributors",
    maxZoom: 19,
  }).addTo(map);

  let marker = null;
  let debounceTimer = null;

  // ---------- Normalise results from either provider ----------

  function fromMapbox(feature) {
    const p = feature.properties || {};
    const ctx = p.context || {};
    const [lng, lat] = feature.geometry.coordinates; // Mapbox is [lng, lat]

    return {
      label: p.full_address || p.name || "",
      name: p.name || "",
      address: p.full_address || p.name || "",
      country: ctx.country?.name || "",
      city: ctx.place?.name || ctx.locality?.name || ctx.district?.name || "",
      lat,
      lng,
    };
  }

  function fromNominatim(r) {
    const a = r.address || {};
    const displayName = r.display_name || "";

    return {
      label: displayName,
      name:
        r.name ||
        a.suburb ||
        a.neighbourhood ||
        a.road ||
        displayName.split(",")[0] ||
        "",
      address: displayName,
      country: a.country || "",
      city:
        a.city ||
        a.town ||
        a.village ||
        a.municipality ||
        a.city_district ||
        a.county ||
        a.state ||
        "",
      lat: Number(r.lat),
      lng: Number(r.lon),
    };
  }

  // ---------- Form + map helpers ----------

  function setCoords(lat, lng) {
    if (latInput) latInput.value = lat;
    if (lngInput) lngInput.value = lng;
  }

  function fillFields(details) {
    if (countryInput) countryInput.value = details.country;
    if (cityInput) cityInput.value = details.city;
    if (locationInput) locationInput.value = details.name;
    if (addressInput) addressInput.value = details.address;
  }

  function ensureMarker(lat, lng) {
    if (marker) {
      marker.setLatLng([lat, lng]);
      return;
    }

    marker = L.marker([lat, lng], { draggable: true }).addTo(map);

    marker.on("dragend", async () => {
      const pos = marker.getLatLng();
      setCoords(pos.lat, pos.lng);
      await reverseGeocode(pos.lat, pos.lng);
    });
  }

  function selectPlace(details) {
    if (!Number.isFinite(details.lat) || !Number.isFinite(details.lng)) return;

    fillFields(details);
    setCoords(details.lat, details.lng);
    ensureMarker(details.lat, details.lng);
    map.setView([details.lat, details.lng], 15);

    if (searchInput) searchInput.value = details.label;
    suggestions.innerHTML = "";
  }

  // ---------- Search (forward geocoding) ----------

  async function searchLocations(query) {
    if (query.length < 3) {
      suggestions.innerHTML = "";
      return;
    }

    try {
      let results = [];

      if (useMapbox) {
        const params = new URLSearchParams({
          q: query,
          access_token: token,
          autocomplete: "true",
          limit: "6",
          language: "en",
        });

        const response = await fetch(
          `https://api.mapbox.com/search/geocode/v6/forward?${params}`,
        );
        if (!response.ok) throw new Error("Mapbox search failed.");

        const data = await response.json();
        results = (data.features || []).map(fromMapbox);
      } else {
        const params = new URLSearchParams({
          q: query,
          format: "jsonv2",
          addressdetails: "1",
          limit: "6",
          "accept-language": "en",
        });

        const response = await fetch(
          `https://nominatim.openstreetmap.org/search?${params}`,
        );
        if (!response.ok) throw new Error("OpenStreetMap search failed.");

        const data = await response.json();
        results = data.map(fromNominatim);
      }

      renderSuggestions(results);
    } catch (error) {
      console.error(error);
      suggestions.textContent = "Unable to search locations. Try again.";
    }
  }

  function renderSuggestions(results) {
    suggestions.innerHTML = "";

    if (results.length === 0) {
      suggestions.textContent =
        "No results found. You can type the details yourself or click the map.";
      return;
    }

    results.forEach((details) => {
      const item = document.createElement("button");
      item.type = "button";
      item.className = "location-suggestion";
      item.textContent = details.label;

      // Basic styling so the list is visible even without custom CSS.
      item.style.display = "block";
      item.style.width = "100%";
      item.style.textAlign = "left";
      item.style.padding = "8px 12px";
      item.style.border = "1px solid #ddd";
      item.style.borderTop = "none";
      item.style.background = "#fff";
      item.style.cursor = "pointer";

      item.addEventListener("click", () => selectPlace(details));
      suggestions.appendChild(item);
    });
  }

  // ---------- Reverse geocoding (pin -> address) ----------

  async function reverseGeocode(lat, lng) {
    try {
      let details = null;

      if (useMapbox) {
        const params = new URLSearchParams({
          longitude: lng,
          latitude: lat,
          access_token: token,
          language: "en",
        });

        const response = await fetch(
          `https://api.mapbox.com/search/geocode/v6/reverse?${params}`,
        );
        if (!response.ok) throw new Error("Mapbox reverse lookup failed.");

        const data = await response.json();
        if (data.features && data.features.length > 0) {
          details = fromMapbox(data.features[0]);
        }
      } else {
        const params = new URLSearchParams({
          lat,
          lon: lng,
          format: "jsonv2",
          addressdetails: "1",
          "accept-language": "en",
        });

        const response = await fetch(
          `https://nominatim.openstreetmap.org/reverse?${params}`,
        );
        if (!response.ok)
          throw new Error("OpenStreetMap reverse lookup failed.");

        const data = await response.json();
        if (!data.error) details = fromNominatim(data);
      }

      if (details) {
        fillFields(details);
        if (searchInput) searchInput.value = details.address;
      }
    } catch (error) {
      // Not fatal: the pin is saved and the fields stay editable.
      console.error(error);
    }
  }

  // ---------- Wire everything up ----------

  if (hasInitialLocation) {
    ensureMarker(initialLat, initialLng);
    setCoords(initialLat, initialLng);
  }

  if (searchInput) {
    searchInput.addEventListener("input", () => {
      clearTimeout(debounceTimer);
      const query = searchInput.value.trim();

      debounceTimer = setTimeout(() => searchLocations(query), 600);
    });
  }

  // Clicking the map drops / moves the pin.
  map.on("click", async (event) => {
    const { lat, lng } = event.latlng;

    ensureMarker(lat, lng);
    setCoords(lat, lng);
    await reverseGeocode(lat, lng);
  });

  setTimeout(() => map.invalidateSize(), 200);
});
