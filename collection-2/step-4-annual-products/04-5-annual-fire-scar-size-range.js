
/**
 * MapBiomas Fire Peru - Collection 2
 * Step 4 - Subproducts
 * Annual Fire Scar Size Range
 *
 * Classifies annual fire scars into eight size categories
 * based on their total area in hectares.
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
  inputVersion: '1',
  outputVersion: '1',
  scale: 30,
  maxPixels: 1e13,
  showLayers: true,
  showLegend: true,
  exportImages: true,
  overwrite: false
};


// Fire scar size categories in hectares.
var sizeClasses = [
  {value: 1, minArea: 0,    label: '< 5 ha',           color: '#d0ae35'},
  {value: 2, minArea: 5,    label: '5 - 25 ha',        color: '#c68e2f'},
  {value: 3, minArea: 25,   label: '25 - 50 ha',       color: '#b96d2b'},
  {value: 4, minArea: 50,   label: '50 - 250 ha',      color: '#ac4b28'},
  {value: 5, minArea: 250,  label: '250 - 500 ha',     color: '#933328'},
  {value: 6, minArea: 500,  label: '500 - 1,000 ha',   color: '#72251d'},
  {value: 7, minArea: 1000, label: '1,000 - 5,000 ha', color: '#4e180f'},
  {value: 8, minArea: 5000, label: '>= 5,000 ha',      color: '#240d00'}
];


// ============================================================
// 2. INPUT DATA
// ============================================================

var basePath = 'projects/mapbiomas-' + country +
  '/assets/FIRE/COLLECTION' + collection + '/';

var outputPath = basePath + 'FINAL_PRODUCTS/';

var outputPrefix = 'mapbiomas_' + country +
  '_fire_collection' + collection + '_';

var inputAsset = outputPath + outputPrefix +
  'annual_burned_area_ha_v' + params.inputVersion;

var outputName = outputPrefix +
  'annual_burned_scar_size_range_v' + params.outputVersion;

var scarArea = ee.Image(inputAsset);

var regions = ee.FeatureCollection(
  'projects/mapbiomas-peru/assets/FIRE/AUXILIARY_DATA/regiones_fuego_peru_v1'
);

var geometry = regions.geometry().convexHull(1000);

print('Annual fire scar area (ha):', scarArea);


// ============================================================
// 3. AUXILIARY FUNCTIONS
// ============================================================

// Classify fire scars using ascending area thresholds.
function classifyScarSize(image) {

  var classified = image.multiply(0);

  sizeClasses.forEach(function(sizeClass) {

    classified = classified.where(
      image.gte(sizeClass.minArea),
      sizeClass.value
    );

  });

  return classified.uint8();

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

var scarSizeRanges = classifyScarSize(scarArea);

print('Annual fire scar size ranges:', scarSizeRanges);


// ============================================================
// 5. VISUALIZATION
// ============================================================

function visualizeProducts() {

  var palette = sizeClasses.map(function(sizeClass) {
    return sizeClass.color;
  });

  // Display the latest available annual band.
  Map.addLayer(
    scarArea.slice(-1),
    {min: 0, max: 1000},
    'Fire scar area (ha)',
    false
  );

  Map.addLayer(
    scarSizeRanges.slice(-1),
    {
      min: 1,
      max: sizeClasses.length,
      palette: palette
    },
    'Fire scar size ranges',
    true
  );

}


// ============================================================
// 6. LEGEND
// ============================================================

function addLegend() {

  var legend = ui.Panel({
    style: {
      position: 'bottom-left',
      padding: '8px 12px'
    }
  });

  legend.add(ui.Label({
    value: 'Fire Scar Size (ha)',
    style: {
      fontWeight: 'bold',
      fontSize: '14px',
      margin: '0 0 8px 0'
    }
  }));

  sizeClasses.forEach(function(sizeClass) {

    var colorBox = ui.Label({
      style: {
        backgroundColor: sizeClass.color,
        padding: '8px',
        margin: '0 6px 4px 0'
      }
    });

    var description = ui.Label({
      value: sizeClass.value + ': ' + sizeClass.label,
      style: {
        fontSize: '11px',
        margin: '0 0 4px 0'
      }
    });

    legend.add(ui.Panel({
      widgets: [colorBox, description],
      layout: ui.Panel.Layout.flow('horizontal')
    }));

  });

  Map.add(legend);

}


// ============================================================
// 7. EXPORT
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
    image: scarSizeRanges,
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
// 8. EXECUTION
// ============================================================

if (params.showLayers) {
  visualizeProducts();
}

if (params.showLegend) {
  addLegend();
}

if (params.exportImages) {
  exportProduct();
}
