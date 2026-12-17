
/**
 * MapBiomas Fire Peru - Collection 2
 * Step 4 - Subproducts
 * Fire Frequency and Accumulated Burned Area
 *
 * Generates forward and backward cumulative fire products:
 *
 * - Fire frequency
 * - Fire frequency with LULC
 * - Accumulated burned area
 * - Accumulated burned coverage
 *
 * Reference: MapBiomas Fire Mapping Network - IPAM
 * Authors: Wallace Silva and Vera Arruda
 * Contact: wallace.silva@ipam.org.br, vera.arruda@ipam.org.br
 * Platform: Google Earth Engine
 * Date: 2025-05-06
 */


// ============================================================
// 1. CONFIGURATION
// ============================================================

var country = 'peru';
var collection = '2';

var params = {
  inputVersion: '1',
  outputVersion: '1',
  scale: 30,
  maxPixels: 1e13,
  visualizationYear: 2024,
  showLayers: true,
  exportImages: true,
  overwrite: false
};


// ============================================================
// 2. INPUT DATA
// ============================================================

var basePath = 'projects/mapbiomas-' + country +
  '/assets/FIRE/COLLECTION' + collection + '/';

var outputPath = basePath + 'FINAL_PRODUCTS/';

var outputPrefix = 'mapbiomas_' + country +
  '_fire_collection' + collection + '_';

var annualBurned = ee.Image(
  outputPath + outputPrefix + 'annual_burned_v' + params.inputVersion
);

var landcoverRaw = ee.Image(
  'projects/mapbiomas-public/assets/peru/collection4/mapbiomas_peru_collection4_coverage_v1'
);

var geometry = landcoverRaw.geometry();

print('Annual burned area:', annualBurned);
print('Land cover:', landcoverRaw);


// ============================================================
// 3. AUXILIARY FUNCTIONS
// ============================================================

// Align annual LULC bands with the fire time series.
function buildLandcoverStack(years) {

  var availableBands = landcoverRaw.bandNames();

  var classificationBands = availableBands
    .filter(ee.Filter.stringStartsWith('item', 'classification_'))
    .sort();

  var lastBand = landcoverRaw.select([
    classificationBands.get(-1)
  ]);

  var bandNames = years.map(function(year) {
    return 'classification_' + year;
  });

  var images = ee.List(bandNames).map(function(bandName) {

    bandName = ee.String(bandName);

    // Use the latest available LULC band when the year is missing.
    return ee.Image(ee.Algorithms.If(
      availableBands.contains(bandName),
      landcoverRaw.select([bandName]),
      lastBand.rename(bandName)
    ));

  });

  return ee.ImageCollection.fromImages(images)
    .toBands()
    .rename(bandNames);

}


// Calculate cumulative frequency in either temporal direction.
function buildFrequencyStack(years, landcover, backward) {

  var orderedYears = years.slice();

  if (backward) {
    orderedYears.reverse();
  }

  var referenceYear = orderedYears[0];

  var count = null;
  var frequencyImages = [];
  var coverageImages = [];

  orderedYears.forEach(function(year) {

    var hit = annualBurned
      .select('burned_area_' + year)
      .gt(0)
      .unmask(0);

    // Accumulate annual fire occurrences.
    count = count === null ? hit : count.add(hit);

    var startYear = backward ? year : referenceYear;
    var endYear = backward ? referenceYear : year;

    var bandName = 'fire_frequency_' +
      startYear + '_' + endYear;

    var frequency = count
      .rename(bandName)
      .selfMask();

    // Encoding: (fire frequency * 100) + LULC class.
    var frequencyCoverage = frequency
      .multiply(100)
      .add(landcover.select('classification_' + year))
      .int16()
      .rename(bandName);

    frequencyImages.push(frequency);
    coverageImages.push(frequencyCoverage);

  });

  // Exclude the duplicated full-period band from the backward stack.
  if (backward) {
    frequencyImages.pop();
    coverageImages.pop();
  }

  return {
    frequency: frequencyImages,
    coverage: coverageImages
  };

}


// Combine single-band images and sort bands chronologically.
function combineImages(images) {

  var result = ee.Image.cat(images);

  return result.select(result.bandNames().sort());

}


// Check whether an asset exists.
function assetExists(assetId) {

  try {
    return !!ee.data.getAsset(assetId);
  } catch (error) {
    return false;
  }

}


// ============================================================
// 4. PRODUCT GENERATION
// ============================================================

