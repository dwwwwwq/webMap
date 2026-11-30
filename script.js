const map = document.getElementById("map");

const terrainCanvas = document.createElement("canvas");
terrainCanvas.id = "terrainCanvas";
map.prepend(terrainCanvas);

const terrainCtx = terrainCanvas.getContext("2d");


// 1. District data
const districts = [
    { id: 1, name: "Residential", population: 1800, x: 0, y: 0 },
    { id: 2, name: "Market", population: 950, x: 0, y: 0 },
    { id: 3, name: "Industrial", population: 1200, x: 0, y: 0 },
    { id: 4, name: "Agricultural", population: 850, x: 0, y: 0 },
    { id: 5, name: "Cultural / Education", population: 1100, x: 0, y: 0 },
    { id: 6, name: "Transport Hub", population: 750, x: 0, y: 0 },
    { id: 7, name: "Park / Green", population: 420, x: 0, y: 0 },
    { id: 8, name: "Logistics", population: 690, x: 0, y: 0 },
    { id: 9, name: "Government", population: 2200, x: 0, y: 0 }
];

let pieces = [];
let lines = [];
let connections = [];
let cityEnvironment = null;
let terrainSeed = Math.random() * 10000;
let isGeneratingCity = false;
let selectedPopulation = 0;
let selectedPopulationRatio = 0;

// 2. Create nine map pieces
for (let i = 1; i <= 9; i++) {
    const img = document.createElement("img");
    const number = String(i).padStart(2, "0");

    img.src = "images/map" + number + ".png";
    img.className = "piece";

    map.appendChild(img);
    pieces.push(img);

    const numberLabel = document.createElement("span");
    numberLabel.innerText = i;
    numberLabel.className = "numberLabel";

    map.appendChild(numberLabel);
    img.numberLabel = numberLabel;
}

// 3. Create nineteen original line images
for (let i = 1; i <= 19; i++) {
    const img = document.createElement("img");
    const number = String(i).padStart(2, "0");

    img.src = "images/line" + number + ".png";
    img.className = "line";

    map.appendChild(img);
    lines.push(img);
}

// ========================================
// FIXED DISTRICT POSITIONS
// ========================================

const fixedDistrictPositions = [
    { x: 36, y: 20 }, // 01 Residential
    { x: 61, y: 14 }, // 02 Market
    { x: 85, y: 23 }, // 03 Industrial
    { x: 32, y: 49 }, // 04 Agricultural
    { x: 57, y: 43 }, // 05 Cultural / Education
    { x: 82, y: 53 }, // 06 Transport Hub
    { x: 40, y: 80 }, // 07 Park / Green
    { x: 65, y: 75 }, // 08 Logistics
    { x: 89, y: 83 }  // 09 Government
];

function setFixedDistrictPositions() {
    for (let i = 0; i < pieces.length; i++) {

        const position = fixedDistrictPositions[i];

        districts[i].x = position.x;
        districts[i].y = position.y;

        pieces[i].style.left = position.x + "%";
        pieces[i].style.top = position.y + "%";
    }
}

// Generate a complete new city

async function rearrange(
    targetSettlement = null,
    previousKeywordId = null
) {

    if (isGeneratingCity || settlements.length === 0) {
        return false;
    }

    isGeneratingCity = true;
    updateJourneyPanel();

    const previousSettlement = currentSettlement;
    const previousEnvironment = cityEnvironment;

    try {

        // 1. Select destination

        if (targetSettlement) {

            currentSettlement = targetSettlement;

        } else {

            selectRandomSettlement();
        }

        // 2. Load geographic data

        await generateGeographicData();

        terrainSeed = Math.random() * 10000;

        // 3. Preserve temporary district structure

        generatePopulation();

        // 4. Preserve existing layout

        setFixedDistrictPositions();

        // 5. Generate connections

        // makeConnections();

        // 6. Render terrain and river

        generateTerrainBackground();

        // 7. Update settlement information

        updateCityInfo();

        // 8. Update geographic keywords

        if (keywordDatabaseReady) {

            updateGeographicKeywordPieces(
                previousKeywordId
            );
        }

        return true;

    } catch (error) {

        currentSettlement = previousSettlement;
        cityEnvironment = previousEnvironment;

        console.error(
            "Settlement generation failed:",
            error
        );

        return false;

    } finally {

        isGeneratingCity = false;
        updateJourneyPanel();
    }
}


// 5. Calculate relative district distance
function calculateDistance(a, b) {
    const dx = a.x - b.x;
    const dy = a.y - b.y;

    return Math.sqrt(dx * dx + dy * dy);
}

// Calculate gravitational interaction between two districts
function calculateGravity(a, b) {

    const beta = 1.5;

    // Distance in normalized map coordinates
    const distance = Math.max(
        calculateDistance(a, b),
        5
    );

    const gravity =
        (a.population * b.population) /
        Math.pow(distance, beta);

    return gravity;
}
// Generate city population and distribute it across districts
function generatePopulation() {
    
    totalPopulation = currentSettlement.population;

    console.log("Settlement:", currentSettlement.name);
    console.log("Real population:", totalPopulation);



    // 4. Selected districts represent 30%–50% of the city
    selectedPopulationRatio = 0.3 + Math.random() * 0.2;

    selectedPopulation = Math.round(
        totalPopulation * selectedPopulationRatio
    );

    console.log("City Population:", totalPopulation);
    console.log("Selected District Population:", selectedPopulation);
    console.log(
        "Selected Population Ratio:",
        (selectedPopulation / totalPopulation * 100).toFixed(2) + "%"
    );

    // 2. Population weights for nine districts
    const populationWeights = [
        25, // Residential A
        10, // Market
        8,  // Industrial
        7,  // Agricultural
        10, // Cultural / Education
        5,  // Transport Hub
        2,  // Park / Green
        5,  // Logistics
        28  // Residential B
    ];

    // 3. Add random variation to each district
    const randomizedWeights = populationWeights.map(weight => {
        const variation = 0.7 + Math.random() * 0.6;
        return weight * variation;
    });

    // 4. Calculate total weight
    const totalWeight = randomizedWeights.reduce(
        (sum, weight) => sum + weight,
        0
    );

    // 5. Calculate exact population shares
    const exactPopulations = randomizedWeights.map(weight =>
        selectedPopulation * weight / totalWeight
    );

    // 6. Assign integer populations
    const populations = exactPopulations.map(value =>
        Math.floor(value)
    );

    // 7. Distribute remaining people by largest remainder
    let remaining = selectedPopulation -
        populations.reduce((sum, value) => sum + value, 0);

    const remainderOrder = exactPopulations
        .map((value, index) => ({
            index,
            remainder: value - populations[index]
        }))
        .sort((a, b) => b.remainder - a.remainder);

    for (let i = 0; i < remaining; i++) {
        populations[remainderOrder[i].index]++;
    }

    // 8. Update district population data
    districts.forEach((district, index) => {
        district.population = populations[index];
    });

    // 9. Display results in console
    console.log("Total Population:", totalPopulation);

    console.table(
        districts.map(district => ({
            District: district.name,
            Population: district.population,
            Percentage:
                (district.population / selectedPopulation * 100).toFixed(2) + "%"
        }))
    );
}

// ========================================
// WIKIPEDIA PLACE INFORMATION
// ========================================

const wikipediaPlaceCache = new Map();

// Normalize names for comparison

function normalizePlaceName(name) {

    return String(name)
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim();
}


// Fetch Wikipedia introduction

async function fetchWikipediaPlace(settlement) {

    const cacheKey = settlement.id;

    if (wikipediaPlaceCache.has(cacheKey)) {

        return wikipediaPlaceCache.get(cacheKey);
    }

    const params = new URLSearchParams({

        action: "query",
        generator: "geosearch",

        ggscoord:
            settlement.latitude + "|" +
            settlement.longitude,

        ggsradius: "10000",
        ggslimit: "50",
        ggsnamespace: "0",

        prop: "extracts|info|pageprops|coordinates",

        exintro: "1",
        explaintext: "1",
        exsentences: "2",
        exlimit: "max",

        inprop: "url",

        format: "json",
        formatversion: "2",
        origin: "*"
    });

    const url =
        "https://en.wikipedia.org/w/api.php?" +
        params.toString();

    const response = await fetch(url);

    if (!response.ok) {

        throw new Error(
            "Wikipedia request failed"
        );
    }

    const data = await response.json();

    if (data.error) {

        throw new Error(data.error.info);
    }

    const pages = data.query?.pages || [];

    const targetName = normalizePlaceName(
        settlement.name
    );

    // Match the settlement name

    const matches = pages.filter(page => {

        if (!page.extract) return false;

        if (
            page.pageprops &&
            "disambiguation" in page.pageprops
        ) {
            return false;
        }

        const title = normalizePlaceName(
            page.title
        );

        const baseTitle = title
            .replace(/\s*\([^)]*\)$/, "")
            .split(",")[0]
            .trim();

        return title === targetName ||
            baseTitle === targetName;
    });

    // No reliable matching article

    if (matches.length === 0) {

        wikipediaPlaceCache.set(cacheKey, null);

        return null;
    }

    // Prefer the geographically closest match

    matches.sort((a, b) => {

        function distance(page) {

            const coord = page.coordinates?.[0];

            if (!coord) return Infinity;

            return Math.hypot(
                coord.lat - settlement.latitude,
                (coord.lon - settlement.longitude) *
                Math.cos(
                    settlement.latitude * Math.PI / 180
                )
            );
        }

        return distance(a) - distance(b);
    });

    const page = matches[0];

    let text = page.extract
        .replace(/\s+/g, " ")
        .trim();

    // Limit the length of the introduction

    const words = text.split(" ");

    if (words.length > 60) {

        text = words.slice(0, 60).join(" ") + "…";
    }

    const result = {

        title: page.title,
        description: text,
        url: page.fullurl ||
            "https://en.wikipedia.org/?curid=" +
            page.pageid
    };

    wikipediaPlaceCache.set(cacheKey, result);

    return result;
}


// ========================================
// UPDATE WIKIPEDIA DESCRIPTION
// ========================================

async function updateWikipediaDescription(settlement) {

    try {

        const result =
            await fetchWikipediaPlace(settlement);

        // Prevent outdated results from appearing

        if (
            !currentSettlement ||
            currentSettlement.id !== settlement.id
        ) {
            return;
        }

        // Keep basic description if no article exists

        if (!result) {

            console.log(
                "No Wikipedia match:",
                settlement.name
            );

            return;
        }

        const description =
            document.getElementById(
                "placeDescription"
            );

        const source =
            document.getElementById(
                "placeSource"
            );

        if (description) {

            description.textContent =
                result.description;
        }

        if (source) {

            source.href = result.url;

            source.textContent =
                "Wikipedia · CC BY-SA ↗";

            source.hidden = false;
        }

        console.log(
            "Wikipedia match:",
            result.title
        );

    } catch (error) {

        console.warn(
            "Wikipedia information unavailable:",
            error
        );
    }
}


