
/**
 * MapBiomas Fire Peru - Collection 1
 * Apply Land Cover Mask
 *
 * Applies annual land use and land cover (LULC) masks to burned
 * area classifications, removes small connected patches, and
 * assigns the month of burning using Landsat NBR mosaics.
 *
 * Reference: MapBiomas Fire Working Group - IPAM
 * Authors: Wallace Silva and Vera Laisa
 * Platform: Google Earth Engine
 * Date: 2026-07
 *
 * References:
 * https://code.earthengine.google.com/4125bda1034925e6261d134e3c89a574
 * https://code.earthengine.google.com/5c46e4b2a62b48349f01d35ac4cf063a
 */


// ============================================================
// 1. CONFIGURATION
// ============================================================

var country = 'peru';
var collection = '1';

var params = {
  regions: [],                 // Empty list includes all regions.
  years: [],                   // Empty list includes all years.
  minPatchSize: 5,             // Minimum connected patch size (pixels).
  scale: 30,
  showLayers: true,
  exportImages: true,
  overwrite: false
};


// ============================================================
// 2. INPUT DATA
// ============================================================

var basePath = 'projects/mapbiomas-' + country +
  '/assets/FIRE/COLLECTION' + collection + '/';

var collectionPath = basePath + 'CLASSIFICATION_COLLECTIONS/';

var noMaskCollection = collectionPath +
  'collection' + collection + '_fire_no_mask_v1';

var maskCollection = collectionPath +
  'collection' + collection + '_fire_mask_v1';

var landcover = ee.Image(
  'projects/mapbiomas-public/assets/peru/collection2/mapbiomas_peru_collection2_integration_v1'
);

var fireMosaics = ee.ImageCollection(
  'projects/mapbiomas-mosaics/assets/LANDSAT/FIRE/mosaics-countries'
);

var geometry = landcover.geometry();

var countryName = country.charAt(0).toUpperCase() + country.slice(1);


// ============================================================
// 3. LAND COVER MASK CONFIGURATION
// ============================================================

// LULC classes to exclude from burned area classifications.
// 26: Water bodies.

var excludedClasses = {
  region1: [26],
  region2: [26],
  region3: [26],
  region4: [26],
  region5: [26],
  region6: [26],
  region7: [26]
};

// Latest year available in the input LULC collection.
var lastLandcoverYear = 2022;

// Use the latest available LULC classification for subsequent years.
function getAnnualLandcover(year) {
  var referenceYear = Math.min(year, lastLandcoverYear);

  return landcover.select('classification_' + referenceYear);
}


// ============================================================
// 4. AUXILIARY FUNCTIONS
// ============================================================

// Check whether an asset exists.
function assetExists(assetId) {
  try {
    return !!ee.data.getAsset(assetId);
  } catch (error) {
    return false;
  }
}


// Create the output ImageCollection if it does not exist.
function createCollectionIfNotExists(assetId) {
  if (!assetExists(assetId)) {
    ee.data.createAsset({type: 'ImageCollection'}, assetId);
    print('Collection created:', assetId);
  }
}


// Extract region and year from the asset name.
function getAssetInfo(assetId) {

  var name = assetId.split('/').pop();
  var parts = name.split('_');

  return {
    id: assetId,
    name: name.replace(/_+/g, '_'),
    region: parts[parts.length - 2],
    year: parseInt(parts[parts.length - 1], 10)
  };

}


// Generate a binary mask of excluded LULC classes.
function buildLandcoverMask(annualLandcover, classes) {

  return annualLandcover.remap(
    classes,
    classes.map(function() {
      return 1;
    }),
    0
  ).rename('exclusionMask');

}


// Remove connected patches below the minimum size.
function removeSmallPatches(image) {

  var connections = image.connectedPixelCount({
    maxSize: 100,
    eightConnected: false
  });

  return image
    .where(connections.lt(params.minPatchSize), 0)
    .selfMask()
    .reproject('EPSG:4326', null, params.scale);

}


// ============================================================
// 5. VISUALIZATION
// ============================================================

