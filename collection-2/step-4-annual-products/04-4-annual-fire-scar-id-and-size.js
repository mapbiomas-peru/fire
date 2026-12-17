
/**
 * MapBiomas Fire Peru - Collection 2
 * Step 4 - Subproducts
 * Annual Fire Scar ID and Size
 *
 * Generates two annual multi-band raster products from
 * vectorized fire scars:
 *
 * - Annual fire scar ID
 * - Annual fire scar area in hectares
 *
 * Reference: MapBiomas Fire Mapping Network - IPAM
 * Authors: Wallace Silva and Vera Arruda
 * Contact: wallace.silva@ipam.org.br, vera.arruda@ipam.org.br
 * Platform: Google Earth Engine
 * Date: 2026-04
 */


// ============================================================
// 1. CONFIGURATION
// ============================================================

var country = 'peru';
var collection = '2';

var params = {
  startYear: 1990,
  endYear: 2025,
  inputVersion: '1',
  outputVersion: '1',
  scale: 30,
  maxPixels: 1e11,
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

var vectorPath = 'projects/mapbiomas-public/assets/' +
  country + '/fire/collection' + collection + '/' +
  outputPrefix + 'annual_burned_v' + params.inputVersion +
  '_vectors/';

var regions = ee.FeatureCollection(
  'projects/mapbiomas-peru/assets/FIRE/AUXILIARY_DATA/regiones_fuego_peru_v1'
);

var geometry = regions.geometry().convexHull(1000);

var years = [];

for (var year = params.startYear; year <= params.endYear; year++) {
  years.push(year);
}

print('Processing years:', years);


// ============================================================
// 3. AUXILIARY FUNCTIONS
// ============================================================

// Load annual fire scars and calculate their area in hectares.
function loadAnnualScars(year) {

  var assetId = vectorPath +
    'annual_burned-' + country + '_burned_area_' + year;

  return ee.FeatureCollection(assetId)
    .map(function(feature) {

      var areaHa = feature.geometry()
        .area()
        .int()
        .divide(10000);

      return feature.set('area_ha', areaHa);

    });

}


// Rasterize annual fire scar IDs and areas.
function rasterizeAnnualScars(year) {

  var scars = loadAnnualScars(year);

  var scarId = ee.Image()
    .paint(scars, 'id')
    .rename('scar_id_' + year)
    .int32();

  var scarArea = ee.Image()
    .paint(scars, 'area_ha')
    .rename('scar_area_ha_' + year)
    .float();

  return {
    id: scarId,
    area: scarArea
  };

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

var scarId = ee.Image().select([]);
var scarArea = ee.Image().select([]);

years.forEach(function(year) {

  var annualScars = rasterizeAnnualScars(year);

  scarId = scarId.addBands(annualScars.id);
  scarArea = scarArea.addBands(annualScars.area);

});

print('Annual fire scar ID:', scarId);
print('Annual fire scar area (ha):', scarArea);


// ============================================================
// 5. VISUALIZATION
// ============================================================

function visualizeProducts(year) {

  Map.addLayer(
    scarId.select('scar_id_' + year).randomVisualizer(),
    {},
    'Fire scar ID - ' + year,
    true
  );

  Map.addLayer(
    scarArea.select('scar_area_ha_' + year),
    {
      min: 100,
      max: 100000
    },
    'Fire scar area (ha) - ' + year,
    true
  );

}


// ============================================================
// 6. OUTPUT PRODUCTS
// ============================================================

var products = [
  {
    name: 'annual_burned_id',
    image: scarId,
    pyramidingPolicy: 'mode'
  },
  {
    name: 'annual_burned_area_ha',
    image: scarArea,
    pyramidingPolicy: 'median'
  }
];


// ============================================================
// 7. EXPORT
// ============================================================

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
    description: 'Fire-' + name,
    assetId: outputAsset,
    pyramidingPolicy: {
      '.default': product.pyramidingPolicy
    },
    region: geometry,
    scale: params.scale,
    maxPixels: params.maxPixels
  });

  print('Export task created:', name);

}


// ============================================================
// 8. EXECUTION
// ============================================================

if (params.showLayers) {
  visualizeProducts(params.endYear);
}

if (params.exportImages) {
  products.forEach(exportProduct);
}