// ========================================
// BASIC PLACE DESCRIPTION
// ========================================

function updatePlaceDescription() {

    if (!currentSettlement || !cityEnvironment) {

        return;
    }

    const description =
        document.getElementById("placeDescription");

    const source =
        document.getElementById("placeSource");

    if (!description) return;

    const name = currentSettlement.name;

    const country = currentSettlement.country;

    const population =
        Math.round(currentSettlement.population)
            .toLocaleString("en-US");

    const scale = getSettlementScale(
        currentSettlement.population
    ).toLowerCase();

    const elevation =
        Math.round(cityEnvironment.elevation);

    // 1. Display basic geographic information

    description.textContent =
        `${name} is classified as a ${scale} (${country}), ` +
        `with a population of ${population}. ` +
        `It is located at an elevation of ` +
        `${elevation} metres above sea level.`;

    if (source) {

        source.hidden = true;
    }

    // 2. Fetch Wikipedia information asynchronously

    updateWikipediaDescription(currentSettlement);
}

// ========================================
// UPDATE CITY INFORMATION
// ========================================

function updateCityInfo() {

    if (!cityEnvironment || !currentSettlement) return;

    const formatNumber = number =>
        Number.isFinite(number)
            ? Math.round(number).toLocaleString("en-US")
            : "N/A";

    const formatCoordinate = (value, positive, negative) =>
        Math.abs(value).toFixed(3) + "° " +
        (value >= 0 ? positive : negative);

    // Settlement name and country
    document.getElementById("cityType").textContent =
        currentSettlement.name + ", " +
        currentSettlement.country;

    // Population
    document.getElementById("cityPopulation").textContent =
        formatNumber(currentSettlement.population);

    // Elevation
    document.getElementById("cityElevation").textContent =
        formatNumber(cityEnvironment.elevation) + " m";

    // Temperature
    document.getElementById("cityTemperature").textContent =
        cityEnvironment.annualTemperature.toFixed(1) + " °C";

    // Precipitation
    document.getElementById("cityPrecipitation").textContent =
        formatNumber(cityEnvironment.annualPrecipitation) +
        " mm/year";

    // Latitude
    document.getElementById("cityLatitude").textContent =
        formatCoordinate(cityEnvironment.latitude, "N", "S");

    // Longitude
    document.getElementById("cityLongitude").textContent =
        formatCoordinate(cityEnvironment.longitude, "E", "W");

    // Topography
    document.getElementById("cityTerrain").textContent =
        cityEnvironment.terrainType;

    // Update place description
    updatePlaceDescription();
}



// ========================================
// GEOGRAPHIC KEYWORD TOOLTIP
// ========================================


// ========================================
// GEOGRAPHIC KEYWORD TOOLTIP
// ========================================

function initializeDistrictTooltips() {

    const tooltip =
        document.getElementById("districtTooltip");

    const categoryNames = {
        position: "Global Position",
        terrain: "Topography",
        climate: "Climate",
        ecology: "Ecology",
        settlement: "Human Settlements"
    };

    pieces.forEach((piece, index) => {

        piece.addEventListener("mouseenter", () => {

            if (isGeneratingCity) return;

            const keyword =
                activeGeographicKeywords[index];

            if (!keyword) return;

            const details =
                keywordDescriptions[keyword.id];

            if (!details) return;

            const relativeLevel =
                getKeywordRelativeLevel(keyword.score);

            // Display physical values when available

            
            const hasValue =
            Number.isFinite(keyword.rawValue) ||
            typeof keyword.rawValue === "string";

            let displayValue = "";

            if (hasValue) {

            if (typeof details.format === "function") {

                displayValue = details.format(keyword.rawValue);

            } else if (typeof keyword.rawValue === "number") {

                displayValue = keyword.rawValue.toLocaleString(
                    "en-US",
                    {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                    }
                );

            } else {

                displayValue = keyword.rawValue;
            }
            }

            const valueHTML = hasValue
            ? `
                <div class="keywordMainValue">
                    ${displayValue}
                </div>

                ${typeof details.format !== "function" &&
                typeof keyword.rawValue === "number"
                    ? `<div class="keywordValueUnit">
                        ${keyword.name} index
                    </div>`
                    : ""}
            `
            : "";


            // Display relative level and indicator

            const relativeHTML = relativeLevel
                ? `
                    <div class="tooltipRow">
                        <span>Relative level</span>
                        <span>${relativeLevel}</span>
                    </div>

                    <div class="keywordLevelTrack">
                        <div class="keywordLevelFill"
                            style="width: ${keyword.score}%">
                        </div>
                    </div>
                `
                : "";

            tooltip.innerHTML = `

                <div class="tooltipLabel">
                    ${categoryNames[keyword.category]} /
                    ${String(index + 1).padStart(2, "0")}
                </div>

                <div class="tooltipTitle">
                    ${keyword.name}
                </div>

                ${valueHTML}

                <div class="keywordDescription">
                    ${details.description}
                </div>

                ${relativeHTML ? `
                    <div class="keywordData">
                        ${relativeHTML}
                    </div>
                ` : ""}

                <div class="keywordAction">
                    ${details.action}
                </div>

            `;

            tooltip.style.display = "block";
        });


        piece.addEventListener("mousemove", event => {

            const padding = 12;

            const tooltipWidth = tooltip.offsetWidth;
            const tooltipHeight = tooltip.offsetHeight;

            const left = Math.min(
                event.clientX + 18,
                window.innerWidth - tooltipWidth - padding
            );

            const top = Math.min(
                event.clientY + 18,
                window.innerHeight - tooltipHeight - padding
            );

            tooltip.style.left =
                Math.max(padding, left) + "px";

            tooltip.style.top =
                Math.max(padding, top) + "px";
        });


        piece.addEventListener("mouseleave", () => {

            tooltip.style.display = "none";
        });
    });
}


// 6. Reference locations for API testing
function generateCoordinates() {
    if (!currentSettlement) {
        throw new Error("No settlement selected");
    }

    return {
        latitude: currentSettlement.latitude,
        longitude: currentSettlement.longitude
    };
}

// 7. Fetch historical climate data
async function fetchClimateData(latitude, longitude) {
    const url =
        "https://archive-api.open-meteo.com/v1/archive" +
        "?latitude=" + latitude +
        "&longitude=" + longitude +
        "&start_date=2015-01-01" +
        "&end_date=2024-12-31" +
        "&daily=temperature_2m_mean,precipitation_sum" +
        "&timezone=GMT" +
        "&models=era5";

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("Climate API request failed");
    }

    const data = await response.json();

    const temperatures = data.daily?.temperature_2m_mean;
    const precipitation = data.daily?.precipitation_sum;

    if (
        !Array.isArray(temperatures) ||
        !Array.isArray(precipitation)
    ) {
        throw new Error("Invalid climate data");
    }

    const validTemperatures = temperatures.filter(
        value => Number.isFinite(value)
    );

    const validPrecipitation = precipitation.filter(
        value => Number.isFinite(value)
    );

    if (
        validTemperatures.length === 0 ||
        validPrecipitation.length === 0
    ) {
        throw new Error("Climate data is empty");
    }

    const totalTemperature = validTemperatures.reduce(
        (sum, value) => sum + value,
        0
    );

    const totalPrecipitation = validPrecipitation.reduce(
        (sum, value) => sum + value,
        0
    );

    return {
        annualTemperature:
            totalTemperature / validTemperatures.length,

        annualPrecipitation:
            totalPrecipitation / 10
    };
}

// 8. Fetch nearby terrain elevations
async function fetchTerrainData(latitude, longitude) {
    const offsets = [-0.05, 0, 0.05];

    const latitudes = [];
    const longitudes = [];

    for (const latOffset of offsets) {
        for (const lonOffset of offsets) {
            latitudes.push(latitude + latOffset);
            longitudes.push(longitude + lonOffset);
        }
    }

    const url =
        "https://api.open-meteo.com/v1/elevation" +
        "?latitude=" + latitudes.join(",") +
        "&longitude=" + longitudes.join(",");

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("Terrain API request failed");
    }

    const data = await response.json();
    const elevations = data.elevation;

    if (
        !Array.isArray(elevations) ||
        elevations.length !== 9 ||
        !elevations.every(Number.isFinite)
    ) {
        throw new Error("Invalid terrain elevation data");
    }

    const minElevation = Math.min(...elevations);
    const maxElevation = Math.max(...elevations);
    const elevationRange = maxElevation - minElevation;

    let terrainType;

    if (elevationRange < 50) {
        terrainType = "Plains";
    } else if (elevationRange < 200) {
        terrainType = "Hills";
    } else {
        terrainType = "Mountains";
    }

    return {
        terrainType,
        minElevation,
        maxElevation,
        elevationRange,
        elevationSamples: elevations
    };
}


async function generateGeographicData() {

    if (!currentSettlement) {
        throw new Error("No settlement selected");
    }

    const settlement = currentSettlement;

    if (!hasCompleteGeographicData(settlement)) {
        throw new Error("Incomplete geographic data");
    }

    cityEnvironment = {

        name: settlement.name,
        country: settlement.country,

        latitude: settlement.latitude,
        longitude: settlement.longitude,

        population: settlement.population,
        elevation: settlement.elevation,

        annualTemperature: settlement.temperature,
        annualPrecipitation: settlement.precipitation,

        terrainType: settlement.terrain,

        minElevation: settlement.minElevation,
        maxElevation: settlement.maxElevation,
        elevationRange: settlement.elevationRange,

        elevationSamples: settlement.elevationSamples.map(
            value => Number.isFinite(value)
                ? value
                : settlement.elevationSamples[4]
        )
    };

    console.log(
        "Local Geographic Data:",
        cityEnvironment
    );
}



