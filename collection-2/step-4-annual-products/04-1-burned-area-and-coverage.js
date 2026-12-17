/**
 * MapBiomas Fire Peru - Collection 2
 * Step 4 - Subproducts
 * Generate Burned Area Products
 *
 * Generates four multi-band products from burned area
 * classifications and land use and land cover (LULC) data:
 *
 * - Monthly burned coverage
 * - Annual burned coverage
 * - Monthly burned area
 * - Annual burned area
 *
 * Reference: MapBiomas Fire Mapping Network - IPAM
 * Authors: Wallace Silva and Vera Arruda
 * Contact: wallace.silva@ipam.org.br, vera.arruda@ipam.org.br
 * Platform: Google Earth Engine
 * Date: 2026-09
 *
 * Reference script:
 * https://code.earthengine.google.com/fc3aea25b0962443ca51d1c646e2f140
 */



// ============================================================
// 1. CONFIGURATION
// ============================================================

var country = 'peru';
var collection = '2';

var params = {
  inputVersion: '2',
  outputVersion: '1',
  scale: 30,
  crs: 'EPSG:3857',
  maxPixels: 1e13,
  overwrite: false
};


// ============================================================
// 2. INPUT DATA
// ============================================================

var basePath = 'projects/mapbiomas-' + country +
  '/assets/FIRE/COLLECTION' + collection + '/';

var inputPath = basePath + 'CLASSIFICATION_COLLECTIONS/' +
  'collection' + collection + '_fire_mask_v' + params.inputVersion;

var outputPath = basePath + 'FINAL_PRODUCTS/';

var outputPrefix = 'mapbiomas_' + country +
  '_fire_collection' + collection + '_';

var landcoverRaw = ee.Image(
  'projects/mapbiomas-public/assets/peru/collection4/mapbiomas_peru_collection4_coverage_v1'
);

var regions = ee.FeatureCollection(
  'projects/mapbiomas-peru/assets/FIRE/AUXILIARY_DATA/regiones_fuego_peru_v1'
);

var geometry = regions.geometry().convexHull(1000);

var fireCollection = ee.ImageCollection(inputPath);


// ============================================================
// 3. TEMPORAL CONFIGURATION
// ============================================================

// Derive the temporal range from the input fire collection.
var startYear = ee.Number(
  fireCollection.aggregate_min('year')
).int();

var endYear = ee.Number(
  fireCollection.aggregate_max('year')
).int();

var years = ee.List.sequence(startYear, endYear);

print('Start year:', startYear);
print('End year:', endYear);
print('Processing years:', years);


// ============================================================
// 4. AUXILIARY FUNCTIONS
// ============================================================

// Generate annual band names using a common prefix.
function buildBandNames(prefix) {

  return years.map(function(year) {
    return ee.String(prefix)
      .cat(ee.Number(year).int().format('%d'));
  });

}


// Align annual LULC bands with the fire time series.
function buildLandcoverStack() {

  var availableBands = landcoverRaw.bandNames();

  // Identify the latest available annual classification.
  var classificationBands = availableBands
    .filter(ee.Filter.stringStartsWith('item', 'classification_'))
    .sort();

  var lastBand = landcoverRaw.select([
    classificationBands.get(-1)
  ]);

  var images = years.map(function(year) {

    var bandName = ee.String('classification_')
      .cat(ee.Number(year).int().format('%d'));

    // Use the latest available LULC band when the year is missing.
    return ee.Image(ee.Algorithms.If(
      availableBands.contains(bandName),
      landcoverRaw.select([bandName]),
      lastBand.rename(bandName)
    ));

  });

  return ee.ImageCollection.fromImages(images)
    .toBands()
    .rename(buildBandNames('classification_'));

}


// Mosaic regional fire classifications into annual bands.
function buildMonthlyBurnedStack() {

  var images = years.map(function(year) {

    year = ee.Number(year).int();

    var bandName = ee.String('burned_coverage_')
      .cat(year.format('%d'));

    return fireCollection
      .filter(ee.Filter.eq('year', year))
      .mosaic()
      .rename(bandName);

  });

  return ee.ImageCollection.fromImages(images)
    .toBands()
    .rename(buildBandNames('burned_coverage_'))
    .selfMask();

}


// ============================================================
// 5. PRODUCT GENERATION
// ============================================================

var landcover = buildLandcoverStack();

var monthlyBurnedStack = buildMonthlyBurnedStack();


// Product 1: Monthly burned coverage.
// Encoding: (burning month * 100) + LULC class.
var monthlyBurnedCoverage = monthlyBurnedStack
  .multiply(100)
  .add(landcover)
  .uint16();


// Product 2: Annual burned coverage.
// Pixel values represent the LULC class within burned areas.
var annualBurnedCoverage = monthlyBurnedStack
  .gte(1)
  .multiply(landcover)
  .uint8();


// Product 3: Monthly burned area.
// Pixel values represent the burning month (1-12).
var monthlyBurnedArea = monthlyBurnedStack
  .rename(buildBandNames('burned_monthly_'))
  .uint8();


// Product 4: Annual burned area.
// Burned pixels are assigned a value of 1.
var annualBurnedArea = monthlyBurnedStack
  .gt(0)
  .rename(buildBandNames('burned_area_'))
  .uint8();


// ============================================================
// 6. OUTPUT PRODUCTS
// ============================================================

var products = [
  {
    name: 'monthly_burned_coverage',
    image: monthlyBurnedCoverage
  },
  {
    name: 'annual_burned_coverage',
    image: annualBurnedCoverage
  },
  {
    name: 'monthly_burned',
    image: monthlyBurnedArea
  },
  {
    name: 'annual_burned',
    image: annualBurnedArea
  }
];


// ============================================================
// 7. EXPORT
// ============================================================

// Check whether an asset exists.
function assetExists(assetId) {

  try {
    return !!ee.data.getAsset(assetId);
  } catch (error) {
    return false;
  }

}


// Export a final product using standardized parameters.
function exportProduct(product) {

  var name = outputPrefix + product.name +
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
    image: product.image,
    description: name,
    assetId: outputAsset,
    pyramidingPolicy: {'.default': 'mode'},
    region: geometry,
    scale: params.scale,
    crs: params.crs,
    maxPixels: params.maxPixels
  });

  print('Export task created:', name);

}


// ============================================================
// 8. EXECUTION
// ============================================================

products.forEach(exportProduct);