function generateProducts(years) {

  var landcover = buildLandcoverStack(years);

  // Forward cumulative periods.
  var forward = buildFrequencyStack(
    years,
    landcover,
    false
  );

  // Backward cumulative periods.
  var backward = buildFrequencyStack(
    years,
    landcover,
    true
  );

  // Product 1: Fire frequency.
  var fireFrequency = combineImages(
    forward.frequency.concat(backward.frequency)
  ).selfMask();

  // Product 2: Fire frequency with LULC.
  var fireFrequencyCoverage = combineImages(
    forward.coverage.concat(backward.coverage)
  ).selfMask();

  var accumulatedBandNames = fireFrequency.bandNames()
    .map(function(bandName) {
      return ee.String(bandName)
        .replace('fire_frequency_', 'fire_accumulated_');
    });

  // Product 3: Accumulated burned area.
  var fireAccumulated = fireFrequency
    .gte(1)
    .rename(accumulatedBandNames)
    .selfMask();

  // Product 4: Accumulated burned coverage.
  var fireAccumulatedCoverage = fireFrequencyCoverage
    .mod(100)
    .int()
    .rename(accumulatedBandNames)
    .selfMask();

  return {
    frequency: fireFrequency,
    frequencyCoverage: fireFrequencyCoverage,
    accumulated: fireAccumulated,
    accumulatedCoverage: fireAccumulatedCoverage
  };

}


// ============================================================
// 5. VISUALIZATION
// ============================================================

function visualizeProducts(products, startYear, year) {

  var firePalettes = require(
    'users/mapbiomasworkspace1/mapbiomas-fire:00_Tools/Palettes.js'
  );

  var lulcPalettes = require(
    'users/mapbiomas/modules:Palettes.js'
  );

  var frequencyBand = 'fire_frequency_' +
    startYear + '_' + year;

  var accumulatedBand = 'fire_accumulated_' +
    startYear + '_' + year;

  var lulcVis = {
    min: 0,
    max: 69,
    palette: lulcPalettes.get('classification9')
  };

  Map.addLayer(
    annualBurned.select('burned_area_' + year),
    {min: 0, max: 1, palette: ['800000']},
    'Annual burned area - ' + year,
    false
  );

  Map.addLayer(
    products.frequency.select(frequencyBand),
    {
      min: 0,
      max: 25,
      palette: firePalettes.get('frecuencia25')
    },
    'Fire frequency - ' + startYear + '-' + year,
    false
  );

  Map.addLayer(
    products.frequencyCoverage
      .select(frequencyBand)
      .mod(100)
      .byte(),
    lulcVis,
    'Fire frequency coverage - ' + year,
    false
  );

  Map.addLayer(
    products.accumulatedCoverage.select(accumulatedBand),
    lulcVis,
    'Accumulated burned coverage - ' + year,
    false
  );

  Map.addLayer(
    products.accumulated.select(accumulatedBand),
    {min: 0, max: 1, palette: ['ffffff', 'ff0000']},
    'Accumulated burned area - ' + year,
    false
  );

}


// ============================================================
// 6. EXPORT
// ============================================================

function exportProduct(image, productName) {

  var name = outputPrefix + productName +
    '_v' + params.outputVersion;

  var outputAsset = outputPath + name;

  if (assetExists(outputAsset)) {

    if (!params.overwrite) {
      print('Export skipped. Asset already exists:', outputAsset);
      return;
    }

    ee.data.deleteAsset(outputAsset);
    print('Existing asset deleted:', outputAsset);

  }

  Export.image.toAsset({
    image: image,
    description: name,
    assetId: outputAsset,
    pyramidingPolicy: {'.default': 'mode'},
    region: geometry,
    scale: params.scale,
    maxPixels: params.maxPixels
  });

  print('Export task created:', name);

}


// ============================================================
// 7. EXECUTION
// ============================================================

// Extract and sort available years from annual burned area bands.
annualBurned.bandNames().evaluate(function(bandNames, error) {

  if (error || !bandNames) {
    print('Unable to retrieve input bands:', error);
    return;
  }

  var years = bandNames
    .filter(function(bandName) {
      return /^burned_area_\d{4}$/.test(bandName);
    })
    .map(function(bandName) {
      return parseInt(bandName.slice(-4), 10);
    })
    .sort(function(a, b) {
      return a - b;
    });

  if (years.length === 0) {
    print('No annual burned area bands found.');
    return;
  }

  var startYear = years[0];
  var endYear = years[years.length - 1];

  print('Start year:', startYear);
  print('End year:', endYear);
  print('Processing years:', years);

  var products = generateProducts(years);

  print('Fire frequency:', products.frequency);
  print('Fire frequency coverage:', products.frequencyCoverage);
  print('Accumulated burned area:', products.accumulated);
  print('Accumulated burned coverage:', products.accumulatedCoverage);

  // Display selected products.
  if (params.showLayers) {

    if (years.indexOf(params.visualizationYear) !== -1) {

      visualizeProducts(
        products,
        startYear,
        params.visualizationYear
      );

    } else {
      print('Visualization year unavailable:', params.visualizationYear);
    }

  }

  // Export final products.
  if (params.exportImages) {

    exportProduct(
      products.frequency,
      'frequency_burned'
    );

    exportProduct(
      products.frequencyCoverage,
      'frequency_burned_coverage'
    );

    exportProduct(
      products.accumulated,
      'accumulated_burned'
    );

    exportProduct(
      products.accumulatedCoverage,
      'accumulated_burned_coverage'
    );

  }

});