function generateRiver(ctx, width, height, elevationAt) {
    const seed = terrainSeed;

    function random(n) {
        const v = Math.sin(seed * 0.137 + n * 78.233) * 43758.5453;
        return v - Math.floor(v);
    }

    function clamp(v, a, b) {
        return Math.max(a, Math.min(b, v));
    }

    function mix(a, b, t) {
        return a + (b - a) * t;
    }

    // Some maps have no river
    if (random(99) > 0.65) return;

    const size = Math.min(width, height);

    // Choose a diagonal or vertical overall direction
    const mode = Math.floor(random(1) * 4);

    let start, end;

    if (mode === 0) {
        start = { x: width * (0.15 + random(2) * 0.35), y: -20 };
        end = { x: width * (0.5 + random(3) * 0.35), y: height + 20 };
    } else if (mode === 1) {
        start = { x: width * (0.55 + random(2) * 0.3), y: -20 };
        end = { x: width * (0.1 + random(3) * 0.35), y: height + 20 };
    } else if (mode === 2) {
        start = { x: -20, y: height * (0.1 + random(2) * 0.3) };
        end = { x: width * (0.55 + random(3) * 0.35), y: height + 20 };
    } else {
        start = { x: width * (0.2 + random(2) * 0.5), y: -20 };
        end = { x: width + 20, y: height * (0.55 + random(3) * 0.3) };
    }

    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const length = Math.hypot(dx, dy) || 1;

    const normalX = -dy / length;
    const normalY = dx / length;

    // Broad irregular meanders
    const phase1 = random(10) * Math.PI * 2;
    const phase2 = random(11) * Math.PI * 2;
    const phase3 = random(12) * Math.PI * 2;

    const amplitude1 = size * (0.14 + random(13) * 0.12);
    const amplitude2 = size * (0.05 + random(14) * 0.06);
    const amplitude3 = size * 0.02;

    const frequency1 = 1.5 + random(15) * 1.2;
    const frequency2 = 3.2 + random(16) * 1.8;

    const pointCount = 320;
    const points = [];

    for (let i = 0; i <= pointCount; i++) {
        const t = i / pointCount;

        // Fade meanders at the endpoints
        const envelope = Math.sin(Math.PI * t) * 0.85 + 0.15;

        const bend =
            Math.sin(t * Math.PI * 2 * frequency1 + phase1) * amplitude1 +
            Math.sin(t * Math.PI * 2 * frequency2 + phase2) * amplitude2 +
            Math.sin(t * Math.PI * 2 * 7.3 + phase3) * amplitude3;

        let x = mix(start.x, end.x, t) + normalX * bend * envelope;
        let y = mix(start.y, end.y, t) + normalY * bend * envelope;

        // Gently bias the path toward lower elevations
        // without removing its large meanders
        if (i > 0 && i < pointCount) {
            let bestX = x;
            let bestY = y;
            let bestScore = Infinity;

            for (let j = -3; j <= 3; j++) {
                const offset = j * 5;

                const testX = x + normalX * offset;
                const testY = y + normalY * offset;

                const elevation = elevationAt(
                    clamp(testX, 0, width),
                    clamp(testY, 0, height)
                );

                const score = elevation + Math.abs(offset) * 0.004;

                if (score < bestScore) {
                    bestScore = score;
                    bestX = testX;
                    bestY = testY;
                }
            }

            x = mix(x, bestX, 0.3);
            y = mix(y, bestY, 0.3);
        }

        points.push({ x, y });
    }

    // Smooth centerline
    for (let pass = 0; pass < 5; pass++) {
        const copy = points.map(p => ({ ...p }));

        for (let i = 1; i < points.length - 1; i++) {
            points[i].x =
                (copy[i - 1].x + copy[i].x * 2 + copy[i + 1].x) / 4;

            points[i].y =
                (copy[i - 1].y + copy[i].y * 2 + copy[i + 1].y) / 4;
        }
    }

    // Estimate terrain slope and river curvature
    const river = points.map((p, i) => {
        const prev = points[Math.max(0, i - 3)];
        const next = points[Math.min(points.length - 1, i + 3)];

        const tangentX = next.x - prev.x;
        const tangentY = next.y - prev.y;
        const tangentLength = Math.hypot(tangentX, tangentY) || 1;

        const nx = -tangentY / tangentLength;
        const ny = tangentX / tangentLength;

        const d = 15;

        const sx = (
            elevationAt(clamp(p.x + d, 0, width), clamp(p.y, 0, height)) -
            elevationAt(clamp(p.x - d, 0, width), clamp(p.y, 0, height))
        ) / (2 * d);

        const sy = (
            elevationAt(clamp(p.x, 0, width), clamp(p.y + d, 0, height)) -
            elevationAt(clamp(p.x, 0, width), clamp(p.y - d, 0, height))
        ) / (2 * d);

        const slope = Math.hypot(sx, sy);

        const a = points[Math.max(0, i - 12)];
        const b = points[Math.min(points.length - 1, i + 12)];

        const angleA = Math.atan2(p.y - a.y, p.x - a.x);
        const angleB = Math.atan2(b.y - p.y, b.x - p.x);

        const curvature = Math.abs(
            Math.atan2(
                Math.sin(angleB - angleA),
                Math.cos(angleB - angleA)
            )
        );

        return { ...p, nx, ny, slope, curvature, width: 7 };
    });

    // Normalize slope using this river's own terrain
    const slopes = river.map(p => p.slope).sort((a, b) => a - b);

    const lowSlope = slopes[Math.floor(slopes.length * 0.15)];
    const highSlope = slopes[Math.floor(slopes.length * 0.85)];
    const range = Math.max(0.00001, highSlope - lowSlope);

    // Strong variation in width
    for (let i = 0; i < river.length; i++) {
        const p = river[i];
        const t = i / (river.length - 1);

        const flatness = 1 - clamp(
            (p.slope - lowSlope) / range,
            0,
            1
        );

        const bend = clamp(p.curvature / 0.45, 0, 1);

        // Wide, localized expansions
        const expansion =
            Math.pow(Math.max(0, Math.sin(t * Math.PI * 7 + phase2)), 4) *
            (7 + random(40) * 9);

        let riverWidth =
            7 +
            flatness * 14 +
            bend * 13 +
            expansion;

        // Additional slow width rhythm
        riverWidth *=
            0.85 + 0.3 * Math.sin(t * Math.PI * 4 + phase3);

        p.width = clamp(riverWidth, 10, 25);
    }

    // Smooth width transitions
    for (let pass = 0; pass < 12; pass++) {
        const copy = river.map(p => p.width);

        for (let i = 1; i < river.length - 1; i++) {
            river[i].width =
                (copy[i - 1] + copy[i] * 2 + copy[i + 1]) / 4;
        }
    }

    // Draw one solid gray-blue river ribbon
    ctx.save();
    ctx.beginPath();

    for (let i = 0; i < river.length; i++) {
        const p = river[i];
        const half = p.width / 2;

        const x = p.x + p.nx * half;
        const y = p.y + p.ny * half;

        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    }

    for (let i = river.length - 1; i >= 0; i--) {
        const p = river[i];
        const half = p.width / 2;

        ctx.lineTo(
            p.x - p.nx * half,
            p.y - p.ny * half
        );
    }

    ctx.closePath();
    ctx.fillStyle = "rgba(48, 54, 89, 0.6)";
    ctx.fill();
    ctx.restore();
}

function generateTerrainBackground() {
    if (!cityEnvironment) return;

    const width = map.clientWidth;
    const height = map.clientHeight;

    if (width === 0 || height === 0) return;

    const dpr = window.devicePixelRatio || 1;

    terrainCanvas.width = Math.round(width * dpr);
    terrainCanvas.height = Math.round(height * dpr);

    terrainCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    terrainCtx.clearRect(0, 0, width, height);

    const terrainType = cityEnvironment.terrainType;

    // Terrain intensity depends on geographic classification
    const settings = {
        Plains: {
            strength: 0.35,
            scale: 0.75
        },
        Hills: {
            strength: 0.65,
            scale: 1.0
        },
        Mountains: {
            strength: 1.0,
            scale: 1.25
        }
    };

    const setting = settings[terrainType] || settings.Hills;

    // Smooth interpolation
    function smoothstep(t) {
        return t * t * (3 - 2 * t);
    }

    // Deterministic pseudo-random values
    function hash(x, y, seed) {
        const value = Math.sin(
            x * 127.1 +
            y * 311.7 +
            seed * 74.7
        ) * 43758.5453;

        return value - Math.floor(value);
    }

    // Smooth 2D noise
    function noise(x, y, seed) {
        const x0 = Math.floor(x);
        const y0 = Math.floor(y);

        const fx = smoothstep(x - x0);
        const fy = smoothstep(y - y0);

        const a = hash(x0, y0, seed);
        const b = hash(x0 + 1, y0, seed);
        const c = hash(x0, y0 + 1, seed);
        const d = hash(x0 + 1, y0 + 1, seed);

        const top = a + (b - a) * fx;
        const bottom = c + (d - c) * fx;

        return top + (bottom - top) * fy;
    }

    // Create an elevation field with several spatial scales
    function elevationAt(x, y) {
        const nx = x / width;
        const ny = y / height;

        const broad = noise(
            nx * 3.2,
            ny * 3.2,
            terrainSeed + 11
        );
        
        const medium = noise(
            nx * 8.0,
            ny * 8.0,
            terrainSeed + 23
        );
        
        const fine = noise(
            nx * 20.0,
            ny * 20.0,
            terrainSeed + 37
        );

        let elevation =
            broad * 0.58 +
            medium * 0.30 +
            fine * 0.12;

        // District positions influence the local landscape
        let districtInfluence = 0;

        for (const district of districts) {
            const dx = nx - district.x / 100;
            const dy = ny - district.y / 100;

            const distanceSquared = dx * dx + dy * dy;

            const influence = Math.exp(
                -distanceSquared / 0.018
            );

            districtInfluence = Math.max(
                districtInfluence,
                influence
            );
        }

        elevation += districtInfluence * 0.10;

        return Math.min(1, Math.max(0, elevation));
    }

    // Render continuous grayscale elevation bands
 
    // Render fragmented grayscale terrain
    const cellSize = 10;

    const terrainSettings = {
        Plains: {
            contrast: 0.65,
            density: 0.80,
            darkness: 0.50
        },
        Hills: {
            contrast: 1.0,
            density: 0.80,
            darkness: 0.65
        },
        Mountains: {
            contrast: 1.3,
            density: 0.80,
            darkness: 0.80
        }
    };

    const visual = terrainSettings[terrainType] ||
        terrainSettings.Hills;

    for (let y = 0; y < height; y += cellSize) {
        for (let x = 0; x < width; x += cellSize) {

            // Read the continuous virtual elevation field
            let elevation = elevationAt(
                x + cellSize / 2,
                y + cellSize / 2
            );

            elevation =
                0.5 + (elevation - 0.5) * visual.contrast;

            // Low elevations remain mostly white
            const normalized = Math.max(
                0,
                Math.min(1, (elevation - 0.22) / 0.42)
            );

            const density =
                normalized * visual.density;

            // Stable random variation within each terrain seed
            const randomValue = hash(
                Math.floor(x / cellSize),
                Math.floor(y / cellSize),
                terrainSeed + 101
            );

            if (randomValue > density) continue;

            // Darker fragments at higher elevations
            
            
            const elevationLevel = Math.min(
                5,
                Math.floor(normalized * 6)
            );

            // Six grayscale elevation levels
            const grayLevels = [
                230,
                210,
                190,
                170,
                150,
                130
            ];

            const grayVariation =
                (hash(x, y, terrainSeed + 202) - 0.5) * 8;

            const gray = Math.max(
                100,
                Math.min(
                    248,
                    grayLevels[elevationLevel] + grayVariation
                )
            );

            // const baseGray =
            //     242 - normalized * 115 * visual.darkness;

            // const grayVariation =
            //     (hash(x, y, terrainSeed + 202) - 0.5) * 35;

            // const gray = Math.max(
            //     100,
            //     Math.min(248, baseGray + grayVariation)
            // );

            // Irregular polygon dimensions
            const sizeVariation = hash(
                x,
                y,
                terrainSeed + 303
            );

            const size = cellSize * (
                1.05 + sizeVariation * 0.75
            );

            const offsetX =
                (hash(x, y, terrainSeed + 404) - 0.5) *
                cellSize * 0.4;

            const offsetY =
                (hash(x, y, terrainSeed + 505) - 0.5) *
                cellSize * 0.4;

            terrainCtx.fillStyle =
                `rgb(${gray}, ${gray}, ${gray})`;

            terrainCtx.beginPath();

            const sides = 5 +
                Math.floor(
                    hash(x, y, terrainSeed + 606) * 3
                );

            for (let i = 0; i < sides; i++) {
                const angle =
                    i / sides * Math.PI * 2;

                const radius =
                    size * (
                        0.42 +
                        hash(
                            x + i * 7,
                            y + i * 11,
                            terrainSeed + 707
                        ) * 0.22
                    );

                const px =
                    x + offsetX +
                    Math.cos(angle) * radius;

                const py =
                    y + offsetY +
                    Math.sin(angle) * radius;

                if (i === 0) {
                    terrainCtx.moveTo(px, py);
                } else {
                    terrainCtx.lineTo(px, py);
                }
            }

            terrainCtx.closePath();
            terrainCtx.fill();
        }
    }

    // // Keep the existing river
    generateRiver(terrainCtx, width, height, elevationAt);

    console.log(
        "Terrain background generated:",
        terrainType
    );
}

