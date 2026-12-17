
/**
 * MapBiomas Fire Peru - Collection 2
 * Step 4 - Subproducts
 * Last Fire Year
 *
 * Generates an annual multi-band image representing the most
 * recent fire occurrence at each pixel.
 *
 * Each output band represents the last fire year recorded
 * before the year indicated in its band name.
 *
 * Reference: MapBiomas Fire Mapping Network - IPAM
 * Authors: Wallace Silva and Vera Arruda
 * Contact: wallace.silva@ipam.org.br, vera.arruda@ipam.org.br
 * Platform: Google Earth Engine
 * Date: 2026-07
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
  visualizationYear: 2025,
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

var inputAsset = outputPath + outputPrefix +
  'annual_burned_v' + params.inputVersion;

var outputName = outputPrefix +
  'year_last_fire_v' + params.outputVersion;

var annualBurned = ee.Image(inputAsset);

var geometry = annualBurned.geometry();

// Ensure chronological processing of annual fire bands.
var fireBandNames = annualBurned
  .select('burned_area_.*')
  .bandNames()
  .sort();

print('Annual burned area:', annualBurned);
print('Input bands:', fireBandNames);


// ============================================================
// 3. AUXILIARY FUNCTIONS
// ============================================================

// Update the last fire year for each annual classification.
function updateLastFireYear(current, previous) {

  var bandName = ee.String(current);

  var year = ee.Number.parse(
    bandName.slice(-4)
  ).int();

  var previousStack = ee.Image(previous);

  var burned = annualBurned.select(bandName).gt(0);

  // Retain the previous fire year unless a new fire occurs.
  var lastFireYear = previousStack
    .slice(-1)
    .where(burned, year)
    .rename(
      ee.String('year_last_fire_')
        .cat(year.add(1).format('%d'))
    );

  return previousStack.addBands(lastFireYear);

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

// Accumulate the last fire year across the annual time series.
var lastFireYear = ee.Image(
  fireBandNames.iterate(
    updateLastFireYear,
    ee.Image(0)
  )
)
  .slice(1)
  .selfMask()
  .uint16();

print('Last fire year:', lastFireYear);


// ============================================================
// 5. VISUALIZATION
// ============================================================

function visualizeProduct(year) {

  var palette = [
    '#010b7b', '#01177c', '#00227e', '#002d80',
    '#004284', '#004c86', '#00608a', '#026b8d',
    '#008998', '#26a09e', '#5db9ad', '#94d2bd',
    '#9fbd98', '#aaa772', '#bf7c27', '#c45905',
    '#b93c0c', '#b42e0f', '#ae2012', '#aa2016',
    '#a6211a', '#a3211e', '#9b2226', '#901417',
    '#810000', '#810000', '#750000'
  ];

  var lastFireBand = 'year_last_fire_' + year;
  var annualFireBand = 'burned_area_' + (year - 1);

  var firstYear = ee.Number.parse(
    ee.String(fireBandNames.get(0)).slice(-4)
  );

  lastFireYear.bandNames().evaluate(function(bandNames, error) {

    if (error || !bandNames) {
      print('Unable to retrieve output bands:', error);
      return;
    }

    if (bandNames.indexOf(lastFireBand) === -1) {
      print('Visualization year unavailable:', year);
      return;
    }

    firstYear.evaluate(function(minYear) {

      Map.addLayer(
        lastFireYear.select(lastFireBand),
        {
          min: minYear,
          max: Math.max(minYear + 1, year - 1),
          palette: palette
        },
        'Last fire year - ' + year,
        true
      );

      Map.addLayer(
        annualBurned.select(annualFireBand),
        {
          min: 0,
          max: 1,
          palette: ['000000', 'FF0000']
        },
        'Annual burned area - ' + (year - 1),
        false
      );

    });

  });

  Map.centerObject(
    ee.Geometry.Point([-75.281, -9.817]),
    5
  );

}


// ============================================================
// 6. EXPORT
// ============================================================

function exportProduct() {

  var outputAsset = outputPath + outputName;

  if (assetExists(outputAsset)) {

    if (!params.overwrite) {
      print('Export skipped. Asset already exists:', outputAsset);
      return;
    }

    ee.data.deleteAsset(outputAsset);
    print('Existing asset deleted:', outputAsset);

  }

  Export.image.toAsset({
    image: lastFireYear,
    description: outputName,
    assetId: outputAsset,
    pyramidingPolicy: {'.default': 'mode'},
    region: geometry,
    scale: params.scale,
    maxPixels: params.maxPixels
  });

  print('Export task created:', outputName);

}


// ============================================================
// 7. EXECUTION
// ============================================================

if (params.showLayers) {
  visualizeProduct(params.visualizationYear);
}

if (params.exportImages) {
  exportProduct();
}