function visualizeResults(
  info,
  annualLandcover,
  qualityMosaic,
  originalImage,
  exclusionMask,
  maskedImage,
  finalImage
) {

  var label = info.region + ' - ' + info.year;

  Map.addLayer(
    annualLandcover,
    {
      min: 0,
      max: 69,
      palette: require('users/mapbiomas/modules:Palettes.js')
        .get('classification9')
    },
    'Land cover - ' + label,
    false
  );

  Map.addLayer(
    qualityMosaic,
    {
      min: 3,
      max: 40,
      bands: ['swir1', 'nir', 'red']
    },
    'Quality mosaic - ' + label,
    false
  );

  Map.addLayer(
    originalImage,
    {min: 0, max: 1, palette: ['000000']},
    'Original classification - ' + label,
    false
  );

  Map.addLayer(
    exclusionMask,
    {min: 0, max: 1, palette: ['ffcccc', 'ff0000']},
    'LULC exclusion mask - ' + label,
    false
  );

  Map.addLayer(
    maskedImage,
    {min: 0, max: 1, palette: ['ffff00']},
    'Masked classification - ' + label,
    false
  );

  Map.addLayer(
    finalImage,
    {min: 1, max: 12, palette: ['000000', 'ffffff']},
    'Burned area month - ' + label,
    false
  );

}


// ============================================================
// 6. EXPORT
// ============================================================

function exportClassification(image, name) {

  var outputAsset = maskCollection + '/' + name;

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
    maxPixels: 1e13
  });

  print('Export task created:', name);

}


// ============================================================
// 7. PROCESSING
// ============================================================

function processClassification(info) {

  print('Processing:', info.name);

  var classes = excludedClasses[info.region];

  if (!classes) {
    print('No LULC mask configured for:', info.region);
    return;
  }

  var image = ee.Image(info.id);

  // Load the annual LULC classification.
  var annualLandcover = getAnnualLandcover(info.year);

  // Exclude selected land cover classes.
  var exclusionMask = buildLandcoverMask(
    annualLandcover,
    classes
  );

  var maskedImage = image.updateMask(exclusionMask.not());

  // Remove small connected patches.
  maskedImage = removeSmallPatches(maskedImage);

  // Load the annual minimum-NBR Landsat mosaic.
  var qualityMosaic = ee.Image(
    fireMosaics
      .filter(ee.Filter.eq('year', info.year))
      .filter(ee.Filter.eq('country', countryName))
      .first()
  );

  // Assign the month of burning to classified pixels.
  var finalImage = qualityMosaic
    .select('monthOfYear')
    .updateMask(maskedImage)
    .set({
      'source': 'mapbiomas-fuego',
      'pixel_unit': 'month',
      'name': info.name,
      'year': info.year,
      'region': info.region,
      'system:time_start': ee.Date.fromYMD(info.year, 1, 1).millis(),
      'system:time_end': ee.Date.fromYMD(info.year + 1, 1, 1).millis()
    });

  if (params.showLayers) {

    visualizeResults(
      info,
      annualLandcover,
      qualityMosaic,
      image,
      exclusionMask,
      maskedImage,
      finalImage
    );

  }

  if (params.exportImages) {
    exportClassification(finalImage, info.name);
  }

}


// ============================================================
// 8. EXECUTION
// ============================================================

if (params.exportImages) {
  createCollectionIfNotExists(maskCollection);
}

var assets = ee.data.listAssets(noMaskCollection).assets || [];

var selectedAssets = assets
  .filter(function(asset) {
    return asset.type === 'IMAGE';
  })
  .map(function(asset) {
    return getAssetInfo(asset.id);
  })
  .filter(function(info) {

    var validRegion = params.regions.length === 0 ||
      params.regions.indexOf(info.region) !== -1;

    var validYear = params.years.length === 0 ||
      params.years.indexOf(info.year) !== -1;

    return validRegion && validYear;

  });

print('Selected classifications:', selectedAssets.length);

selectedAssets.forEach(processClassification);