function makeConnections() {

    connections = [];

    const possibleConnections = [];

    // 1. Calculate gravity for all 36 district pairs
    for (let i = 0; i < districts.length; i++) {
        for (let j = i + 1; j < districts.length; j++) {

            const gravity = calculateGravity(
                districts[i],
                districts[j]
            );

            possibleConnections.push({
                a: i,
                b: j,
                gravity: gravity,
                count: 0
            });
        }
    }

    // 2. Weighted random selection
    // The same pair can be selected multiple times
    for (let i = 0; i < lines.length; i++) {

        // Soften extreme differences between gravity values
        const weights = possibleConnections.map(connection =>
            Math.sqrt(connection.gravity)
        );

        const totalWeight = weights.reduce(
            (sum, weight) => sum + weight,
            0
        );

        let randomValue = Math.random() * totalWeight;
        let selectedIndex = weights.length - 1;

        for (let j = 0; j < weights.length; j++) {

            randomValue -= weights[j];

            if (randomValue <= 0) {
                selectedIndex = j;
                break;
            }
        }

        const selected = possibleConnections[selectedIndex];

        selected.count++;

        connections.push([
            selected.a,
            selected.b
        ]);
    }

    // 3. Show how many lines each pair received
    console.table(
        possibleConnections
            .filter(connection => connection.count > 0)
            .sort((a, b) => b.count - a.count)
            .map(connection => ({
                From: districts[connection.a].name,
                To: districts[connection.b].name,
                Gravity: connection.gravity.toFixed(2),
                Lines: connection.count
            }))
    );

    console.log("Total Lines:", connections.length);
}

// 11. Update line positions and number labels
function updateLines() {

    const mapRect = map.getBoundingClientRect();

    for (let i = 0; i < pieces.length; i++) {

        const rect =
            pieces[i].getBoundingClientRect();

        const x =
            rect.right - mapRect.left + 8;

        const y =
            rect.top - mapRect.top - 10;

        pieces[i].numberLabel.style.left =
            x + "px";

        pieces[i].numberLabel.style.top =
            y + "px";
    }

    requestAnimationFrame(updateLines);
}

// 12. Toggle frames
function toggleFrames() {
    map.classList.toggle("showFrames");
}


 // ========================================
 // GEOGRAPHIC KEYWORDS
 // ========================================

 const keywordDefinitions = [
    { id: "illumination", name: "Illumination", category: "position" },
    { id: "daylight", name: "Daylight", category: "position" },
    { id: "seasonality", name: "Seasonality", category: "position" },
    { id: "polarity", name: "Polarity", category: "position" },
    { id: "solarPhase", name: "Solar Phase", category: "position" },

    { id: "convergence", name: "Convergence", category: "terrain" },
    { id: "dispersion", name: "Dispersion", category: "terrain" },
    { id: "barrier", name: "Barrier", category: "terrain" },
    { id: "continuity", name: "Continuity", category: "terrain" },
    { id: "fragmentation", name: "Fragmentation", category: "terrain" },
    { id: "relief", name: "Relief", category: "terrain" },
    { id: "rarefaction", name: "Rarefaction", category: "terrain" },
    { id: "directionality", name: "Directionality", category: "terrain" },

    { id: "moisture", name: "Moisture", category: "climate" },
    { id: "aridity", name: "Aridity", category: "climate" },
    { id: "warmth", name: "Warmth", category: "climate" },
    { id: "evaporation", name: "Evaporation", category: "climate" },

    { id: "growth", name: "Growth", category: "ecology" },
    { id: "accumulation", name: "Accumulation", category: "ecology" },

    { id: "aggregation", name: "Aggregation", category: "settlement" },
    { id: "settlementScale", name: "Settlement Scale", category: "settlement" }
];

// ========================================
// GEOGRAPHIC KEYWORD DESCRIPTIONS
// ========================================

const keywordDescriptions = {

    illumination: {
        description: "The potential solar radiation received by a place throughout the year.",
        action: "Explore a place with similar potential solar radiation.",
        format: v => v.toFixed(1) + " MJ/m²/day"
    },

    daylight: {
        description: "The duration of daylight at this location on the current date.",
        action: "Explore a place with a similar length of daylight.",
        format: v => {
            const minutes = Math.round(v * 60);
            return Math.floor(minutes / 60)
                + "h " + minutes % 60 + "m";
        }
    },

    seasonality: {
        description: "The variation in daylight length between summer and winter.",
        action: "Explore a place with similar seasonal changes in daylight.",
        format: v => v.toFixed(1) + " hours"
    },

    polarity: {
        description: "The position of a place relative to the equator and the poles.",
        action: "Explore a place at a similar absolute latitude.",
        format: v => v.toFixed(2) + "°"
    },

    solarPhase: {
        description: "The position of a place within the Earth's daily solar cycle.",
        action: "Explore a place with a similar local solar time.",
        format: v => (v >= 0 ? "+" : "") 
            + v.toFixed(2) + " h"
    },

    convergence: {
        description: "The tendency of the surrounding terrain to descend toward a central point.",
        action: "Explore a place with a similar degree of terrain convergence.",
        format: v => v.toFixed(1) + " m"
    },

    dispersion: {
        description: "The tendency of terrain to descend outward from a central point.",
        action: "Explore a place with a similar degree of terrain dispersion.",
        format: v => v.toFixed(1) + " m"
    },

    barrier: {
        description: "The potential for steep terrain to form natural barriers.",
        action: "Explore a place with similar topographic barriers.",
        format: v => v.toFixed(2) + "% gradient"
    },

    continuity: {
        description: "The degree to which the surrounding terrain remains smooth and continuous.",
        action: "Explore a place with a similar degree of terrain continuity."
    },

    fragmentation: {
        description: "The degree of irregularity and variation in the surrounding terrain.",
        action: "Explore a place with similarly fragmented terrain."
    },

    relief: {
        description: "The difference between the highest and lowest sampled elevations around a place.",
        action: "Explore a place with a similar range of elevation.",
        format: v => v.toFixed(0) + " m"
    },

    rarefaction: {
        description: "The estimated reduction in air density associated with elevation.",
        action: "Explore a place with a similar degree of atmospheric rarefaction.",
        format: v => (v * 100).toFixed(2) + "%"
    },

    directionality: {
        description: "The degree to which terrain gradients differ between the east-west and north-south directions.",
        action: "Explore a place with similar terrain directionality."
    },

    moisture: {
        description: "The estimated wetness of the local climate based on temperature and precipitation.",
        action: "Explore a place with a similar degree of climatic moisture."
    },

    aridity: {
        description: "The estimated degree of dryness in the local climate.",
        action: "Explore a place with a similar degree of aridity."
    },

    warmth: {
        description: "The overall warmth of a place based on its annual average temperature.",
        action: "Explore a place with a similar annual temperature.",
        format: v => v.toFixed(1) + " °C"
    },

    evaporation: {
        description: "The potential for evaporation based on temperature and solar radiation.",
        action: "Explore a place with similar evaporation potential."
    },

    growth: {
        description: "The potential for plant growth based on temperature, precipitation and solar radiation.",
        action: "Explore a place with similar environmental conditions for growth."
    },

    accumulation: {
        description: "The potential for water to accumulate based on rainfall and terrain convergence.",
        action: "Explore a place with similar water accumulation potential."
    },

    aggregation: {
        description: "The scale of human aggregation within a settlement.",
        action: "Explore a place with a similar population size.",
        format: v => Math.round(
            Math.pow(10, v)
        ).toLocaleString("en-US") + " people"
    },

    settlementScale: {
        description: "The population-based classification of a human settlement.",
        action: "Explore another settlement of the same scale.",
        format: v => v
    }
};

// ========================================
// KEYWORD RELATIVE LEVEL
// ========================================

function getKeywordRelativeLevel(score) {

    if (!Number.isFinite(score)) return null;

    if (score < 20) return "Very Low";

    if (score < 40) return "Low";

    if (score < 60) return "Moderate";

    if (score < 80) return "High";

    return "Very High";
}

// ========================================
// BASIC MATH
// ========================================

function keywordClamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
}

function keywordMean(values) {
    return values.reduce((sum, value) => sum + value, 0)
        / values.length;
}

function keywordRadians(degrees) {
    return degrees * Math.PI / 180;
}


// ========================================
// SETTLEMENT CLASSIFICATION
// ========================================

function getSettlementScale(population) {

    if (population < 5000) return "Village";
    if (population < 20000) return "Small Town";
    if (population < 50000) return "Town";
    if (population < 100000) return "Very Small City";
    if (population < 250000) return "Small City";
    if (population < 1000000) return "Medium-sized City";
    if (population < 5000000) return "Large City";
    if (population < 10000000) return "Metropolis";

    return "Megacity";
}


// ========================================
// SOLAR AND DAYLIGHT CALCULATIONS
// ========================================

function getSolarDeclination(dayOfYear) {

    return keywordRadians(23.44) *
        Math.sin(
            2 * Math.PI * (dayOfYear - 81) / 365
        );
}

function calculateSunsetAngle(latitude, dayOfYear) {

    const lat = keywordRadians(
        keywordClamp(latitude, -89.999, 89.999)
    );

    const declination = getSolarDeclination(dayOfYear);

    const value =
        -Math.tan(lat) * Math.tan(declination);

    return Math.acos(
        keywordClamp(value, -1, 1)
    );
}

function calculateDaylight(latitude, dayOfYear) {

    const sunsetAngle =
        calculateSunsetAngle(latitude, dayOfYear);

    return 24 * sunsetAngle / Math.PI;
}

function calculateSolarRadiation(latitude, dayOfYear) {

    const lat = keywordRadians(latitude);

    const declination =
        getSolarDeclination(dayOfYear);

    const sunsetAngle =
        calculateSunsetAngle(latitude, dayOfYear);

    const earthSunFactor =
        1 + 0.033 *
        Math.cos(2 * Math.PI * dayOfYear / 365);

    const radiation =
        (24 * 60 / Math.PI) *
        0.082 *
        earthSunFactor *
        (
            sunsetAngle *
            Math.sin(lat) *
            Math.sin(declination)
            +
            Math.cos(lat) *
            Math.cos(declination) *
            Math.sin(sunsetAngle)
        );

    return Math.max(0, radiation);
}

function calculateAnnualIllumination(latitude) {

    let total = 0;

    for (let day = 1; day <= 365; day++) {

        total += calculateSolarRadiation(
            latitude,
            day
        );
    }

    return total / 365;
}


// ========================================
// TERRAIN ANALYSIS
// ========================================

function calculateKeywordTerrain(settlement) {

    const samples = settlement.elevationSamples;
    const center = samples[4];

    const surrounding = samples.filter(
        (value, index) =>
            index !== 4 && Number.isFinite(value)
    );

    const surroundingMean =
        keywordMean(surrounding);

    const convergence = Math.max(
        0,
        surroundingMean - center
    );

    const dispersion = Math.max(
        0,
        center - surroundingMean
    );

    const horizontalSlopes = [];
    const verticalSlopes = [];
    const curvatureValues = [];

    // Approximate real sampling distances in meters

    const verticalDistance = 5550;

    const horizontalDistance = Math.max(
        1,
        5550 * Math.cos(
            keywordRadians(settlement.latitude)
        )
    );

    // Horizontal and vertical terrain gradients

    for (let row = 0; row < 3; row++) {

        for (let col = 0; col < 3; col++) {

            const index = row * 3 + col;

            if (!Number.isFinite(samples[index])) {
                continue;
            }

            if (
                col < 2 &&
                Number.isFinite(samples[index + 1])
            ) {

                horizontalSlopes.push(
                    Math.abs(
                        samples[index + 1] - samples[index]
                    ) / horizontalDistance
                );
            }

            if (
                row < 2 &&
                Number.isFinite(samples[index + 3])
            ) {

                verticalSlopes.push(
                    Math.abs(
                        samples[index + 3] - samples[index]
                    ) / verticalDistance
                );
            }
        }
    }

    // Changes in slope along rows and columns

    for (let i = 0; i < 3; i++) {

        const row = samples.slice(i * 3, i * 3 + 3);

        const col = [
            samples[i],
            samples[i + 3],
            samples[i + 6]
        ];

        if (row.every(Number.isFinite)) {

            curvatureValues.push(
                Math.abs(row[0] - 2 * row[1] + row[2])
                / horizontalDistance
            );
        }

        if (col.every(Number.isFinite)) {

            curvatureValues.push(
                Math.abs(col[0] - 2 * col[1] + col[2])
                / verticalDistance
            );
        }
    }

    const slopes = [
        ...horizontalSlopes,
        ...verticalSlopes
    ];

    const meanSlope = slopes.length
        ? keywordMean(slopes)
        : null;

    const meanHorizontal = horizontalSlopes.length
        ? keywordMean(horizontalSlopes)
        : null;

    const meanVertical = verticalSlopes.length
        ? keywordMean(verticalSlopes)
        : null;

    return {

        convergence,
        dispersion,

        barrier: slopes.length
            ? Math.max(...slopes) * 100
            : null,

        continuity: meanSlope !== null
            ? 100 / (1 + meanSlope * 100)
            : null,

        fragmentation: curvatureValues.length
            ? keywordMean(curvatureValues) * 100
            : null,

        relief: settlement.elevationRange,

        directionality:
            meanHorizontal !== null &&
            meanVertical !== null
                ? Math.abs(meanHorizontal - meanVertical)
                    / Math.max(
                        0.000001,
                        meanHorizontal + meanVertical
                    ) * 100
                : null
    };
}


// ========================================
// CALCULATE ALL 21 KEYWORDS

function calculateGeographicKeywords(settlement) {

    if (!hasCompleteGeographicData(settlement)) {
        return null;
    }

    const latitude = settlement.latitude;
    const longitude = settlement.longitude;
    const elevation = settlement.elevation;
    const temperature = settlement.temperature;
    const precipitation = settlement.precipitation;
    const population = settlement.population;

    const now = new Date();

    const dayOfYear = Math.floor(
        (
            Date.UTC(
                now.getUTCFullYear(),
                now.getUTCMonth(),
                now.getUTCDate()
            )
            -
            Date.UTC(now.getUTCFullYear(), 0, 1)
        ) / 86400000
    ) + 1;

    // 1. Global position

    const illumination =
        calculateAnnualIllumination(latitude);

    const daylight =
        calculateDaylight(latitude, dayOfYear);

    const juneDaylight =
        calculateDaylight(latitude, 172);

    const decemberDaylight =
        calculateDaylight(latitude, 355);

    const seasonality = Math.abs(
        juneDaylight - decemberDaylight
    );

    const polarity = Math.abs(latitude);

    const solarPhase = longitude / 15;


    // 2. Natural terrain

    const terrain =
        calculateKeywordTerrain(settlement);

    // Standard atmosphere approximation

    const relativeDensity = Math.pow(
        Math.max(
            0.01,
            1 - 0.0065 * elevation / 288.15
        ),
        4.25588
    );

    const rarefaction = 1 - relativeDensity;


    // 3. Climate proxies

    // De Martonne annual moisture index

    const moisture =
        precipitation / Math.max(1, temperature + 10);

    // Simplified potential evaporation proxy
    // Not measured evapotranspiration

    const evaporation =
        illumination * Math.max(0, temperature + 5);

    // Estimated annual evaporation equivalent

    const estimatedEvaporation =
        Math.max(1, evaporation * 1.5);

    const aridity =
        estimatedEvaporation /
        Math.max(1, precipitation);

    const warmth = temperature;


    // 4. Ecological proxies

    const temperatureFactor = Math.exp(
        -Math.pow((temperature - 22) / 18, 2)
    );

    const waterFactor =
        1 - Math.exp(-precipitation / 700);

    const lightFactor =
        keywordClamp(illumination / 35, 0, 1);

    const growth =
        temperatureFactor *
        waterFactor *
        lightFactor *
        100;

    const accumulation =
        precipitation *
        Math.log1p(terrain.convergence);


    // 5. Human settlements

    const aggregation = Math.log10(population);

    const settlementScale =
        getSettlementScale(population);


    // Return all 21 keyword values

    return {

        illumination,
        daylight,
        seasonality,
        polarity,
        solarPhase,

        convergence: terrain.convergence,
        dispersion: terrain.dispersion,
        barrier: terrain.barrier,
        continuity: terrain.continuity,
        fragmentation: terrain.fragmentation,
        relief: terrain.relief,
        rarefaction,
        directionality: terrain.directionality,

        moisture,
        aridity,
        warmth,
        evaporation,

        growth,
        accumulation,

        aggregation,
        settlementScale
    };
}


// ========================================
// GEOGRAPHIC KEYWORD DATABASE
// ========================================

const geographicKeywordDatabase = new Map();

const keywordDistributions = {};

let keywordDatabaseReady = false;

// BUILD KEYWORD DATABASE
// ========================================

async function buildGeographicKeywordDatabase() {

    keywordDatabaseReady = false;

    geographicKeywordDatabase.clear();

    const startTime = performance.now();

    const eligible = settlements.filter(
        hasCompleteGeographicData
    );

    const numericKeywords = keywordDefinitions.filter(
        keyword => keyword.id !== "settlementScale"
    );

    numericKeywords.forEach(keyword => {
        keywordDistributions[keyword.id] = [];
    });

    const batchSize = 1000;

    let failed = 0;

    for (
        let start = 0;
        start < eligible.length;
        start += batchSize
    ) {

        const end = Math.min(
            start + batchSize,
            eligible.length
        );

        for (let i = start; i < end; i++) {

            const settlement = eligible[i];

            const values =
                calculateGeographicKeywords(settlement);

            if (!values) {
                failed++;
                continue;
            }

            geographicKeywordDatabase.set(
                settlement.id,
                values
            );

            numericKeywords.forEach(keyword => {

                const value = values[keyword.id];

                if (Number.isFinite(value)) {

                    keywordDistributions[
                        keyword.id
                    ].push(value);
                }
            });
        }

        // Allow the browser to remain responsive

        await new Promise(resolve =>
            setTimeout(resolve, 0)
        );
    }

    // Sort every keyword distribution

    numericKeywords.forEach(keyword => {

        keywordDistributions[keyword.id].sort(
            (a, b) => a - b
        );
    });

    keywordDatabaseReady = true;

    console.log("Keyword database ready");

    console.log(
        "Processed settlements:",
        geographicKeywordDatabase.size
    );

    console.log("Failed:", failed);

    console.log(
        "Calculation time:",
        ((performance.now() - startTime) / 1000)
            .toFixed(2) + " seconds"
    );
}
// ========================================
// PERCENTILE NORMALIZATION
// ========================================

function getKeywordPercentile(keywordId, value) {

    const distribution =
        keywordDistributions[keywordId];

    if (
        !distribution ||
        distribution.length === 0 ||
        !Number.isFinite(value)
    ) {
        return null;
    }

    // Find first value greater than or equal to target

    let low = 0;
    let high = distribution.length;

    while (low < high) {

        const mid = Math.floor((low + high) / 2);

        if (distribution[mid] < value) {
            low = mid + 1;
        } else {
            high = mid;
        }
    }

    const lowerRank = low;

    // Find first value greater than target

    low = 0;
    high = distribution.length;

    while (low < high) {

        const mid = Math.floor((low + high) / 2);

        if (distribution[mid] <= value) {
            low = mid + 1;
        } else {
            high = mid;
        }
    }

    const upperRank = low;

    // Use average rank for identical values

    return (
        (lowerRank + upperRank) /
        (2 * distribution.length)
    ) * 100;
}

// ========================================
// GET SETTLEMENT KEYWORD SCORES
// ========================================

function getSettlementKeywordScores(settlement) {

    if (!keywordDatabaseReady || !settlement) {
        return [];
    }

    const values = geographicKeywordDatabase.get(
        settlement.id
    );

    if (!values) return [];

    return keywordDefinitions.map(keyword => {

        const value = values[keyword.id];

        return {

            id: keyword.id,

            name: keyword.name,

            category: keyword.category,

            rawValue: value,

            score:
                keyword.id === "settlementScale"
                    ? null
                    : getKeywordPercentile(
                        keyword.id,
                        value
                    )
        };
    });
}

// ========================================
// SELECT NINE GEOGRAPHIC KEYWORDS
// ========================================

function selectGeographicKeywords(
    settlement,
    previousKeywordId = null
) {

    const allKeywords =
        getSettlementKeywordScores(settlement);

    if (!allKeywords.length) {
        return [];
    }

    // Exclude invalid or inapplicable keywords

    const positiveOnlyKeywords = [
        "convergence",
        "dispersion",
        "accumulation"
    ];

    const available = allKeywords.filter(keyword => {

        if (keyword.id === "settlementScale") {

            return typeof keyword.rawValue === "string";
        }

        if (!Number.isFinite(keyword.score)) {
            return false;
        }

        if (
            positiveOnlyKeywords.includes(keyword.id)
            && keyword.rawValue <= 0
        ) {
            return false;
        }

        return true;
    });

    const selected = [];
    const selectedIds = new Set();

    const categoryCounts = {};


    // Add one keyword without duplication

    function addKeyword(keyword, source) {

        if (!keyword) return false;

        if (selectedIds.has(keyword.id)) {
            return false;
        }

        selected.push({
            ...keyword,
            source
        });

        selectedIds.add(keyword.id);

        categoryCounts[keyword.category] =
            (categoryCounts[keyword.category] || 0) + 1;

        return true;
    }


    // 1. Preserve the previous keyword

    if (previousKeywordId) {

        const previous = allKeywords.find(
            keyword => keyword.id === previousKeywordId
        );

        if (previous) {

            addKeyword(previous, "previous");
        }
    }


    // 2. Select representative keywords

    const representativeTarget = 6;

    const ranked = available
        .filter(keyword =>
            Number.isFinite(keyword.score)
        )
        .sort((a, b) => b.score - a.score);


    // First pass: encourage category diversity

    for (const keyword of ranked) {

        if (selected.length >= representativeTarget) {
            break;
        }

        if (
            (categoryCounts[keyword.category] || 0) >= 2
        ) {
            continue;
        }

        addKeyword(keyword, "representative");
    }


    // Second pass: fill remaining representative slots

    for (const keyword of ranked) {

        if (selected.length >= representativeTarget) {
            break;
        }

        addKeyword(keyword, "representative");
    }


    // 3. Select random keywords

    const randomPool = available.filter(
        keyword => !selectedIds.has(keyword.id)
    );

    while (
        selected.length < 9 &&
        randomPool.length > 0
    ) {

        const randomIndex = Math.floor(
            Math.random() * randomPool.length
        );

        const keyword = randomPool.splice(
            randomIndex,
            1
        )[0];

        addKeyword(keyword, "random");
    }


    // 4. Shuffle the final nine keywords

    for (let i = selected.length - 1; i > 0; i--) {

        const j = Math.floor(
            Math.random() * (i + 1)
        );

        [selected[i], selected[j]] =
            [selected[j], selected[i]];
    }

    return selected;
}

// ========================================
// ACTIVE GEOGRAPHIC KEYWORDS
// ========================================

let activeGeographicKeywords = [];

function updateGeographicKeywordPieces(
    previousKeywordId = null
) {

    if (!keywordDatabaseReady || !currentSettlement) {
        return;
    }

    activeGeographicKeywords =
        selectGeographicKeywords(
            currentSettlement,
            previousKeywordId
        );

    if (activeGeographicKeywords.length !== pieces.length) {
        console.error("Keyword count does not match pieces");
        return;
    }

    pieces.forEach((piece, index) => {

        const keyword = activeGeographicKeywords[index];

        piece.dataset.keywordId = keyword.id;

        piece.alt = keyword.name;
    });

    console.log("Active geographic keywords:");

    console.table(activeGeographicKeywords);
}

// ========================================
// FIND SIMILAR SETTLEMENT BY KEYWORD
// ========================================

function findSimilarSettlementByKeyword(keywordId) {

    if (!keywordDatabaseReady || !currentSettlement) {
        return null;
    }

    const currentValues =
        geographicKeywordDatabase.get(currentSettlement.id);

    if (!currentValues) return null;

    const targetValue = currentValues[keywordId];

    const visitedIds = new Set(
        journeyHistory.map(step => step.id)
    );

    const candidates = [];

    for (const settlement of settlements) {

        // Exclude current and previously visited places

        if (
            settlement.id === currentSettlement.id ||
            visitedIds.has(settlement.id)
        ) {
            continue;
        }

        const values =
            geographicKeywordDatabase.get(settlement.id);

        if (!values) continue;

        const candidateValue = values[keywordId];

        let distance;

        // Categorical matching

        if (keywordId === "settlementScale") {

            if (candidateValue !== targetValue) {
                continue;
            }

            distance = 0;

        } else {

            // Numerical matching

            if (
                !Number.isFinite(targetValue) ||
                !Number.isFinite(candidateValue)
            ) {
                continue;
            }

            if (
                ["convergence", "dispersion", "accumulation"]
                    .includes(keywordId) &&
                candidateValue <= 0
            ) {
                continue;
            }

            distance = Math.abs(
                candidateValue - targetValue
            );

            // Solar phase wraps around 24 hours

            if (keywordId === "solarPhase") {

                distance = distance % 24;

                distance = Math.min(
                    distance,
                    24 - distance
                );
            }
        }

        candidates.push({
            settlement,
            value: candidateValue,
            distance
        });
    }

    if (!candidates.length) {
        return null;
    }

    // Randomize ties before sorting

    for (let i = candidates.length - 1; i > 0; i--) {

        const j = Math.floor(Math.random() * (i + 1));

        [candidates[i], candidates[j]] =
            [candidates[j], candidates[i]];
    }

    candidates.sort(
        (a, b) => a.distance - b.distance
    );

    const matchPool = candidates.slice(0, 30);

    const selected = matchPool[
        Math.floor(Math.random() * matchPool.length)
    ];

    console.log("Selected keyword:", keywordId);
    console.log("Original value:", targetValue);
    console.log("Destination value:", selected.value);
    console.log("Match distance:", selected.distance);

    console.log(
        "Destination:",
        selected.settlement.name,
        selected.settlement.country
    );

    return selected;
}

// ========================================
// TRAVEL THROUGH GEOGRAPHIC KEYWORD
// ========================================

async function travelByKeyword(keywordId) {

    if (
        isGeneratingCity ||
        journeyCompleted ||
        !keywordDatabaseReady
    ) {
        return;
    }

    const keyword = activeGeographicKeywords.find(
        item => item.id === keywordId
    );

    if (!keyword) return;

    const origin = currentSettlement;

    const match =
        findSimilarSettlementByKeyword(keywordId);

    if (!match) {

        console.warn("No matching settlement found");

        return;
    }

    const tooltip =
        document.getElementById("districtTooltip");

    tooltip.style.display = "none";

    const arrived = await rearrange(
        match.settlement,
        keywordId
    );

    if (!arrived) return;

    // Record the destination

    recordJourneyStep();

    const step =
        journeyHistory[journeyHistory.length - 1];

    // Record the keyword connecting both places

    step.keywordId = keyword.id;

    step.keywordName = keyword.name;

    step.originId = origin.id;

    step.originValue = keyword.rawValue;

    step.destinationValue = match.value;

    step.keywordDistance = match.distance;

    console.log(
        "Travel:",
        origin.name,
        "→",
        keyword.name,
        "→",
        currentSettlement.name
    );

    console.table(
        journeyHistory.map(item => ({
            step: item.step,
            name: item.name,
            country: item.country,
            keyword: item.keywordName || "Starting Point",
            originValue: item.originValue,
            destinationValue: item.destinationValue
        }))
    );
}


// ========================================
// KEYWORD CLICK INTERACTION
// ========================================

function initializeKeywordClicks() {

    pieces.forEach(piece => {

        piece.style.cursor = "pointer";

        piece.addEventListener("click", event => {

            event.stopPropagation();

            const keywordId = piece.dataset.keywordId;

            if (!keywordId) return;

            travelByKeyword(keywordId);
        });
    });
}


let settlements = [];
let currentSettlement = null;

// Load settlement database
async function loadSettlements() {
    try {
        const response = await fetch("./data/settlements.json");

        if (!response.ok) {
            throw new Error(`HTTP error: ${response.status}`);
        }

        settlements = await response.json();

        console.log("Settlement database loaded");
        console.log("Total settlements:", settlements.length);

        return true;

    } catch (error) {
        console.error("Failed to load settlements:", error);
        return false;
    }
}


// ========================================
// SETTLEMENT SIMILARITY MATCHING
// ========================================

const searchableAttributes = new Set([
    "population",
    "elevation",
    "latitude",
    "longitude",
    "temperature",
    "precipitation",
    "terrain"
]);

const similarityScales = {
    population: Math.log(1.25),
    elevation: 100,
    latitude: 2,
    longitude: 2,
    temperature: 2,
    precipitation: 150
};
const MATCH_POOL_SIZE = 30;

// Combine permanent and pending locks
function getActiveConstraints() {

    return new Map([
        ...lockedAttributes,
        ...pendingAttributes
    ]);
}

// Calculate the difference of one attribute

function calculateAttributeDistance(
    attribute,
    targetValue,
    candidateValue
) {

    // Exact matching for terrain categories
    if (attribute === "terrain") {

        if (
            !["Plains", "Hills", "Mountains"].includes(targetValue) ||
            !["Plains", "Hills", "Mountains"].includes(candidateValue)
        ) {
            return Infinity;
        }

        return targetValue === candidateValue
            ? 0
            : Infinity;
    }

    // Validate numerical attributes
    if (
        !Number.isFinite(targetValue) ||
        !Number.isFinite(candidateValue)
    ) {
        return Infinity;
    }

    switch (attribute) {

        case "population":

            if (targetValue <= 0 || candidateValue <= 0) {
                return Infinity;
            }

            return Math.abs(
                Math.log(candidateValue / targetValue)
            ) / similarityScales.population;

        case "elevation":

            return Math.abs(
                candidateValue - targetValue
            ) / similarityScales.elevation;

        case "latitude":

            return Math.abs(
                candidateValue - targetValue
            ) / similarityScales.latitude;

        case "longitude":

            const difference = Math.abs(
                candidateValue - targetValue
            ) % 360;

            return Math.min(
                difference,
                360 - difference
            ) / similarityScales.longitude;

        case "temperature":

            return Math.abs(
                candidateValue - targetValue
            ) / similarityScales.temperature;

        case "precipitation":

            return Math.abs(
                candidateValue - targetValue
            ) / similarityScales.precipitation;

        default:

            return Infinity;
    }
}


// Calculate combined distance
function calculateSettlementDistance(
    settlement,
    constraints
) {

    let totalDistance = 0;

    for (const [attribute, targetValue] of constraints) {

        const candidateValue = settlement[attribute];

        const distance = calculateAttributeDistance(
            attribute,
            targetValue,
            candidateValue
        );

        if (!Number.isFinite(distance)) {
            return Infinity;
        }

        totalDistance += distance * distance;
    }

    return Math.sqrt(
        totalDistance / constraints.size
    );
}

// Find similar real settlements
function findSimilarSettlement(constraints) {

    const candidates = [];

    const visitedIds = new Set(
        journeyHistory.map(step => step.id)
    );

    for (const settlement of settlements) {

        if (
            settlement.id === currentSettlement?.id ||
            visitedIds.has(settlement.id) ||
            !hasCompleteGeographicData(settlement)
        ) {
            continue;
        }

        const distance = calculateSettlementDistance(
            settlement,
            constraints
        );

        if (!Number.isFinite(distance)) {
            continue;
        }

        candidates.push({
            settlement,
            distance
        });
    }

    candidates.sort(
        (a, b) => a.distance - b.distance
    );

    const matchPool = candidates.slice(
        0,
        MATCH_POOL_SIZE
    );

    if (matchPool.length === 0) {
        return null;
    }

    console.log("Active constraints:");
    console.table(Object.fromEntries(constraints));

    console.log("Top similar settlements:");

    
    console.table(
        matchPool.map(candidate => ({

            name: candidate.settlement.name,
            country: candidate.settlement.country,

            population: candidate.settlement.population,
            elevation: candidate.settlement.elevation,

            temperature: candidate.settlement.temperature,
            precipitation: candidate.settlement.precipitation,

            latitude: candidate.settlement.latitude,
            longitude: candidate.settlement.longitude,

            terrain: candidate.settlement.terrain,

            distance: candidate.distance.toFixed(4)
        }))
    );


    const selected = matchPool[
        Math.floor(Math.random() * matchPool.length)
    ];

    console.log(
        "Selected match distance:",
        selected.distance
    );

    return selected.settlement;
}

// Select a random real settlement

function hasCompleteGeographicData(settlement) {

    return (
        Number.isFinite(settlement.population) &&
        settlement.population > 0 &&

        Number.isFinite(settlement.elevation) &&

        Number.isFinite(settlement.latitude) &&
        Number.isFinite(settlement.longitude) &&

        Number.isFinite(settlement.temperature) &&
        Number.isFinite(settlement.precipitation) &&

        ["Plains", "Hills", "Mountains"].includes(
            settlement.terrain
        ) &&

        Number.isFinite(settlement.minElevation) &&
        Number.isFinite(settlement.maxElevation) &&
        Number.isFinite(settlement.elevationRange) &&

        Array.isArray(settlement.elevationSamples) &&
        settlement.elevationSamples.length === 9 &&
        Number.isFinite(settlement.elevationSamples[4]) &&
        settlement.elevationSamples.filter(
            Number.isFinite
        ).length >= 5
    );
}


function selectRandomSettlement() {

    if (settlements.length === 0) {
        throw new Error("Settlement database is empty");
    }

    const constraints = getActiveConstraints();

    let settlement = null;

    if (constraints.size === 0) {

        // Random starting settlement
        const visitedIds = new Set(
            journeyHistory.map(step => step.id)
        );

        const eligible = settlements.filter(s =>
            hasCompleteGeographicData(s) &&
            s.id !== currentSettlement?.id &&
            !visitedIds.has(s.id)
        );

        settlement = eligible[
            Math.floor(Math.random() * eligible.length)
        ];

    } else {

        // Search using all locked attributes
        settlement = findSimilarSettlement(constraints);
    }

    if (!settlement) {
        throw new Error("No suitable settlement found");
    }

    currentSettlement = settlement;

    console.log("Current settlement:");
    console.table(currentSettlement);

    return currentSettlement;
}

const MAX_PENDING = 3;
const MAX_LOCKED = 5;

const pendingAttributes = new Map();
const lockedAttributes = new Map();

let journeyCompleted = false;


// ========================================
// JOURNEY HISTORY
// ========================================

const journeyHistory = [];


// ========================================
// JOURNEY PANEL
// ========================================

function updateJourneyPanel() {

    const count =
        document.getElementById("journeyCount");

    const button =
        document.getElementById("endJourneyButton");

    if (count) {

        count.textContent = String(
            journeyHistory.length
        ).padStart(2, "0");
    }

    if (button) {

        button.disabled =
            journeyHistory.length === 0 ||
            journeyCompleted ||
            isGeneratingCity;
    }
}


// ========================================
// END JOURNEY
// ========================================

function endJourney() {

    if (
        isGeneratingCity ||
        journeyCompleted ||
        journeyHistory.length === 0
    ) {
        return;
    }

    // Check whether the world map is available

    if (
        typeof L === "undefined" ||
        !document.getElementById("atlasScreen")
    ) {

        console.warn("World map is unavailable.");

        return;
    }

    journeyCompleted = true;

    // Mark the final settlement

    const lastStep =
        journeyHistory[journeyHistory.length - 1];

    const previousType = lastStep.type;

    if (journeyHistory.length > 1) {

        lastStep.type = "end";
    }

    // Hide keyword tooltip

    const tooltip =
        document.getElementById("districtTooltip");

    if (tooltip) {

        tooltip.style.display = "none";
    }

    updateJourneyPanel();

    try {

        showPersonalAtlas();

        console.log("Journey completed.");

        console.table(
            journeyHistory.map(step => ({

                step: step.step,
                name: step.name,
                country: step.country,
                keyword:
                    step.keywordName || "Starting Point"

            }))
        );

    } catch (error) {

        journeyCompleted = false;

        lastStep.type = previousType;

        updateJourneyPanel();

        const atlasScreen =
            document.getElementById("atlasScreen");

        if (atlasScreen) {
            atlasScreen.hidden = true;
        }

        console.error(
            "Unable to open journey map:",
            error
        );
    }
}


function initializeJourneyPanel() {

    const button =
        document.getElementById("endJourneyButton");

    if (button) {

        button.onclick = endJourney;
    }

    updateJourneyPanel();
}


// Record a visited settlement
function recordJourneyStep(
    newLocks = {},
    activeLocks = {}
) {

    if (!currentSettlement || !cityEnvironment) {
        return;
    }

    const step = {

        // Journey information
        step: journeyHistory.length + 1,

        type: journeyHistory.length === 0
            ? "start"
            : Object.keys(activeLocks).length >= MAX_LOCKED
                ? "end"
                : "transition",

        // Settlement identity
        id: currentSettlement.id,
        name: currentSettlement.name,
        country: currentSettlement.country,

        // Geographic coordinates
        latitude: cityEnvironment.latitude,
        longitude: cityEnvironment.longitude,

        // Geographic attributes
        population: currentSettlement.population,
        elevation: cityEnvironment.elevation,
        temperature: cityEnvironment.annualTemperature,
        precipitation: cityEnvironment.annualPrecipitation,
        terrain: cityEnvironment.terrainType,

        // Locking information
        newLocks: { ...newLocks },
        activeLocks: { ...activeLocks },

        lockedCount: Object.keys(activeLocks).length,

        // Matching distance
        matchDistance: Object.keys(activeLocks).length > 0
            ? calculateSettlementDistance(
                currentSettlement,
                new Map(Object.entries(activeLocks))
            )
            : null
    };

    journeyHistory.push(step);

    updateJourneyPanel();

    console.log("Journey step recorded:", step);

    console.table(
        journeyHistory.map(item => ({
            step: item.step,
            type: item.type,
            name: item.name,
            country: item.country,
            latitude: item.latitude,
            longitude: item.longitude,
            lockedCount: item.lockedCount,
            matchDistance: item.matchDistance
        }))
    );
}


// Get the original value of an attribute
function getAttributeValue(attribute) {

    if (!cityEnvironment || !currentSettlement) {
        return null;
    }

    const values = {
        population: currentSettlement.population,
        elevation: cityEnvironment.elevation,
        temperature: cityEnvironment.annualTemperature,
        precipitation: cityEnvironment.annualPrecipitation,
        latitude: cityEnvironment.latitude,
        longitude: cityEnvironment.longitude,
        terrain: cityEnvironment.terrainType
    };

    return values[attribute] ?? null;
}

// Select or deselect an attribute
function toggleAttribute(attribute) {

    if (!searchableAttributes.has(attribute)) {
        return;
    }

    if (
        isGeneratingCity ||
        journeyCompleted ||
        !cityEnvironment ||
        lockedAttributes.has(attribute)
    ) {
        return;
    }

    if (pendingAttributes.has(attribute)) {

        pendingAttributes.delete(attribute);

    } else {

        if (pendingAttributes.size >= MAX_PENDING) {
            return;
        }

        if (
            lockedAttributes.size +
            pendingAttributes.size >= MAX_LOCKED
        ) {
            return;
        }

        const value = getAttributeValue(attribute);

        if (
            value === null ||
            (typeof value === "number" &&
             !Number.isFinite(value))
        ) {
            return;
        }

        pendingAttributes.set(attribute, value);
    }

    updateLockingUI();
}

// Convert pending selections into permanent locks
function commitPendingAttributes() {

    for (const [attribute, value] of pendingAttributes) {
        lockedAttributes.set(attribute, value);
    }

    pendingAttributes.clear();

    console.log("Locked attributes:");
    console.table(Object.fromEntries(lockedAttributes));
}

// Update button states and counters
function updateLockingUI() {

    const modules =
        document.querySelectorAll(".attributeModule");

    modules.forEach(module => {

        const attribute = module.dataset.attribute;

        module.classList.toggle(
            "pending",
            pendingAttributes.has(attribute)
        );

        module.classList.toggle(
            "locked",
            lockedAttributes.has(attribute)
        );

        module.disabled =
            !searchableAttributes.has(attribute) ||
            lockedAttributes.has(attribute) ||
            journeyCompleted ||
            isGeneratingCity;

        module.style.opacity =
            searchableAttributes.has(attribute) ? "1" : "0.45";
    });

    document.getElementById("pendingCount").textContent =
        `Selected: ${pendingAttributes.size} / ${MAX_PENDING}`;

    document.getElementById("lockedCount").textContent =
        `Locked: ${lockedAttributes.size} / ${MAX_LOCKED}`;

    const refreshButton =
        document.getElementById("refreshButton");

    refreshButton.disabled =
        journeyCompleted ||
        isGeneratingCity;

    if (journeyCompleted) {

        refreshButton.textContent = "Journey Completed";

    } else if (isGeneratingCity) {

        refreshButton.textContent = "Searching...";

    } else if (
        lockedAttributes.size +
        pendingAttributes.size === MAX_LOCKED
    ) {

        refreshButton.textContent = "Final Refresh";

    } else {

        refreshButton.textContent = "Refresh";
    }
}

// Initialize attribute interactions
function initializeAttributeModules() {

    document.querySelectorAll(".attributeModule")
        .forEach(module => {

            module.addEventListener("click", () => {
                toggleAttribute(module.dataset.attribute);
            });

        });

    updateLockingUI();
}


// ========================================
// PERSONAL ATLAS
// ========================================

let personalAtlasMap = null;

const atlasAttributeNames = {
    population: "Population",
    elevation: "Elevation",
    temperature: "Temperature",
    precipitation: "Precipitation",
    latitude: "Latitude",
    longitude: "Longitude",
    terrain: "Topography"
};

function formatAtlasValue(attribute, value) {

    if (value === null || value === undefined) {
        return "N/A";
    }

    switch (attribute) {

        case "population":
            return value.toLocaleString("en-US");

        case "elevation":
            return Math.round(value) + " m";

        case "temperature":
            return value.toFixed(2) + " °C";

        case "precipitation":
            return Math.round(value) + " mm/year";

        case "latitude":
            return Math.abs(value).toFixed(3) +
                "° " + (value >= 0 ? "N" : "S");

        case "longitude":
            return Math.abs(value).toFixed(3) +
                "° " + (value >= 0 ? "E" : "W");

        default:
            return String(value);
    }
}

// Safely display settlement names and data
function escapeAtlasHTML(value) {

    const element = document.createElement("span");

    element.textContent = String(value);

    return element.innerHTML;
}

function formatAtlasLocks(locks) {

    const entries = Object.entries(locks);

    if (entries.length === 0) {
        return "None";
    }

    return entries.map(([attribute, value]) =>

        escapeAtlasHTML(
            atlasAttributeNames[attribute] || attribute
        ) + ": " +

        escapeAtlasHTML(
            formatAtlasValue(attribute, value)
        )

    ).join("<br>");
}


function createAtlasPopup(step) {

    const attributes = [
        "population",
        "elevation",
        "temperature",
        "precipitation",
        "latitude",
        "longitude",
        "terrain"
    ];

    const attributeRows = attributes.map(attribute => `

        <div class="atlasPopupRow">

            <span>
                ${atlasAttributeNames[attribute]}
            </span>

            <strong>
                ${escapeAtlasHTML(
                    formatAtlasValue(
                        attribute,
                        step[attribute]
                    )
                )}
            </strong>

        </div>

    `).join("");

    return `

        <div class="atlasPopup">

            <div class="atlasPopupLabel">
                ${String(step.step).padStart(2, "0")}
                / ${step.type.toUpperCase()}
            </div>

            <div class="atlasPopupTitle">
                ${escapeAtlasHTML(step.name)},
                ${escapeAtlasHTML(step.country)}
            </div>

            ${attributeRows}

            <div class="atlasPopupSection">

                <div class="atlasPopupLabel">
                    NEWLY LOCKED ATTRIBUTES
                </div>

                ${formatAtlasLocks(step.newLocks)}

            </div>

            <div class="atlasPopupSection">

                <div class="atlasPopupLabel">
                    ACTIVE CONSTRAINTS
                </div>

                ${formatAtlasLocks(step.activeLocks)}

            </div>

        </div>

    `;
}


function showPersonalAtlas() {

    if (journeyHistory.length === 0) {
        return;
    }

    if (typeof L === "undefined") {
        console.error("Leaflet failed to load.");
        alert("World map could not load. Please check your connection.");
        return;
    }

    const atlasScreen =
        document.getElementById("atlasScreen");

    const journeyList =
        document.getElementById("atlasJourneyList");

    atlasScreen.hidden = false;

    journeyList.innerHTML = "";

    document.getElementById("atlasSummary").textContent =
        `${journeyHistory.length} settlements / ` +
        `${lockedAttributes.size} attributes locked`;

    // Remove any previous map
    if (personalAtlasMap) {
        personalAtlasMap.remove();
    }

    // Initialize the world map
    personalAtlasMap = L.map("worldMap", {

        zoomControl: true,
        attributionControl: true,
        minZoom: 1,
        maxZoom: 18

    }).setView([20, 0], 2);

    // Gray and white geographic basemap
    L.tileLayer(
        "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
        {
            attribution:
                '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
            maxZoom: 19
        }
    ).addTo(personalAtlasMap);

    const pathCoordinates = [];

    // Create each journey node
    journeyHistory.forEach((step, index) => {

        let longitude = step.longitude;

        // Handle crossing the international date line
        if (pathCoordinates.length > 0) {

            const previousLongitude =
                pathCoordinates[pathCoordinates.length - 1][1];

            while (longitude - previousLongitude > 180) {
                longitude -= 360;
            }

            while (longitude - previousLongitude < -180) {
                longitude += 360;
            }
        }

        const coordinates = [
            step.latitude,
            longitude
        ];

        pathCoordinates.push(coordinates);

        const number =
            String(step.step).padStart(2, "0");

        const markerIcon = L.divIcon({

            className: `atlasMarker ${step.type}`,

            html: number,

            iconSize: [28, 28],

            iconAnchor: [14, 14],

            popupAnchor: [0, -16]
        });

        const marker = L.marker(coordinates, {

            icon: markerIcon,

            zIndexOffset: index * 10

        }).addTo(personalAtlasMap);

        marker.bindPopup(
            createAtlasPopup(step),
            { maxWidth: 320 }
        );

        // Permanent settlement name on hover
        marker.bindTooltip(
            escapeAtlasHTML(step.name),
            { direction: "top" }
        );

        // Create sidebar journey item
        const item = document.createElement("button");

        item.className = "atlasJourneyItem";

        const description =
            step.type === "start"
                ? "Starting Point"
                : Object.keys(step.newLocks)
                    .map(attribute =>
                        atlasAttributeNames[attribute]
                    )
                    .join(" + ") ||
                    (step.lockedCount === 0
                        ? "Free Exploration"
                        : "Continued Exploration");

        item.innerHTML = `

            <div class="atlasStepNumber">
                ${number}
            </div>

            <div>

                <div class="atlasSettlementName">
                    ${escapeAtlasHTML(step.name)},
                    ${escapeAtlasHTML(step.country)}
                </div>

                <div class="atlasSettlementDetail">
                    ${escapeAtlasHTML(description)}
                </div>

                <div class="atlasSettlementDetail">
                    Locked: ${step.lockedCount} / 5
                </div>

            </div>

        `;

        item.addEventListener("click", () => {

            personalAtlasMap.panTo(coordinates);

            marker.openPopup();
        });

        journeyList.appendChild(item);
    });

    // Connect all visited settlements
    L.polyline(pathCoordinates, {

        color: "#242B53",
        weight: 2,
        opacity: 0.8,
        dashArray: "6, 6",
        interactive: false

    }).addTo(personalAtlasMap);

    // Display final locked attributes
    document.getElementById(
        "atlasLockedAttributes"
    ).innerHTML = `

        <div class="atlasPopupLabel">
            FINAL LOCKED ATTRIBUTES
        </div>

        ${formatAtlasLocks(
            Object.fromEntries(lockedAttributes)
        )}

    `;

    // Restart the exploration
    document.getElementById(
        "restartJourneyButton"
    ).onclick = () => {

        window.location.reload();

    };

    // Adjust map after the atlas becomes visible
    requestAnimationFrame(() => {

        personalAtlasMap.invalidateSize();

        personalAtlasMap.fitBounds(
            L.latLngBounds(pathCoordinates),
            {
                padding: [60, 60],
                maxZoom: 10
            }
        );
    });

    console.log("Personal Atlas generated.");
}


async function initializeApp() {

    const refreshButton =
        document.getElementById("refreshButton");

    refreshButton.disabled = true;

    const loaded = await loadSettlements();

    if (!loaded) {
        refreshButton.textContent = "Database unavailable";
        return;
    }

    initializeDistrictTooltips();

    await rearrange();

    // Record the starting settlement
    if (
        !currentSettlement ||
        !cityEnvironment ||
        currentSettlement.latitude !== cityEnvironment.latitude ||
        currentSettlement.longitude !== cityEnvironment.longitude
    ) {
        refreshButton.textContent = "Initialization failed";
        return;
    }

    recordJourneyStep();
    initializeJourneyPanel();
    updateLines();

    // initializeAttributeModules();

    refreshButton.addEventListener("click", async () => {

        if (
            isGeneratingCity ||
            journeyCompleted
        ) {
            return;
        }

        const previousId = currentSettlement?.id;

        // Save the attributes selected for this transition
        const newLocks = Object.fromEntries(
            pendingAttributes
        );

        const activeLocks = Object.fromEntries(
            getActiveConstraints()
        );

        refreshButton.disabled = true;
        refreshButton.textContent = "Searching...";

        document.querySelectorAll(".attributeModule")
            .forEach(module => {
                module.disabled = true;
            });

        try {

            // Temporary random settlement transition
            await rearrange();

            const arrived =
                currentSettlement &&
                currentSettlement.id !== previousId &&
                cityEnvironment?.name === currentSettlement.name &&
                cityEnvironment?.latitude === currentSettlement.latitude &&
                cityEnvironment?.longitude === currentSettlement.longitude;

            if (!arrived) {
                console.warn("Transition failed. Locks not committed.");
                return;
            }

            // Permanently lock attributes after arrival
            commitPendingAttributes();
            recordJourneyStep(newLocks, activeLocks);

            if (lockedAttributes.size >= MAX_LOCKED) {

                journeyCompleted = true;

                console.log("Journey completed");
                console.log("Final settlement:", currentSettlement);

                console.log("Complete journey:", journeyHistory);

                console.log(
                    "Journey JSON:",
                    JSON.stringify(journeyHistory, null, 2)
                );

                showPersonalAtlas();
            }

        } finally {

            updateLockingUI();
        }

    });
}

initializeApp();
